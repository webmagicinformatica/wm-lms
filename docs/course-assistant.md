# AI course assistant

An "Ask AI" tab on lesson pages answers enrolled learners' questions from that course's own lessons, lab guides and quizzes, citing and linking the sources. It never answers from general knowledge: if the course doesn't cover something, it says so and points to the closest lesson.

- Code: `backend/app/services/course_assistant.py` (retrieval + prompt), `backend/app/api/routes/course_assistant.py`, `frontend/src/components/lesson-viewer/course-assistant.tsx`.
- Off by default. To turn it on:
  1. **Admin → Settings → AI models → Add connection.** Pick a provider: Anthropic (Claude), OpenAI, Google Gemini, Groq, OpenRouter, DeepSeek, Mistral, or a custom OpenAI-compatible address (for example a self-hosted Ollama). Paste the API key and the model name, then press **Test**. Keys are stored encrypted and only their last 4 characters are ever shown.
  2. Mark the connection you want as **Active**. The first one you add is active automatically, and you can switch at any time.
  3. Switch on **Admin → Site features → AI course assistant**.
  4. Set a monthly spending limit in the provider's own dashboard.
- The tab appears only when the switch is on and a connection is available, and only for learners who can open the course.
- **With Premium Career switched on**, the assistant is a Premium feature:
  - Premium members (and admins) get the working **Ask AI** tab.
  - Learners without Premium see a locked **Ask AI 🔒** tab instead (`frontend/src/components/lesson-viewer/locked-assistant.tsx`). It shows a fixed example question about the current lesson with a sample answer, a short list of what the assistant does, and an **Unlock with Premium** button (`/premium?from=lesson-ai`). No AI call is made, so free learners cost nothing.
  - The status endpoint `GET /api/courses/{id}/assistant` returns `available: false, locked: true` for these learners, so the page can tell "locked" from "off". Asking a question (`POST`) still answers 402.
- The **AI course assistant** switch (and an active connection) is needed for either tab to appear. With the switch off, nobody sees an Ask AI tab, locked or not.
- Fallback: with no connection in AI Models, the `ANTHROPIC_API_KEY` server setting (GitHub secret, written to the VM `.env` on deploy) is used with `AI_ASSISTANT_MODEL` (default `claude-haiku-5-5`).
- Code: `backend/app/services/ai_providers.py` contains one `complete()` call for every provider. Claude goes through Anthropic's SDK; all others use the OpenAI chat-completions format at the connection's address.
- Limit: 20 questions per learner per day (`AI_ASSISTANT_DAILY_LIMIT`).
- Every question and answer is logged in `assistant_messages`, including which connection and model answered; admins can read recent ones at `GET /api/admin/assistant-messages`.
- Retrieval is keyword-based (no embeddings or vector database): the top six passages, about 12k characters, go to the model, so a question costs roughly 3–4k input tokens.
