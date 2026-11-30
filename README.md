# Hanger

Hanger is an Electron desktop application for travel agency operations — flight search across multiple providers (Amadeus, Duffel, Sabre, TBO), bookings and invoicing, team task assignment, direct messaging, and AI-assisted search via n8n.

## Architecture

| Component | Stack | Port |
| --- | --- | --- |
| Desktop shell | Electron (`main.js`) | — |
| Frontend | React + Vite + Tailwind (`frontend/`) | 5173 |
| Backend API | Express + Socket.IO (`backend/`) | 5000 |
| Sabre microservice | Express (`sabre-microservice/`) | 5001 |
| Automation stack (optional) | n8n + Redis + Postgres + Vault (`docker-compose.yml`) | 5678 |

The Electron app spawns the Express backend itself. Runtime data (bookings, inbox, tasks, uploads) is stored in `backend/data/` and `backend/uploads/` and is created automatically on first run.

## Getting started

### Prerequisites

- Node.js 18+
- npm

### 1. Install dependencies

```bash
npm install
cd frontend && npm install && cd ..
```

### 2. Configure environment variables

```bash
cp backend/.env.example backend/.env
```

Then fill in your real values in `backend/.env`. This file is git-ignored and must never be committed. At minimum, set:

- `SUPABASE_URL` / `SUPABASE_ANON_KEY` — Supabase project credentials
- `ADMIN_AUTH_TOKEN` — admin API token
- `JWT_SECRET` / `JWT_REFRESH_SECRET` — auth signing secrets
- Provider keys (`DUFFEL_ACCESS_TOKEN`, `SABRE_CLIENT_ID`, `SABRE_CLIENT_SECRET`, ...) — only the providers you intend to use; the app runs in demo/mock mode otherwise (see `config/api-keys.js`)

### 3. Run in development

```bash
npm run dev
```

This starts the Vite dev server, the Electron window, and the backend together.

### 4. Production build

```bash
npm run build
```

### Sabre microservice (optional)

```bash
cd sabre-microservice && npm install && node server.js
```

It reads credentials from `backend/.env`.

### Automation stack (optional)

```bash
docker compose up
```

## Security notes

- **Never commit `.env` files.** They are git-ignored at every level; only `.env.example` placeholders are tracked.
- All third-party API keys are read from environment variables via `config/api-keys.js`. If a key is missing, the module falls back to a placeholder string and the corresponding integration stays in demo mode.
- Rotating a leaked key: update the value in your local `.env` and restart the backend.

## Project structure

```
main.js               Electron main process
backend/              Express API + Socket.IO + services
backend/.env.example  Environment variable template
config/api-keys.js    Central provider key configuration
frontend/             React + Vite client
sabre-microservice/   Sabre terminal microservice
docker-compose.yml    n8n / Redis / Postgres / Vault stack
Assets/               Media assets
```
