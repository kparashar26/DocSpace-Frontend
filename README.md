# DocSpace Frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 frontend for DocSpace.

## Requirements

- Node.js 20.19+ or 22.12+
- npm 10+

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run TypeScript project checks |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run build` | Type-check and create the production bundle |
| `npm run preview` | Preview the production bundle |

## API configuration

Copy `.env.example` to `.env` and set:

```env
VITE_USE_DEMO_API=true
VITE_API_URL=http://localhost:8000
```

- `VITE_USE_DEMO_API=true` runs the self-contained demonstration mode. Demo accounts are shown on the login page; their password is `demo1234`.
- `VITE_USE_DEMO_API=false` enables the real API adapters in `src/api/` and sends bearer tokens to `VITE_API_URL`.

**Important:** Before switching to real API mode, confirm the backend's exact request/response schemas and route prefixes. In particular, the current frontend document adapter expects list, delete, and download routes in addition to upload. Do not present demo mode as real authentication or persistent server storage.

## Project structure

```text
src/
  api/        HTTP client and auth, document, chat API adapters
  auth/       session context and role guards
  components/ reusable UI components
  layouts/    app shell, navigation, sidebar and topbar
  pages/      login, dashboard, documents, upload, chat and settings
  admin/      administrator views
  store/      application state and API orchestration
  lib/        local demo persistence, seed data and utilities
```

## Deployment

Build with `npm run build` and deploy the generated `dist/` directory to a static host. Configure the host to rewrite unknown application routes to `index.html` (SPA fallback). Configure `VITE_API_URL` to the publicly reachable HTTPS API origin at build time. The API must allow the deployed frontend origin through CORS.

Never commit `.env`, API keys, tokens, or backend secrets. Vite environment variables prefixed with `VITE_` are public and must not contain secrets.
