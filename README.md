# Ghostline

An AI content studio in the spirit of Pressmaster: it interviews you, keeps what you said in a knowledge library, and drafts posts in your voice for you to edit, schedule and publish.

## How it works

1. **Brand voice** (`/brand`): who you are, who you write for, your tone, words to avoid and two or three posts you wrote yourself. Every prompt includes this profile.
2. **Interviews** (`/interviews`): pick a topic and Claude interviews you one question at a time, digging for stories, numbers and opinions. Type your answers, or dictate them in the browser (Web Speech API; the audio never reaches the server).
3. **Insights** (`/insights`): "Extract insights" turns an interview into typed notes (story, opinion, framework, lesson or fact) using structured output. You can also add insights by hand.
4. **Create** (`/create`): choose a LinkedIn post, X thread, article or newsletter, select insights, write a brief and generate 1-3 variations. They stream in and are saved as drafts.
5. **Content** (`/posts`): edit a draft, rewrite it with AI ("shorter", "stronger hook" or your own instruction), copy it or open it in the LinkedIn or X composer with the text filled in, give it a date and mark it published.
6. **Calendar** (`/calendar`): a month view of scheduled and published content.

## Run it

```bash
npm install
cp .env.example .env.local   # then set ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Requires Node 22.13 or later (it uses the built-in `node:sqlite`). Data is stored in `data/ghostline.db`.

```bash
npm test          # unit tests for prompt builders and text helpers
npm run typecheck
npm run build
```

## Stack

- Next.js 16 (App Router, server actions), React 19, Tailwind CSS 4
- Claude via `@anthropic-ai/sdk`. The model is `claude-opus-5-5`, overridable with `GHOSTLINE_MODEL`. Effort is set per task: medium for interviews and rewrites, high for drafting. Insight extraction uses structured output, and server-side refusal fallback is enabled on every call.
- SQLite through `node:sqlite`. All queries are in `src/lib/db.ts`, and all prompts are in `src/lib/prompts.ts`.

## Not built yet

- **Auth and multiple users.** It is one workspace with no login, so don't deploy it publicly as it stands.
- **Hosted database.** SQLite on local disk does not survive serverless hosting such as Vercel. Before deploying, move `src/lib/db.ts` to Postgres (for example Supabase).
- **Direct publishing and auto-posting.** Publishing currently opens the LinkedIn or X composer with the text filled in. Posting through the APIs needs an OAuth app per network plus a job runner for scheduled posts.
- **Analytics.** There is no engagement data until direct publishing exists.
- **Billing.**
