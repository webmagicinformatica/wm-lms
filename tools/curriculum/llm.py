"""Calls to the Claude API (official `anthropic` SDK), or a dry run that only prints prompts and a cost estimate.

- Model `claude-opus-5-5`, adaptive thinking, effort "high", streaming with `get_final_message()`, 64K max tokens.
- JSON artifacts use structured outputs (`output_config.format` with a JSON schema).
- The stable prefix (writer brief + script guide, then the course outline) is cached (`cache_control` on both
  system blocks); see prompts.py.
- Live calls opt into server-side fallback (`fallbacks="default"`, beta `server-side-fallback-2026-07-01`);
  `stop_reason` is checked (refusal, max_tokens) before the output is used.
- `--batch` sends the work as one Message Batch (50% cheaper; batches can't stream or use `fallbacks`).
- The key is read only from the environment (`ANTHROPIC_API_KEY`), by the SDK itself; it is never printed or stored.
"""

from __future__ import annotations

import datetime as dt
import re
import sys
import time
from dataclasses import dataclass, field

from .core import EFFORT, FALLBACK_BETA, MAX_TOKENS, MODEL, PRICES, BATCH_DISCOUNT, UsageLog, course_dir, env_key_present, estimate_tokens, usage_from_response, write_json

NO_KEY = (
    "ANTHROPIC_API_KEY is not set. Set it as an environment variable (in GitHub: a repository Actions secret named "
    "ANTHROPIC_API_KEY), or run with --dry-run to see the prompts and a token and cost estimate without calling the API."
)

# Rough output sizes for the dry-run estimate (thinking counts as output).
EST_OUTPUT = {"outline": 30000, "lesson": 14000, "quiz": 6000, "lab": 8000}


class GenerationError(RuntimeError):
    pass


@dataclass
class Call:
    item: str  # e.g. "lesson:gh-actions.01", "quiz:03", "lab:03-1", "outline"
    kind: str  # outline | lesson | quiz | lab
    system: list[dict]
    user: str
    schema: dict | None = None


@dataclass
class Result:
    text: str
    stop_reason: str
    usage: dict
    request_id: str = ""


@dataclass
class DryRunStats:
    calls: list[dict] = field(default_factory=list)


def _params(call: Call) -> dict:
    output_config: dict = {"effort": EFFORT}
    if call.schema:
        output_config["format"] = {"type": "json_schema", "schema": call.schema}
    return {
        "model": MODEL,
        "max_tokens": MAX_TOKENS,
        "system": call.system,
        "messages": [{"role": "user", "content": call.user}],
        "thinking": {"type": "adaptive"},
        "output_config": output_config,
    }


def _text_of(msg) -> str:
    return "".join(b.text for b in msg.content if getattr(b, "type", "") == "text")


def _check_stop(item: str, msg) -> None:
    reason = getattr(msg, "stop_reason", None)
    if reason == "refusal":
        details = getattr(msg, "stop_details", None)
        cat = getattr(details, "category", None) if details else None
        raise GenerationError(f"{item}: the model declined (refusal{', ' + str(cat) if cat else ''}); nothing was written")
    if reason == "max_tokens":
        raise GenerationError(f"{item}: the answer was cut off at max_tokens; nothing was written")
    if reason not in ("end_turn", "stop_sequence"):
        raise GenerationError(f"{item}: unexpected stop_reason {reason!r}")


class Client:
    """One per stage run. `dry_run=True` never imports the SDK or needs a key."""

    def __init__(self, slug: str, *, dry_run: bool = False, log=print):
        self.slug = slug
        self.dry_run = dry_run
        self.log = log
        self.usage = UsageLog(slug)
        self.stats = DryRunStats()
        self._sdk = None
        if not dry_run:
            if not env_key_present():
                raise SystemExit(NO_KEY)
            import anthropic  # noqa: PLC0415 (only needed for real calls)

            self._sdk = anthropic.Anthropic(max_retries=4)

    # -- live ----------------------------------------------------------------------------------
    def run(self, call: Call) -> Result:
        if self.dry_run:
            return self._dry(call)
        with self._sdk.beta.messages.stream(betas=[FALLBACK_BETA], fallbacks="default", **_params(call)) as stream:
            msg = stream.get_final_message()
        usage = usage_from_response(msg.usage)
        self.usage.add(item=call.item, usage=usage, batch=False, model=getattr(msg, "model", MODEL), stop_reason=str(msg.stop_reason),
                       request_id=getattr(msg, "_request_id", "") or "", at=_now())
        _check_stop(call.item, msg)
        return Result(_text_of(msg), str(msg.stop_reason), usage, getattr(msg, "_request_id", "") or "")

    # -- batch ---------------------------------------------------------------------------------
    def run_batch(self, calls: list[Call], *, poll_seconds: int = 60, max_hours: float = 24) -> dict[str, Result | Exception]:
        """Submits all calls as one Message Batch and waits. Returns item -> Result or the exception for that item."""
        if self.dry_run:
            return {c.item: self._dry(c, batch=True) for c in calls}
        from anthropic.types.message_create_params import MessageCreateParamsNonStreaming  # noqa: PLC0415
        from anthropic.types.messages.batch_create_params import Request  # noqa: PLC0415

        ids = {}
        reqs = []
        for i, c in enumerate(calls):
            cid = re.sub(r"[^A-Za-z0-9_-]", "-", f"{i:04d}-{c.item}")[:64]
            ids[cid] = c
            reqs.append(Request(custom_id=cid, params=MessageCreateParamsNonStreaming(**_params(c))))
        batch = self._sdk.messages.batches.create(requests=reqs)
        self.log(f"batch {batch.id}: {len(reqs)} requests submitted")
        write_json(course_dir(self.slug) / "batch.json", {"id": batch.id, "items": {k: v.item for k, v in ids.items()}, "submitted": _now()})
        deadline = time.time() + max_hours * 3600
        while True:
            batch = self._sdk.messages.batches.retrieve(batch.id)
            if batch.processing_status == "ended":
                break
            if time.time() > deadline:
                raise GenerationError(f"batch {batch.id} still running after {max_hours} h; re-run later to collect it")
            rc = batch.request_counts
            self.log(f"batch {batch.id}: processing {rc.processing}, done {rc.succeeded + rc.errored + rc.canceled + rc.expired}")
            time.sleep(poll_seconds)
        out: dict[str, Result | Exception] = {}
        for r in self._sdk.messages.batches.results(batch.id):
            c = ids.get(r.custom_id)
            if c is None:
                continue
            if r.result.type != "succeeded":
                out[c.item] = GenerationError(f"{c.item}: batch result {r.result.type}")
                continue
            msg = r.result.message
            usage = usage_from_response(msg.usage)
            self.usage.add(item=c.item, usage=usage, batch=True, model=getattr(msg, "model", MODEL), stop_reason=str(msg.stop_reason), at=_now())
            try:
                _check_stop(c.item, msg)
                out[c.item] = Result(_text_of(msg), str(msg.stop_reason), usage)
            except GenerationError as e:
                out[c.item] = e
        for c in calls:
            out.setdefault(c.item, GenerationError(f"{c.item}: missing from the batch results"))
        return out

    # -- dry run -------------------------------------------------------------------------------
    def _dry(self, call: Call, batch: bool = False) -> Result:
        system_text = "\n\n".join(b["text"] for b in call.system)
        entry = {
            "item": call.item,
            "kind": call.kind,
            "system_tokens": estimate_tokens(system_text),
            "user_tokens": estimate_tokens(call.user),
            "output_tokens": EST_OUTPUT.get(call.kind, 8000),
            "batch": batch,
        }
        self.stats.calls.append(entry)
        d = course_dir(self.slug) / "_dry-run"
        d.mkdir(parents=True, exist_ok=True)
        name = re.sub(r"[^A-Za-z0-9_.-]", "_", call.item)
        (d / f"{name}.txt").write_text(f"### system\n{system_text}\n\n### user\n{call.user}\n", encoding="utf-8")
        return Result("", "dry_run", {})


def estimate(calls: list[dict]) -> dict:
    """Cost estimate for dry-run calls: the first call of each distinct system prefix writes the cache, the rest read it."""
    seen = set()
    t = {"calls": len(calls), "input": 0, "cache_write": 0, "cache_read": 0, "output": 0, "usd": 0.0}
    for c in calls:
        key = c["system_tokens"]  # calls with the same system prefix share one cache entry
        if key in seen:
            t["cache_read"] += c["system_tokens"]
        else:
            seen.add(key)
            t["cache_write"] += c["system_tokens"]
        t["input"] += c["user_tokens"]
        t["output"] += c["output_tokens"]
    usd = sum(t[k] * PRICES[k] for k in PRICES) / 1_000_000
    if calls and all(c.get("batch") for c in calls):
        usd *= BATCH_DISCOUNT
    t["usd"] = round(usd, 2)
    return t


def print_estimate(stats: DryRunStats, out=None) -> dict:
    out = out or sys.stdout
    t = estimate(stats.calls)
    print(
        f"dry run: {t['calls']} calls; about {t['input']:,} input + {t['cache_write']:,} cache-write + {t['cache_read']:,} cache-read "
        f"+ {t['output']:,} output tokens (thinking included) = about ${t['usd']:.2f} at {MODEL} prices"
        + (" with the Batch discount" if stats.calls and all(c.get("batch") for c in stats.calls) else ""),
        file=out,
    )
    return t


def _now() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
