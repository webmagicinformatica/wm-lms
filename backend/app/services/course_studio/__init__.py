"""AI course studio (Phase 8, docs/course-studio.md).

- settings: the one settings row and which AI connection it uses.
- costs: prices, rupee cost of a call, IST day / billing-period spend stops.
- prompts: system prompts (the owner's style rules) and user prompts per step.
- outputs: pydantic shapes every AI reply is validated against.
- engine: one budget-checked, logged AI call.
- pipeline: the outline step, approve (draft course), per-item steps, write.
- worker: the background loop (started in app.main) that runs one step at a time.
- render: GitHub workflow dispatch and the runner's HMAC check.
"""
