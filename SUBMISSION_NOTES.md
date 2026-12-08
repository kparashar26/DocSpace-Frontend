# DocSpace frontend — submission notes

## Run

1. Install Node.js 20.19+ or 22.12+.
2. Extract the project folder.
3. Open a terminal in `frontend/`.
4. Run `npm ci`.
5. Run `npm run dev` and open http://localhost:5173.

## Demo walkthrough

The default configuration is demo mode. Use one of the demo accounts shown on the sign-in screen. Password: `demo1234`.

The demo mode is intended for a UI walkthrough only. It uses browser storage and simulated authentication/chat; it is not production authentication or server-side persistence.

## Verification performed for this handoff

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run build` and `npm test` — could not be executed in the packaging environment because the uploaded `node_modules` directory lacked the platform-specific optional Rolldown native binding. The archive intentionally excludes `node_modules`; run `npm ci` after extraction to install cleanly for your machine, then rerun these commands.

## Backend integration status

The frontend contains real API adapters in `src/api/`. Real API mode is enabled with `VITE_USE_DEMO_API=false` and `VITE_API_URL=<backend-origin>`.

Do not switch to real API mode until the backend's OpenAPI schema has been checked. The current document adapter expects list, delete, and download endpoints as well as upload; those endpoint contracts were not verified in this handoff. The frontend should not be described as fully integrated with the backend until login, document operations, and chat have been tested against a running backend.
