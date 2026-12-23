# How it's put together

One Next.js app and one Postgres database, in three layers. Each layer only calls the one below it.

```
src/app, src/components     pages, forms, route handlers     no business rules, no SQL
        │
src/server/services         one file per feature             who may do what, and saving it
        │
src/server/engines          scoring, matching, parsing       plain functions: no database or network
src/server/{db,auth,ai}     Postgres, sign-in, model access
```

**Every service function takes a `userId` and filters by it.** Pages and actions never query the database themselves, so that is the only place access is decided. `tests/services.test.ts` checks that one person can't reach another's rows. Two reads are public on purpose: a published portfolio, and approved reviews in `services/review.ts`.

**Clerk says who someone is, and the `user` row says what they own.** `server/auth/session.ts` is the only file that joins the two. It makes the row on the first visit, and copies name, email and phone again every ten minutes. Services only ever see the row's own `id`.

**Forms go through `action()` and route handlers through `respond()`** (`src/server/respond.ts`). Both check the session and turn errors into messages.

## The cycle

`engines/cycle.ts` works out progress from the data. Nothing stores "stage 3 is done".

```
Resume ──► Skills ──► Plan ──► Jobs ──► Interview
  ▲                    ▲                    │
  │                    └── weak answers ────┤
  └────────── next cycle ◄──────────────────┘
```

- Resume issues become plan tasks. They close when a new version fixes them.
- Skill gaps become plan tasks. They close when a resume line proves the skill.
- Interview results feed the next skill check and add tasks for weak answers.
- Closing a cycle keeps its scores, so the next one can be compared with it.

## AI is optional everywhere

`src/server/ai/index.ts` is the only file that talks to a model. `generateJson` returns `null` on any failure, and each caller already has a built-in result to fall back on. Text from resumes and job ads is wrapped in tags and the model is told to ignore instructions inside it. Everything shown to the user carries a label saying where it came from.

## The interview

- The server hands out one question at a time and keeps the clock. A late answer is marked late whatever the browser says.
- Opening the room issues a seat. A second tab takes the seat and the first one stops.
- Questions, answers and scores live on the server. The browser sends only the answer text and what it noticed, such as leaving full screen.
- A test fails if browser code imports the question bank, since it holds the marking notes.

## Change things

**Remove a feature** (Portfolio, for example): delete its folder in `src/app/dashboard/(portal)/`, its folder in `src/components/`, its service file, and its line in `src/lib/tabs.ts`. The typechecker lists anything left. The five cycle stages are also listed in `engines/cycle.ts`.

**Add a tab:** add a line to `src/lib/tabs.ts`, a folder with a `page.tsx`, and a service file. The sidebar, the "Go to" menu and the coach pick it up from the tab list.

**Add a job source:** write one function in `services/listings.ts` that returns listings. Caching, matching and "this feed is down" notices apply to it automatically.

**Add an employer:** one line in `services/boards.ts`, if they publish jobs through Lever, Greenhouse, Ashby or SmartRecruiters.

**Add a funding scheme:** one entry in `engines/support.ts`, with the official page you read it on.

**Change the steps inside a stage:** `engines/steps.ts`. Like the stages, no step is stored: each one is worked out from results.

**Change the 3D staircase:** `components/scene/tower.ts` draws it and knows nothing about the app. `use-tower.ts` loads it only when it is near the screen. The Overview and the home page both use it. It stops drawing when nothing moves, skips the motion for people who ask for less of it, and falls back to a picture without WebGL.

**Add a role or skill:** one line in `engines/taxonomy.ts`.

**Rename the product:** `src/lib/brand.ts`. The logo is `src/components/stair-glyph.tsx`, and `src/app/icon.svg` is the browser icon.

**Reuse a part elsewhere:** the engines have no dependency on Next.js, the database or the network. Copy the one you need with the files it imports (`interview.ts` also uses `src/lib/interview-labels.ts`).
