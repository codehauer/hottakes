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

### Production

```bash
npm run build
npm start          # serves dist/ via srvx, PORT defaults to 3000
```

### Database

SQLite via Drizzle (`@libsql/client` driver, no native build step). The schema lives in `src/db/schema.ts`;
migrations in `drizzle/` are applied automatically on startup.

- `DATABASE_PATH` – SQLite file (default `data/hottakes.db`)
- `MIGRATIONS_PATH` – migrations folder (default `drizzle`)
- after changing the schema: `npm run db:generate`; inspect data with `npm run db:studio`

"Reply only once" is enforced per browser through an http-only cookie: good enough for a party, not a security boundary.
