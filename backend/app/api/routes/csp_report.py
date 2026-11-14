"""Collects Content-Security-Policy violation reports.

The site's CSP ships in Report-Only mode first (see frontend/next.config.ts),
so nothing is blocked yet; browsers just POST here whenever something would
have been. Reports are logged, not stored -- the point is to find any
legitimate origin missing from the policy before switching to enforcement:

    docker compose logs backend | grep csp-violation

Browsers send two shapes: the legacy `report-uri` body
({"csp-report": {...}}, Content-Type application/csp-report) and the
Reporting API's `report-to` body ([{"type": "csp-violation", "body": {...}}],
Content-Type application/reports+json). Both are handled.
"""

import json
import logging

from fastapi import APIRouter, Depends, Request, Response, status

from app.core.rate_limit import client_ip, rate_limit

logger = logging.getLogger("csp")

router = APIRouter(prefix="/api", tags=["csp"])

MAX_BODY_BYTES = 16 * 1024
MAX_FIELD_CHARS = 300


def _field(report: dict, *names: str) -> str:
    for name in names:
        value = report.get(name)
        if value not in (None, ""):
            return str(value)[:MAX_FIELD_CHARS]
    return "-"


def _extract(payload: object) -> list[dict]:
    if isinstance(payload, dict) and isinstance(payload.get("csp-report"), dict):
        return [payload["csp-report"]]
    if isinstance(payload, list):
        return [
            item["body"]
            for item in payload[:20]
            if isinstance(item, dict) and item.get("type") == "csp-violation" and isinstance(item.get("body"), dict)
        ]
    return []


@router.post(
    "/csp-report",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(rate_limit("csp_report", 120, 3600))],
)
async def receive_csp_report(request: Request) -> Response:
    """Public, no auth (browsers send these on their own). Always answers 204
    so a malformed report never shows up as an error in the visitor's console."""
    body = await request.body()
    if len(body) > MAX_BODY_BYTES:
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    try:
        payload = json.loads(body)
    except ValueError:
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    ip = client_ip(request)
    for report in _extract(payload):
        logger.warning(
            "csp-violation directive=%s blocked=%s page=%s source=%s:%s ip=%s",
            _field(report, "effective-directive", "effectiveDirective", "violated-directive"),
            _field(report, "blocked-uri", "blockedURL"),
            _field(report, "document-uri", "documentURL"),
            _field(report, "source-file", "sourceFile"),
            _field(report, "line-number", "lineNumber"),
            ip,
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
