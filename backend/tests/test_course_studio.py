"""Unit tests for the AI course studio (Phase 8): rupee cost maths, IST day
and billing-period boundaries, spend-stop reasons, AI reply validation, the
runner's HMAC check and the provider call options. No database, AI or
GitHub needed (nothing leaves the machine).

Run from backend/:  .venv/bin/python -m pytest tests/test_course_studio.py
The end-to-end tests against Postgres are in test_course_studio_db.py.
"""

import asyncio
import json
from datetime import datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest

from app.models.course_studio import DEFAULT_PRICES
from app.services import ai_providers
from app.services.course_studio import costs, outputs, pipeline, prompts, render

IST = ZoneInfo("Asia/Kolkata")
UTC = timezone.utc


def _settings(**kw):
    base = dict(
        prices=dict(DEFAULT_PRICES), main_model="gpt-5-5", light_model="gpt-4.1-mini", usd_inr=Decimal("90"),
        period_cap_inr=Decimal("5000"), daily_cap_inr=Decimal("1500"), billing_day=10,
    )
    base.update(kw)
    return SimpleNamespace(**base)


# --- Cost maths ---


def test_cost_uses_cached_and_uncached_prices():
    # gpt-5-5: 5 / 0.5 / 30 USD per 1M; 100k input of which 40k cached, 20k out, at 90 INR.
    cost = costs.cost_inr(
        model="gpt-5-5", input_tokens=100_000, cached_tokens=40_000, output_tokens=20_000,
        prices=DEFAULT_PRICES, main_model="gpt-5-5", usd_inr=90,
    )
    usd = (60_000 * 5 + 40_000 * 0.5 + 20_000 * 30) / 1e6
    assert cost == Decimal(str(round(usd * 90, 4)))
    assert cost == Decimal("82.8")


def test_cost_light_model_and_unknown_model_falls_back_to_main_price():
    light = costs.cost_inr(
        model="gpt-4.1-mini", input_tokens=1_000_000, cached_tokens=0, output_tokens=1_000_000,
        prices=DEFAULT_PRICES, main_model="gpt-5-5", usd_inr=90,
    )
    assert light == Decimal("180")  # (0.4 + 1.6) * 90
    unknown = costs.cost_inr(
        model="some-new-deployment", input_tokens=1_000_000, cached_tokens=0, output_tokens=0,
        prices=DEFAULT_PRICES, main_model="gpt-5-5", usd_inr=90,
    )
    assert unknown == Decimal("450")  # charged like gpt-5-5 input (5 * 90)


def test_cost_clamps_cached_tokens_and_missing_values():
    cost = costs.cost_inr(
        model="gpt-5-5", input_tokens=1000, cached_tokens=5000, output_tokens=0,
        prices=DEFAULT_PRICES, main_model="gpt-5-5", usd_inr=100,
    )
    assert cost == Decimal(str(round(1000 * 0.5 / 1e6 * 100, 4)))
    assert costs.cost_inr(
        model="gpt-5-5", input_tokens=0, cached_tokens=0, output_tokens=0,
        prices={}, main_model="gpt-5-5", usd_inr=90,
    ) == Decimal("0.0")


# --- Periods (IST) ---


def test_period_boundaries_billing_day_10():
    # 9 Jan 23:00 IST is still in the period that began on 10 Dec.
    start, end = costs.period_bounds(datetime(2027, 1, 9, 23, 0, tzinfo=IST), 10)
    assert start == datetime(2026, 12, 10, tzinfo=IST) and end == datetime(2027, 1, 10, tzinfo=IST)
    # 10 Jan 00:00 IST starts the next one.
    start, end = costs.period_bounds(datetime(2027, 1, 10, 0, 0, tzinfo=IST), 10)
    assert start == datetime(2027, 1, 10, tzinfo=IST) and end == datetime(2027, 2, 10, tzinfo=IST)
    # 9 Jan 19:00 UTC is 10 Jan 00:30 IST: the new period.
    start, _ = costs.period_bounds(datetime(2027, 1, 9, 19, 0, tzinfo=UTC), 10)
    assert start == datetime(2027, 1, 10, tzinfo=IST)
    # 9 Jan 18:00 UTC is 9 Jan 23:30 IST: the old period.
    start, _ = costs.period_bounds(datetime(2027, 1, 9, 18, 0, tzinfo=UTC), 10)
    assert start == datetime(2026, 12, 10, tzinfo=IST)


def test_period_year_wrap_and_clamped_billing_day():
    start, end = costs.period_bounds(datetime(2026, 12, 20, 12, 0, tzinfo=IST), 10)
    assert (start, end) == (datetime(2026, 12, 10, tzinfo=IST), datetime(2027, 1, 10, tzinfo=IST))
    start, end = costs.period_bounds(datetime(2027, 2, 27, tzinfo=IST), 31)  # clamped to 28
    assert (start, end) == (datetime(2027, 1, 28, tzinfo=IST), datetime(2027, 2, 28, tzinfo=IST))


def test_day_bounds_are_ist_days():
    start, end = costs.day_bounds(datetime(2026, 12, 12, 20, 0, tzinfo=UTC))  # 13 Dec 01:30 IST
    assert start == datetime(2026, 12, 13, tzinfo=IST) and end == datetime(2026, 12, 14, tzinfo=IST)


# --- Spend stops ---


def _spend(today, period):
    return costs.Spend(Decimal(today), Decimal(period), datetime(2026, 12, 10, tzinfo=IST), datetime(2027, 1, 10, tzinfo=IST))


def test_over_cap_reason_period_daily_and_estimate():
    s = _settings()
    assert costs.over_cap_reason(s, _spend("100", "1000"), Decimal("50")) is None
    reason = costs.over_cap_reason(s, _spend("100", "4990"), Decimal("20"))
    assert reason == "Paused: monthly AI limit reached (₹4,990 of ₹5,000)"
    reason = costs.over_cap_reason(s, _spend("1499", "2000"), Decimal("5"))
    assert reason == "Paused: daily AI limit reached (₹1,499 of ₹1,500)"
    # Exactly at the cap after this call is allowed.
    assert costs.over_cap_reason(s, _spend("1400", "2000"), Decimal("100")) is None


def test_largest_step_estimate_uses_main_model():
    s = _settings()
    est = costs.largest_step_estimate(s, 32000)
    assert est == Decimal(str(round((8000 * 5 + 32000 * 30) / 1e6 * 90, 4)))


# --- Reply validation ---


def _script(n=6):
    return {
        "id": "dns", "title": "How DNS finds a website", "subtitle": "Names to numbers",
        "lines": [
            {"id": f"l{i}", "scene": "s1" if i < 3 else "s2", "emo": "calm", "text": f"Line {i} talks about resolvers and caching."}
            for i in range(1, n + 1)
        ],
    }


def test_extract_json_tolerates_fences_and_rejects_garbage():
    assert outputs.extract_json('```json\n{"a": 1}\n```') == {"a": 1}
    with pytest.raises(outputs.StepError):
        outputs.extract_json("no json here")
    with pytest.raises(outputs.StepError, match="not valid JSON"):
        outputs.extract_json('{"a": 1,,}')


def test_outline_validation():
    good = {
        "title": "Kubernetes basics", "subtitle": "", "description": "d", "who_this_is_for": ["Devs"],
        "prerequisites": "Linux shell", "learning_outcomes": [],
        "sections": [{"title": "Start", "items": [{"kind": "lesson", "title": "Pods", "goals": ["a"], "minutes": 8}]}],
    }
    o = outputs.parse(outputs.Outline, json.dumps(good), "outline")
    assert o.prerequisites == ["Linux shell"]
    bad = {**good, "sections": [{"title": "Start", "items": [{"kind": "video", "title": "x"}]}]}
    with pytest.raises(outputs.StepError, match="outline"):
        outputs.parse(outputs.Outline, bad, "outline")


def test_script_unique_ids_and_word_count():
    s = outputs.parse(outputs.Script, _script(), "script")
    assert s.word_count() == 6 * 7
    dup = _script()
    dup["lines"][1]["id"] = "l1"
    with pytest.raises(outputs.StepError):
        outputs.parse(outputs.Script, dup, "script")


def test_scene_plan_cross_checks_cues():
    script = outputs.Script.model_validate(_script())
    plan = outputs.ScenePlan.model_validate({
        "scenes": [
            {"id": "s1", "template": "title", "cues": [{"line": "l1", "keyword": "resolvers"}]},
            {"id": "s2", "template": "weird-template", "items": ["a"],
             "cues": [{"line": "l3", "keyword": "caching"}, {"line": "l4", "keyword": "Caching"}, {"line": "l9", "keyword": "x"}]},
        ]
    })
    checked = outputs.check_scene_plan(plan, script)
    assert checked.scenes[1].template == "bullets"  # unknown templates fall back
    assert [c.line for c in checked.scenes[1].cues] == ["l3", "l4"]  # bad cue dropped
    missing = outputs.ScenePlan.model_validate({"scenes": [{"id": "s1", "template": "title"}]})
    with pytest.raises(outputs.StepError, match="missing scenes"):
        outputs.check_scene_plan(missing, script)
    mostly_bad = outputs.ScenePlan.model_validate({
        "scenes": [{"id": "s1", "template": "title"}, {"id": "s2", "template": "recap",
                    "cues": [{"line": "l3", "keyword": "zebra"}, {"line": "l4", "keyword": "giraffe"}]}]
    })
    with pytest.raises(outputs.StepError, match="cues"):
        outputs.check_scene_plan(mostly_bad, script)


def test_quiz_shape_matches_quiz_question_data():
    q = {"prompt": "What does DNS do?", "options": ["Names to IPs", "Stores files", "Sends mail", "Runs apps"],
         "correct_index": 0, "explanation": "It resolves names."}
    out = outputs.parse(outputs.QuizOut, {"questions": [q] * 4}, "quiz").stored()
    assert out["questions"][0]["data"] == {"options": q["options"], "correct_index": 0}
    assert out["questions"][0]["type"] == "MCQ"
    with pytest.raises(outputs.StepError):
        outputs.parse(outputs.QuizOut, {"questions": [{**q, "correct_index": 4}] * 4}, "quiz")
    with pytest.raises(outputs.StepError):
        outputs.parse(outputs.QuizOut, {"questions": [q] * 3}, "quiz")


def test_markdown_check():
    md = "## Key points\n" + "text " * 100
    assert outputs.check_markdown(f"```markdown\n{md}\n```", "notes") == md.strip()
    with pytest.raises(outputs.StepError, match="too short"):
        outputs.check_markdown("## hi", "notes")


def test_steps_and_spoken_length():
    assert pipeline.next_step("lesson", "script") == "review_fix"
    assert pipeline.next_step("lesson", "write") == "done"
    assert pipeline.next_step("lab", "lab_md") == "review"
    script = {"lines": [{"text": " ".join(["word"] * 145)}] * 8}
    assert pipeline.spoken_seconds(script) == 8 * 60
    assert pipeline.spoken_seconds({"lines": []}) == 60


def test_prompts_carry_style_rules_brand_and_notes():
    system, user = prompts.script_prompts(
        brand_name="WebMagic Informatica", style_notes="Use Indian examples.", course_title="C", section_title="S",
        item_title="DNS", goals=["g"], minutes=8, level="beginner", audience=None, feedback="Shorter please",
        previous_titles=[],
    )
    assert "WebMagic Informatica" in system and "Use Indian examples." in system
    assert '"!"' in system and "Imagine" in system and "145" in system
    assert "1160 spoken words" in user and "Shorter please" in user


# --- Runner signature ---


def test_hmac_accepts_valid_and_rejects_bad_or_expired():
    secret, rid, now = "s3cret", "3f1c0a4e-0000-4000-8000-000000000001", 1_800_000_000
    kw = {"method": "POST", "action": "callback", "body": b'{"status":"done"}'}
    sig = render.sign(secret, rid, now, **kw)
    assert render.verify_signature(secret, rid, str(now), sig, now=now + 30, **kw)
    assert render.verify_signature(secret, rid, str(now), sig.upper(), now=now, **kw)
    assert not render.verify_signature(secret, rid, str(now), "0" * 64, now=now, **kw)
    assert not render.verify_signature("other", rid, str(now), sig, now=now, **kw)
    assert not render.verify_signature(secret, rid + "x", str(now), sig, now=now, **kw)
    assert not render.verify_signature(secret, rid, str(now), sig, now=now + 601, **kw)  # older than 10 minutes
    assert not render.verify_signature(secret, rid, str(now), sig, now=now - 601, **kw)  # from the future
    assert not render.verify_signature(secret, rid, "abc", sig, now=now, **kw)
    # Bound to the request: another endpoint, method or body fails.
    assert not render.verify_signature(secret, rid, str(now), sig, now=now, method="POST", action="job", body=kw["body"])
    assert not render.verify_signature(secret, rid, str(now), sig, now=now, method="GET", action="callback", body=kw["body"])
    assert not render.verify_signature(secret, rid, str(now), sig, now=now, method="POST", action="callback", body=b"{}")
    assert not render.verify_signature(secret, rid, str(now), "\u00e9" * 64, now=now, **kw)  # non-hex, no crash
    assert not render.verify_signature("", rid, str(now), sig, now=now, **kw)
    assert len(render.new_render_secret()) == 64


# --- Provider call options ---


class _FakeResponse:
    status_code = 200

    def __init__(self, data):
        self._data = data
        self.text = json.dumps(data)

    def json(self):
        return self._data


class _FakeClient:
    calls: list = []

    def __init__(self, timeout=None, **_):
        self.timeout = timeout

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    async def post(self, url, json=None, headers=None):
        _FakeClient.calls.append((url, json, self.timeout))
        return _FakeResponse({
            "choices": [{"message": {"content": "{}"}, "finish_reason": "stop"}],
            "usage": {"prompt_tokens": 1200, "completion_tokens": 300, "prompt_tokens_details": {"cached_tokens": 1024}},
        })


def test_complete_with_sends_deployment_effort_json_and_reads_cached_tokens(monkeypatch):
    monkeypatch.setattr(ai_providers.httpx, "AsyncClient", _FakeClient)
    _FakeClient.calls = []
    cfg = ai_providers.ProviderConfig("Azure", "azure_openai", "https://x.openai.azure.com", "gpt-4.1-mini", "k")
    result = asyncio.run(ai_providers.complete_with(
        cfg, "sys", "user", max_tokens=1000, model="gpt-5-5", timeout=600, reasoning_effort="medium", json_mode=True,
    ))
    url, body, timeout = _FakeClient.calls[0]
    assert url.endswith("/openai/v1/chat/completions") and body["model"] == "gpt-5-5"
    assert body["reasoning_effort"] == "medium" and body["response_format"] == {"type": "json_object"}
    assert timeout == 600
    assert (result.input_tokens, result.cached_tokens, result.output_tokens) == (1200, 1024, 300)

    # Non-reasoning deployments don't get reasoning_effort; complete() is unchanged.
    _FakeClient.calls = []
    asyncio.run(ai_providers.complete_with(cfg, "s", "u", reasoning_effort="low"))
    assert "reasoning_effort" not in _FakeClient.calls[0][1] and "response_format" not in _FakeClient.calls[0][1]
    _FakeClient.calls = []
    asyncio.run(ai_providers.complete(cfg, "s", "u", max_tokens=50))
    url, body, timeout = _FakeClient.calls[0]
    assert body == {"model": "gpt-4.1-mini", "messages": body["messages"], "max_completion_tokens": 50} and timeout == 90


def test_scene_plan_normalised_for_renderer():
    """Object items become the renderer's strings, unknown cue actions
    become "show", and scenes follow the narration order."""
    from app.services.course_studio.outputs import ScenePlan, Script, check_scene_plan

    script = Script.model_validate({
        "title": "T", "lines": [
            {"id": "l1", "scene": "s1", "text": "Build the image then test it."},
            {"id": "l2", "scene": "s2", "text": "Laptop versus server."},
            {"id": "l3", "scene": "s10", "text": "Pause and think."},
            {"id": "l4", "scene": "s10", "text": "The answer is the image."},
        ],
    })
    plan = ScenePlan.model_validate({"scenes": [
        {"id": "s10", "template": "quiz", "items": ["A", "B", "C"], "cues": [{"line": "l3", "keyword": "Pause", "action": "next"}]},
        {"id": "s1", "template": "diagram", "items": [{"label": "Build", "to": ["Test", "Ship"]}], "cues": [{"line": "l1", "keyword": "image"}]},
        {"id": "s2", "template": "compare", "items": [{"heading": "Laptop", "points": ["new lib"]}, {"heading": "Server", "points": ["old lib"]}], "cues": []},
    ]})
    out = check_scene_plan(plan, script)
    assert [s.id for s in out.scenes] == ["s1", "s2", "s10"]
    assert out.scenes[0].items == ["Build -> Test", "Build -> Ship"]
    assert out.scenes[1].items == ["Laptop | Server", "new lib | old lib"]
    assert out.scenes[2].cues[0].action == "show"


def test_markdown_to_html_escapes_model_html():
    from app.services.course_studio.html import markdown_to_html

    out = markdown_to_html("## Run it\n\n```html\n<img src=x onerror=alert(1)>\n```\n\n<script>x</script> [a](javascript:alert(1))")
    assert "<h2>Run it</h2>" in out and "<pre><code" in out
    assert "<img" not in out and "<script" not in out
    assert "&lt;img src=x onerror=alert(1)&gt;" in out and 'href="javascript' not in out
