# Proof Over Pedigree

A blind, evidence-backed skill-verification and shortlisting demo for entry-level software roles. Candidates solve a practical task, the work is scored against a fixed rubric, identity stays out of the evaluator payload, inconsistent evidence goes to human review, and the blind shortlist is shown beside a documented résumé-style baseline.

All people, companies, scores, tests, and shortlists in this repository are synthetic. Outputs are simulated shortlists, not hiring decisions.

## What is in the demo

- **BlindHire** - anonymous evaluation, evidence-backed criterion scores, flags kept separate from the skill score, reviewer decisions, score lock, then explicit identity reveal.
- **ProofChain** - SHA-256 hash-chained audit log for evaluation, review, reveal, passport, and administration actions.
- **SkillPassport** - HMAC-signed, self-contained verification code with per-field visibility and a verification page.
- **Baseline comparison** - blind ranking beside a deterministic baseline: `0.5 × college tier + 0.3 × marks percentile + 0.2 × keyword match`.
- **Bias audit** - selection rate by synthetic college tier, adverse-impact ratio, criterion differences, and a limitations panel.
- **Hindi / English UI** and a low-data mode with local autosave.

## Demo routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page and pillar overview |
| `/register`, `/login` | Demo account creation and sign-in |
| `/profile` | Identity profile, résumé evidence, consent records |
| `/applicant` | Applicant dashboard |
| `/jobs` | Open roles and applications |
| `/workspace` | Code workspace, public tests, autosave, submission, interview questions |
| `/candidate` | Criterion breakdown with evidence, quotes, and passport link |
| `/company` | Employer dashboard, rubric, task generation, employer verification |
| `/employer/shortlist` | Blind vs baseline shortlist, rank changes, lock and reveal |
| `/review` | Reviewer queue, flag decisions, decision history |
| `/audit` | Audit chain, computed formulas, bias panel, limitations |
| `/evaluator` | Identity-free evaluator DTO workbench |
| `/compare` | Blind vs baseline comparison and bias bars |
| `/passport` | Issue, copy, verify, or revoke a SkillPassport |
| `/verify/[slug]` | Passport verification page |
| `/admin` | Demo administration and API surface |

## Stack

- Next.js 16.5.3 (App Router, Cache Components, partial prefetching)
- React 19.3.1 and React DOM 19.3.1
- TypeScript 5
- Tailwind CSS 4.3.3 with `@tailwindcss/turbopack`
- Lucide React icons
- No database. Demo state is React state plus `localStorage`; API-side auth and passport registries are in memory.

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### Scripts

```bash
npm run dev      # start the development server
npm run build    # production build
npm run start    # serve the production build
npm run lint     # ESLint
npm run verify   # deterministic checks for scoring, flags, DTOs, and audit chain
```

`npm run verify` compiles the domain modules to a temporary directory, then checks:

- baseline totals: C-102 `92.7`, C-103 `65.5`, C-101 `44.6`, C-104 `41.5`
- blind top-2: `C-101`, `C-103`; baseline top-2: `C-102`, `C-103`
- C-101 baseline rank `#3`
- C-104 flags: `TEST_DIVERGENCE` and `EXPLANATION_MISMATCH`; C-103 has no `TEST_DIVERGENCE`
- shortlist change rate: `2 / 4`
- evaluator DTOs exclude identity fields
- audit chain verifies, and a tampered record is rejected

## Environment variables

Copy `.env.example` to `.env.local` if you want to override the demo key.

```env
PASSPORT_SIGNING_KEY=
```

| Variable | Required | Notes |
| --- | --- | --- |
| `PASSPORT_SIGNING_KEY` | No | HMAC key for SkillPassport signing. The demo fallback is intentionally not production-safe. |

## API surface

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register a demo account and set `pop_session` |
| `POST` | `/api/v1/auth/login` | Sign in and set `pop_session` |
| `GET` / `DELETE` | `/api/v1/auth/session` | Read or clear the demo session |
| `GET` / `POST` | `/api/v1/passports` | List or issue SkillPassports |
| `GET` | `/api/v1/passports/[slug]` | Verify a passport |
| `POST` | `/api/v1/passports/[slug]/revoke` | Revoke a passport |
| `GET` | `/api/v1/evaluation/applications` | List identity-free evaluator DTOs |
| `GET` | `/api/v1/evaluation/applications/[anonId]` | Read one identity-free evaluator DTO |

## Project structure

```text
src/
  app/                 Next.js routes and API handlers
    api/v1/            Auth, passport, and evaluation endpoints
    employer/shortlist Blind vs baseline comparison
    verify/[slug]/     SkillPassport verification page
  components/
    Shell.tsx          Shared navigation and accessibility shell
  lib/
    types.ts           Domain types
    seed.ts            Synthetic candidates, task, rubric, job
    engine.ts          Scoring, baseline, shortlist, bias, DTOs, audit
    crypto.ts          Web Crypto SHA-256 / HMAC / base64url helpers
    passport.ts        Passport signing, registry, revocation
    auth-store.ts      In-memory demo auth registry
    i18n.ts            English / Hindi messages
    store.tsx          Client state, persistence, API integration
    runner.ts          Browser public-test runner
scripts/
  verify.mjs           Deterministic domain checks
```

## Security and production notes

This is a hackathon/demo prototype, not production hiring software.

- Demo auth uses a salted SHA-256 password hash and an in-memory registry. Use a real identity provider, Argon2/bcrypt, persistent storage, CSRF protection, rate limiting, and server-side authorization before production.
- The passport signing fallback is public knowledge. Set `PASSPORT_SIGNING_KEY` and keep it server-side for any real deployment.
- Hidden tests, LLM scoring, quote verification, and employer verification are simulated and labelled as such where shown.
- The browser test runner executes candidate code in the page context. It is not a security sandbox. Production requires isolated workers with CPU, memory, time, and network limits.
- Restarting the dev server clears in-memory auth and passport registries.
- QR rendering for passports, real GitHub OAuth evidence inspection, and a production execution sandbox are not included. The passport page exposes a copyable verification link, and GitHub evidence is profile metadata only.
