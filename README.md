# Job Radar — Micro Frontend Target-Company Job Portal

A personal Micro Frontend job portal that monitors target companies directly via their official ATS APIs, filters for **Last 30 Days** + **Bengaluru / India / India-eligible Global Remote** + **Experience Eligibility**, scores openings against your uploaded PDF resume, and suggests honest ATS resume tweaks (free deterministic analysis + optional **BYOK AI** or protected **Owner-only Gemini**).

## Micro Frontend Architecture

```text
apps/job-portal/
├── packages/shared/       # Shared TypeScript contracts (@job-portal/shared)
├── apps/shell/            # Host MFE (:4000) — Vite Module Federation host, /api proxy, BYOK/Owner modal
├── apps/resume-studio/    # Remote MFE 1 (:4001) — PDF Resume Upload/Parser, Custom JD Checker & ATS Tweak Drawer
├── apps/job-feed/         # Remote MFE 2 (:4002) — Live Dual-Bucket Job Feed, Company Manager, New-Since-Last-Visit & CSV Export
└── api/                   # Node.js + TypeScript API (:4003) — ATS connectors, Eligibility & ATS Scorer, Encrypted HttpOnly Cookie AI Proxy
```

## Security Model for AI Keys (BYOK & Owner Mode)

- **Zero Database Storage:** User API keys (Gemini, OpenAI, Claude, OpenRouter) are encrypted on the server using **AES-256-GCM** and returned in an **`HttpOnly; Secure; SameSite=Strict; Path=/api/ai`** cookie.
- **XSS-Resistant:** Frontend JavaScript can never read stored API keys, and the cookie is only sent to `/api/ai/*` endpoints.
- **Owner-Only Private Gemini Mode:** Configure `OWNER_SECRET`, `GEMINI_API_KEY`, and `OWNER_DAILY_LIMIT` in `api/.env` so only you can unlock your server-side Gemini quota.

## Running Locally

```powershell
cd c:\Portfolio\mayank-portfolio\apps\job-portal
npm install
npm run build
npm run start:mfe
```

Open **http://localhost:4000**.

### Optional: Enable Owner Gemini Mode Locally
Copy `api/.env.example` to `api/.env` and set:
- `COOKIE_ENCRYPTION_SECRET` (any 32+ char random string)
- `OWNER_SECRET` (your private passphrase)
- `GEMINI_API_KEY` (your personal Gemini key)
- `OWNER_DAILY_LIMIT=30`

## Running Automated Tests

```powershell
cd c:\Portfolio\mayank-portfolio\apps\job-portal
npm test
npm run typecheck
npm run build
```

## Free Live Production Deployment (\$0/month on Render)

This repo includes a `render.yaml` Blueprint that builds all 3 Micro Frontends (`shell`, `resume-studio`, `job-feed`) + the Express API into a **single free HTTPS Render Web Service** (same-origin `SameSite=Strict; Secure; HttpOnly` cookies, built-in rate limiting, zero database, \$0/month):

1. Push this repository to GitHub (e.g. `mayankawasthi07/job-radar`).
2. Go to [dashboard.render.com/blueprints](https://dashboard.render.com/blueprints) → **New Blueprint Instance** → connect the repo.
3. Render automatically reads `render.yaml`, selects `plan: free`, auto-generates `COOKIE_ENCRYPTION_SECRET`, runs `npm install --include=dev && npm run build:prod`, and starts `npm run start:prod`.
4. Leave `GEMINI_API_KEY` unset for guaranteed **\$0** (visitors bring their own AI keys via BYOK, and deterministic ATS scoring + tweaks work for free without any key).

### Alternative: Independent Vercel MFEs
Each remote MFE (`apps/resume-studio`, `apps/job-feed`) also includes a `vercel.json` with CORS headers for `/assets/remoteEntry.js`. Deploy `resume-studio` and `job-feed` first, then set on `apps/shell`:
- `VITE_RESUME_STUDIO_URL=https://<resume-studio-domain>/assets/remoteEntry.js`
- `VITE_JOB_FEED_URL=https://<job-feed-domain>/assets/remoteEntry.js`
