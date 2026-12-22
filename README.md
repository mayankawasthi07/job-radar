# Job Radar — Micro Frontend Target-Company Job Portal

A personal Micro Frontend job portal that monitors target companies directly via their official ATS APIs, filters for **Last 30 Days** + **Bengaluru / India / India-eligible Global Remote** + **Experience Eligibility**, scores openings against your uploaded PDF resume, and suggests honest ATS resume tweaks (free deterministic analysis + optional **BYOK AI** or protected **Owner-only Gemini**).

## Micro Frontend Architecture

```text
apps/job-portal/
├── packages/shared/       # Shared TypeScript contracts (@job-portal/shared)
├── apps/shell/            # Host MFE (:4000) — Vite Module Federation host, /api proxy, BYOK/Owner modal
├── apps/resume-studio/    # Remote MFE 1 (:4001) — PDF Resume Upload/Parser, Custom JD Checker & ATS Tweak Drawer
├── apps/job-feed/         # Remote MFE 2 (:4002) — Live Dual-Bucket Job Feed, Company Manager, New-Since-Last-Visit & CSV Export
├── server/                # Node.js + TypeScript Express API (@job-portal/api, :4003)
└── api/index.mjs          # Single Vercel Serverless Function entry wrapping server/dist/index.js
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

## Free Live Production Deployment on Vercel (\$0/month — Recommended)

Everything (Shell + both federated Micro Frontends + Express API) deploys as **one single Vercel Hobby project** via root [vercel.json](./vercel.json):

1. Open [vercel.com/new](https://vercel.com/new) and import `mayankawasthi07/job-radar`.
2. Keep defaults (Vercel reads `vercel.json` automatically: `buildCommand: npm run build:prod`, `outputDirectory: public-dist`, `api/index.mjs` serverless function).
3. Under **Environment Variables**, add:
   - `COOKIE_ENCRYPTION_SECRET` = any random 32+ character string (used to encrypt visitors' BYOK API keys in `HttpOnly` cookies).
   - *(Leave `GEMINI_API_KEY` unset for guaranteed **\$0** — deterministic ATS scoring & tweaks are free, and visitors bring their own AI keys via BYOK.)*
4. Click **Deploy** — live in ~60 seconds with zero cold-start sleep delay!

### Alternative: Single Free Render Blueprint
If you prefer a persistent Node container (longer ATS cache), [render.yaml](./render.yaml) is also included for Render Free Blueprints.
