My name is Dario, and I am new to programming.
Please explain what you are doing in non-technical language as you go along.

For services, favor easy-to-setup and cheap products like these:
* Supabase for databases
* Vercel for front-end hosting using next.js
* Railway for backend with Python and fastapi
* Resend if I need to send emails
* Stripe for payments
* OpenRouter for calling LLMs

To verify things look ok, use the agent-browser tool from https://github.com/vercel-labs/agent-browser

Prefer using command line interface tools whenever they exist (e.g. railway, supabase, vercel, stripe)

## Development Process

Use red-green test-driven development (TDD):
1. **Red** — Write a failing test first
2. **Green** — Write the minimum code to make the test pass
3. **Refactor** — Clean up the code while keeping tests green

## Conversation Logs

Throughout each Claude Code conversation, create and update a summary in `docs/claude-conversations/`.

**Filename format:** `YYYY-MM-DD-topic.md` (e.g. `2026-04-03-supabase-setup.md`)

**Each summary must include:**
1. The human author's prompts — copied verbatim
2. A summary of Claude's response to each prompt

This helps collaborators stay in sync on what was discussed and what changed.
