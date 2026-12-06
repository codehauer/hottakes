# Hot Takes - A Party survey tool for controversial opinions

`Hot Takes` allows your party guests to rate you controversial opinions or answer to questions you always wanted to ask in a public setting.
In my experience that's one of the best ways to get in contact with your party guests. Using this tool, you as a party host, create questions to which your guests can later reply when scanning a QR code you shared beforehand.

## Input Variants

- A slider reaching from left to right which can be label the the left, the right and the neutral middle
- Checkboxes for multiple choice answers
- Radio buttons for single choice questions
- Text answers with text areas

## Features

- multi language support: german, english
- public dashboard where everyone can see the current results
- admin can decide whether users can reply just single or multiple times
- light and darkmode
- users can share their individual results
- users can be categorized according to the holy trinity: https://atzigfotzigmausig.de/

## Tech Stack

- UI Components: https://astryx.atmeta.com/
- Frontend + Backend: React + Tanstack Start
- Database: SQLite
- ORM: Drizzle
## Getting Started

Requires Node.js 22+.

```bash
npm install
npm run db:migrate # create the local D1 database (once, and after new migrations)
npm run dev        # http://localhost:3000
```

Open the start page, create a party and you land on its **admin page** (the URL contains a secret key — bookmark it).
From there you add questions, toggle the settings and print the QR code for your guests.

| Page              | URL                         | Who                    |
| ----------------- | --------------------------- | ---------------------- |
| Admin             | `/p/<slug>/admin?key=<key>` | host only              |
| Answer the survey | `/p/<slug>`                 | guests (QR code)       |
| Live dashboard    | `/p/<slug>/results`         | everyone               |
| Individual result | `/r/<shareId>`              | shared by a guest      |

### Production (Cloudflare Workers + D1)

The app runs on Cloudflare Workers; the database is a Cloudflare D1 database bound as `DB` (see `wrangler.jsonc`).

```bash
npx wrangler login
npx wrangler d1 create hottakes        # once; put the database_id into wrangler.jsonc
npm run db:migrate:remote              # apply drizzle/ migrations to the remote D1
npm run deploy                         # build + wrangler deploy
npx wrangler secret put ANTHROPIC_API_KEY
```

`npm run preview` builds and runs the production bundle locally in workerd.

### Whiteboard import

On the admin page, **📸 Import from whiteboard photo** lets you photograph a whiteboard with your questions.
A vision model (Claude `claude-opus-5-5` by default, or a local model, see below) reads the questions and guesses their type (slider, single/multiple choice, free text);
you review, edit or remove them before they are added. The photo is downscaled in the browser and is not stored.

- `ANTHROPIC_API_KEY` – required on the server for the import with Claude (`wrangler secret put` in production, `.dev.vars` locally)
- tip: write options as bullets under a question, and mark the type if you care (`Slider`, `MC`, `Freitext`)

#### Using a local model instead of Claude

No API key needed: the import also works with any local server that speaks the OpenAI-compatible
chat completions API and runs a vision model, e.g. [Ollama](https://ollama.com), LM Studio, llama.cpp or vLLM.

```bash
# Ollama in Docker (CPU; add --gpus=all with an NVIDIA GPU), only reachable from this machine
docker run -d --name ollama --restart unless-stopped -p 127.0.0.1:11434:11434 -v ollama:/root/.ollama ollama/ollama
docker exec ollama ollama pull qwen3-vl:4b-instruct   # ~3.3 GB vision model

LOCAL_AI_URL=http://localhost:11434/v1 npm run dev
```

On a CPU-only laptop one photo takes about 1–2 minutes; with a GPU it is a few seconds.

- `WHITEBOARD_PROVIDER` – `anthropic` or `local`; without it, `local` is used when `LOCAL_AI_URL` is set, else `anthropic`
- `LOCAL_AI_URL` – base URL of the OpenAI-compatible API (default `http://localhost:11434/v1`, Ollama)
- `LOCAL_AI_MODEL` – model name (default `qwen3-vl:4b-instruct`); it must accept images. With more RAM or a GPU, `qwen3-vl:8b-instruct` reads handwriting better
- `LOCAL_AI_API_KEY` – optional, sent as a bearer token
- `LOCAL_AI_TIMEOUT_MS` – how long to wait for an answer (default `300000`, local models can be slow)

Small local models read handwriting less reliably than Claude, so review the drafts carefully.

### Database

SQLite on Cloudflare D1 via Drizzle (`drizzle-orm/d1`). The schema lives in `src/db/schema.ts`;
migrations in `drizzle/` are applied by wrangler, not on startup. In dev the D1 database lives in `.wrangler/`.

- after changing the schema: `npm run db:generate`, then `npm run db:migrate` (local) and `npm run db:migrate:remote`
- D1 has no interactive transactions: use `db.batch([...])` for atomic writes

"Reply only once" is enforced per browser through an http-only cookie: good enough for a party, not a security boundary.
