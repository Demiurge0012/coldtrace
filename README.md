# ColdTrace

**Every repair leaves a trail.**

**Live demo:** [demiurge0012.github.io/coldtrace](https://demiurge0012.github.io/coldtrace/) · [Source and deployment notes](https://github.com/Demiurge0012/coldtrace)

ColdTrace is a deployable MVP for commercial and industrial HVAC/R maintenance teams. It turns technician notes into reviewed service records, retains a searchable history for each asset, highlights repeat issue patterns, and produces a practical next-shift handoff.

This is deliberately **not** an automated diagnosis or safety-clearance tool. AI structures facts supplied by the technician; the technician reviews and saves the record.

## MVP capabilities

- Typed or browser-dictated technician notes
- AI-assisted structured drafts through a server-only OpenAI integration
- Transparent deterministic local drafts when AI is unavailable
- Technician approval before any record is saved
- Open / monitoring / returned-to-service status
- Per-asset service timelines with original notes retained
- Repeat-failure flags grouped by asset and controlled issue tag over 30 days
- Next-shift handoff with follow-ups and safety notes; copy, download, or print
- CSV service-history export
- Browser-local persistence and synthetic demonstration data
- Responsive desktop and mobile interface

## Important MVP boundaries

- This version is **single-browser and single-device**. `localStorage` is not a team database, cloud backup, or multi-user audit log.
- Live AI requires deployment environment variables and a workspace access code. The access code protects the billable endpoint; it is not full user authentication.
- AI is optional. Selecting **Local draft** never calls an external service.
- Dictation uses the browser's Speech Recognition API and may send audio to the browser vendor. Availability varies by browser.
- Demo assets and notes are synthetic. Do not enter confidential employer or client data into a public demo.
- Verify equipment conditions and follow site procedures. Historical or AI-structured notes do not authorize repairs, equipment energization, refrigerant release, or safety bypasses.

## Run locally

Requires Node.js 22.12+ (Node 24 LTS recommended).

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5189`. Local development uses deterministic drafts; Vite alone does not run the Vercel API function.

## Validate

```powershell
npm run typecheck
npm test
npm run test:e2e
```

Browser tests use the locally installed Chrome channel and cover record creation, persistence, handoff generation, and mobile overflow. Screenshots are written to the directory named by `COLDTRACE_SCREENSHOT_DIR`.

Tests cover status parsing, follow-up extraction, reported readings, repeat-pattern isolation, handoff ordering, CSV escaping, and AI endpoint authentication/error behavior. Provider calls are mocked; the default test suite incurs no AI usage.

## Deploy the static demo to GitHub Pages

The generated `docs/` directory contains the hosted local-draft demo. To refresh it after application changes:

```powershell
npm run demo:build
```

Commit both source changes and the regenerated `docs/` output. In the GitHub repository, configure **Settings → Pages → Deploy from a branch → main → /docs**. Pages publishes at `https://<account>.github.io/coldtrace/`; Vite uses relative asset URLs for this subpath. Static hosting has no serverless AI function, so live AI needs the Vercel deployment below.

## Deploy the live-AI version to Vercel

The repository contains `vercel.json` and `api/analyze.js`. No frontend key is needed.

1. Create a new Vercel project from this directory or repository.
2. Set these project environment variables:

   - `OPENAI_API_KEY`: server-only provider key. **Never** prefix it with `VITE_`.
   - `COLDTRACE_ACCESS_CODE`: a private random phrase of at least 12 characters.
   - `OPENAI_MODEL`: optional; defaults to `gpt-4.1-mini`.

3. Deploy. The Vite frontend is served from `dist`; same-origin POST requests to `/api/analyze` run the serverless function.
4. In **New record → Live AI access**, enter the workspace access code for the browser session. It is sent only to the same-origin ColdTrace endpoint, not to the AI provider.

Without those environment variables, local drafts continue to work and AI failures fall back transparently to a local draft.

### Production hardening before team rollout

Replace local storage with authenticated tenant-scoped persistence; add per-user accounts, role-based access, immutable audit history, encrypted backups, rate limiting, retention controls, and vendor/CMMS integrations. Add observability and provider-cost limits before inviting multiple teams.

## Product wedge

Generic field-service suites and AI troubleshooting products already exist. ColdTrace focuses on the narrower maintenance-continuity problem: the next technician should not have to reconstruct an asset's history from fragmented shift notes. Its first useful workflow is **note → reviewed record → asset memory → actionable handoff**.

Potential pilot users: small industrial maintenance teams, food-production facilities, cold-storage operations, and commercial mechanical service teams with repeated equipment handoffs. Validate willingness to use and pay with actual teams before expanding scope.
