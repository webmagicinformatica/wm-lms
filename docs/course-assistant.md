# AI course assistant

An "Ask AI" tab on lesson pages answers enrolled learners' questions from that course's own lessons, lab guides and quizzes, citing and linking the sources. It never answers from general knowledge: if the course doesn't cover something, it says so and points to the closest lesson.

- Code: `backend/app/services/course_assistant.py` (retrieval + prompt), `backend/app/api/routes/course_assistant.py`, `frontend/src/components/lesson-viewer/course-assistant.tsx`.
- Off by default. To turn it on:
  1. Create an API key in the Claude Console (console.anthropic.com) and set a monthly spend limit there.
  2. Add it as the GitHub repository secret `ANTHROPIC_API_KEY`, then re-run the **Build and deploy** workflow. The deploy writes it into the server's `.env` (only when the secret is set).
  3. Switch on **Admin → Site features → AI course assistant**.
- The tab appears only when both the key and the switch are set, and only for learners who can open the course.
- Limits: 20 questions per learner per day (`AI_ASSISTANT_DAILY_LIMIT`). Model: `claude-haiku-5-5` (`AI_ASSISTANT_MODEL`).
- Every question and answer is logged in `assistant_messages`; admins can read recent ones at `GET /api/admin/assistant-messages`.
- Retrieval is keyword-based (no embeddings or vector database): the top six passages, about 12k characters, go to the model, so a question costs roughly 3–4k input tokens.
