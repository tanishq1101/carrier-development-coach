# Newel, a career development coach

One site, one sign-in and one database for the whole job search. You add a resume, see what screening software makes of it, close your skill gaps, find jobs you fit, practise the interview, and start again from a stronger place.

It replaces the resume analyser, skill suggester, mock interviewer and gateway projects, which ran as separate sites.

## Run it

Needs Node 22 or newer and a free [Clerk](https://dashboard.clerk.com) account for sign-in. No database required.

```bash
npm install
```

```bash
npm run dev
```

Before that, put your Clerk test keys in `.env.local`. They are on the API keys page:

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

Open http://localhost:3000 and create an account. An address with `+clerk_test` in it, such as `me+clerk_test@example.com`, sends no email and accepts the code 424242. Data goes into an embedded Postgres in `.data/`. Delete that folder to start clean.

## Add an AI key

Everything works without one, using built-in rules. A key adds written resume reviews, questions tailored to a job, closer interview marking, cover letters in full sentences and an open-ended coach.

Put one line in `.env.local`, then restart:

```bash
GEMINI_API_KEY=your-key
```

Then open Settings and press **Test the key**. On Gemini's free plan Google may use what is sent to improve its products, and that includes resumes, so use a paid key once other people sign up.

`GROQ_API_KEY` and `ANTHROPIC_API_KEY` work the same way. OpenAI and other providers need a model name too: see `.env.example`. Settings shows which model is connected, and each result says whether it came from a model or from rules. If the model fails, the built-in result is used.

Claude's default model here requires 30-day data retention on your Anthropic account. Set `AI_MODEL` to use a different one.

## The tabs

| Tab | What it does |
| --- | --- |
| Overview | A 3D staircase of the cycle with you on it, a readiness score and the next step |
| Resume | ATS score from ten checks, the line behind each lost point, rewrites, version history |
| Skills | Compares you with a role: proven, only claimed or missing, with demand from live ads |
| Plan | Fixes and learning in order, fitted to your hours a week |
| Jobs | Live listings from employers' own sites and public feeds, ranked by fit and level, a tracker, a cover letter, and jobs you paste in |
| Interview | Practice or secure mode, spoken or typed, with a report |
| Funding | Official paid placements, free training, grants and loans in seven countries, each linked to its source |
| Coach | Answers from your own results. Also opens beside every other tab |
| Portfolio | A public page built from your resume |
| Settings | Target role, sign-in details, leaving a review, data download, account deletion |

Each of the five stages opens with its own steps, worked out from your saved results. The lit one is what to do next.

## Keep the funding list true

The schemes are written by hand in `src/server/engines/support.ts`, from official pages, and the page shows the date they were read. Rules and amounts change, so read them again every few months, fix what moved, and only then change `CHECKED`. Don't add one you haven't read at its source.

## Approve a review

People who have scored a resume can leave a review in Settings. None is public until you approve it, and the home page says there are none until then.

1. Open your database's table editor and find the `review` table.
2. Read the row, then set `approved` to `true`.

It shows on the home page within about ten minutes. To take it down, set `approved` back to `false`. When someone edits their review it goes back to waiting. Don't write reviews yourself: the page tells visitors they come from account holders.

## Terms and privacy

They live in `src/app/terms/page.tsx` and `src/app/privacy/page.tsx`. They describe what this code does, in plain words, and no lawyer has checked them. Change them when you change what is stored or who receives it, along with the date at the bottom of each file. Both send questions to the address in `REPORT_URL` in `src/lib/brand.ts`, which is this repository's public issue page.

## Deploy to Vercel

1. Import this repository, or open the project if it exists.
2. Under **Storage**, add **Neon** and connect it to the project. That sets `DATABASE_URL` for you.
3. Under **Settings > Environment Variables**, add `GEMINI_API_KEY`.
4. Add the two live Clerk keys, as described under **Sign-in** below.
5. Redeploy. The build creates the tables.

The build also passes with no database. The site then opens, but sign-up says accounts aren't open until `DATABASE_URL` and the Clerk keys are set and the project is redeployed.

Any other Postgres works too: set `DATABASE_URL` yourself in place of step 2. On Neon, use the pooled address (`-pooler` in the host name) for `DATABASE_URL` and, if you can, the direct one for `DATABASE_URL_UNPOOLED`, which the migrations use.

On any other host, run `npm run db:migrate && npm run build && npm start`, set `APP_URL`.

## Sign-in

[Clerk](https://clerk.com) runs sign-up, sign-in, email codes, Google, password resets and the list of signed-in devices. To go live:

1. In the Clerk dashboard, open the app, choose **Create production instance** and clone the development settings. Give it the domain the site runs on.
2. Add the DNS records Clerk lists under **Domains**. Wait until each one is verified and the certificates are issued.
3. **Google:** in Google Cloud, create an OAuth client of type *Web application*. Add the site's address as an origin and the redirect address Clerk shows. Paste the client ID and secret into Clerk, and set the consent screen to **In production**.
4. **Phone (optional):** phone sign-in is off. The code supports it, but text messages need Clerk's paid plan on a live site, and only US and Canadian numbers work until you switch other countries on under **SMS > Settings**. If you turn it on, mention phone numbers and text messages in the terms and privacy pages too.
5. Check that bot protection is on under **Attack protection**.
6. In Vercel, add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_...`) and `CLERK_SECRET_KEY` (`sk_live_...`) for **Production**, then redeploy. The first key is built into the pages, so a new value does nothing until you do.

Don't add test keys to preview deployments that share the live database. Test accounts would end up in it.

Accounts made before Clerk are picked up when their owner signs in with the same verified email address. Their old password doesn't carry over, so they sign up again with that address, or use Google.

Delete people from the app's own Settings page where you can. Deleting someone in the Clerk dashboard removes their sign-in but leaves their data in this database.

## Commands

| | |
| --- | --- |
| `npm test` | Unit and service tests, on a real in-memory Postgres |
| `npm run typecheck` | Types |
| `npm run lint` | Lint |
| `npm run db:generate` | Writes a migration after you edit `src/server/db/schema.ts` |

How it's put together, and how to add or remove a feature: [docs/architecture.md](docs/architecture.md).

## Known limits

- Secure mode records what a browser can see. It can't stop a second phone or a person in the room, so don't treat it as proctoring.
- Built-in marking looks for the points a good answer covers, detail, reasoning and order. It can't tell whether a claim is true.
- Skill data covers the roles listed in `src/server/engines/taxonomy.ts`. Other roles work with fewer checks.
- The free job feeds lean towards remote and tech work. An Adzuna key adds local jobs.
- Voice answers use the browser's own speech recognition. Chrome sends that audio to Google.
