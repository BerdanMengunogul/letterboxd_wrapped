# Movies Wrapped (Letterboxd Wrapped)

## What this repo does
Analyze a user's Letterboxd data and generate a "wrapped"-style film stats summary.
Two input paths: (a) CSV/ZIP export upload, (b) public-profile scrape by username.
Frontend is a static Next.js export; backend is FastAPI that processes uploads/scrapes and enriches with TMDB.

## Tech stack
- Frontend: Next.js 15 (App Router), React 19, TypeScript, TailwindCSS, Recharts, Framer Motion
- Backend: Python, FastAPI, Uvicorn, pandas/numpy, aiohttp/aiofiles
- Scraper: BeautifulSoup4 + lxml + requests (used by `app/services/scraper.py`)
- Database: Supabase (client-side insert/upsert for `user_sessions`, `feedback`, `analysis_runs`)
- Analytics: PostHog (consent-gated), in-app helper modules
- Deployment: Frontend on Netlify static export (`output: 'export'`); backend has `backend/Dockerfile` for Render but is **not yet deployed** — currently local-only

## Repo structure
- `frontend/src/app`: Next.js pages + route handlers (`page.tsx`, `results/page.tsx`, `api/*/route.ts`)
- `frontend/src/components`: UI components (landing, share modal, feedback, error boundary, etc.)
- `frontend/src/containers/results`: Results screen sections (incl. `experimental/` for Test Lab)
- `frontend/src/lib`: API calls, analytics, session handling, Supabase client, utils
- `frontend/src/hooks`: Custom hooks (performance/visibility)
- `backend/app/main.py`: FastAPI app factory, lifespan, CORS, router includes, `/` + `/health`
- `backend/app/config.py`: Pydantic settings (env loading, CORS origins)
- `backend/app/task_manager.py`: In-memory async task state (used by `/api/analyze` polling)
- `backend/app/analysis_utils.py`: Safe numerical helpers + `compute_cinema_scale`
- `backend/app/routes/{analyze,tmdb,feedback}.py`: FastAPI routers
- `backend/app/services/{analysis,scraper,tmdb_client}.py`: Domain logic (CSV pipeline, public-profile scrape, TMDB)
- `backend/app/models/`: Pydantic request/response shapes
- `backend/Dockerfile`, `backend/requirements.txt`, `backend/pytest.ini`, `backend/tests/`

## Environment variables (never hardcode values)
Backend:
- `TMDB_API_KEY` (required)
- `ALLOW_ALL_NETLIFY` (CORS allow `*.netlify.app`)

Frontend:
- `NEXT_PUBLIC_API_BASE` (base URL for backend API calls)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_POSTHOG_KEY`

Rules:
- Never write `.env` values into files.
- Never commit secrets.
- Prefer documenting required env keys in README/CLAUDE only.

## Local development
Frontend:
- `cd frontend`
- `npm run dev:frontend`

Backend:
- Preferred: `npm run dev:backend` (from frontend scripts; defaults to port 8000, override with `BACKEND_PORT`)
- Alternative: `cd backend && python3 app/main.py` (port 8000)

Both:
- `npm run dev` (sets `NEXT_PUBLIC_API_BASE` from `BACKEND_PORT` and refuses to start if that port is already a different service)

## API surface
Backend (routers in `backend/app/routes/`):
- `GET /` — root banner (in `main.py`)
- `GET /health` — liveness probe (in `main.py`)
- `POST /api/analyze` — **202 Accepted**, returns `{task_id, status}`; analysis runs in a background task (`routes/analyze.py`)
- `POST /api/scrape-profile` — synchronous scrape + analyze for a public Letterboxd username (`routes/analyze.py`)
- `GET /api/progress/{task_id}` — poll task state (`pending|running|done|failed` + stage/message/progress + final `result`)
- `GET /api/progress` — legacy: returns the most recent active task's stage (no task_id)
- `GET /api/tmdb/person/search` (`routes/tmdb.py`)
- `GET /tmdb-proxy/{path:path}` + `OPTIONS /tmdb-proxy/{path:path}` — image proxy + CORS preflight
- `POST /api/parse-username` (`routes/feedback.py`)
- `POST /api/feedback` (rate-limited, `routes/feedback.py`)
- `POST /api/report` (rate-limited, `routes/feedback.py`)

Frontend route handlers (built into static export only when statically generable):
- `POST /api/upload` — placeholder, does not process uploads (see Known issues)
- `POST /api/analytics` — validates event payload and returns `ok`

Run logging:
- Each successful `analyze`/`scrape-profile` writes `backend/runs/{username}-{iso-ts}.json` (best-effort; gitignored).

## Hard constraints (do not violate)
- Read the relevant file(s) before making any change.
- Change one thing at a time; keep diffs small.
- Preserve existing code style and structure.
- `next.config.ts` has `output: 'export'`:
  - Do NOT add server-only features or assumptions (no SSR-only features, no runtime server dependencies).
- Commit messages must be in English.

## Known issues (triage order)
1) `frontend/src/app/api/upload/route.ts` returns 501
   - This is intentional for the static export build. Backend API should be used for all processing.

## AI workflow (how to work in this repo)
When asked to implement a change:
1) Locate and open the relevant file(s) first.
2) Propose the smallest safe change.
3) Implement and keep formatting consistent.
4) Update any related types/helpers/tests if applicable.
5) If the change touches analytics or DB: ensure consent gating and no secret leakage.

## Cinema Scale scoring (model_version: cine_v2)
The `sinefil_meter` score uses Shannon entropy across 6 axes (geography, temporal,
languages, volume, genres, directors) computed in `backend/app/analysis_utils.py:compute_cinema_scale`.
TMDB popularity is **not** part of the score — it was removed because popularity decays
over time and inflated nearly every user to 80+. Popularity is still available as a
separate `stats.popularity_info` field for Mainstream-vs-Niche display but must never
feed back into the cinema scale number.

## Backend structure (already modular)
The FastAPI backend is already split into `routes/`, `services/`, `models/`, with `task_manager.py`
and `config.py` separated from `main.py`. Don't reintroduce a monolithic `main.py` — add new
endpoints under the appropriate router and new domain logic under `services/`.

CORS + error-middleware ordering matters: unhandled-exception handling is implemented as a
**custom `@app.middleware("http")`** that wraps the response *inside* the CORS layer.
Do NOT replace it with `@app.exception_handler(Exception)` — Starlette's `ServerErrorMiddleware`
sits *outside* `CORSMiddleware` and would strip `Access-Control-Allow-Origin` on 500s.

When returning JSON that may contain NaN (e.g. pandas-derived `poster_path` for missing rows),
guard with `isinstance(x, str)` before placing it in the response — `JSONResponse(allow_nan=False)`
will otherwise raise during render and surface as a CORS-shaped 500 in the browser.

## Development startup & troubleshooting

### Backend startup (MUST follow this procedure)
The backend is a FastAPI + Uvicorn ASGI server. Always start it this way:
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Why:** Python module imports require correct working directory. Running `python app/main.py` directly will fail with `ModuleNotFoundError: No module named 'app'` because Python doesn't know how to resolve relative imports. The `-m uvicorn` flag tells Python to run the module, which correctly resolves the package path.

**DO NOT:**
- Run from project root: `cd ..` then `python backend/app/main.py` — will fail
- Use absolute paths without `-m` — will fail with import errors
- Start multiple backend processes on the same port — use `lsof -i :8000` (macOS/Linux) or `netstat -ano | findstr :8000` (Windows) to check

**Verify success:** `curl http://localhost:8000/health` should return `{"status":"ok"}` with HTTP 200.

### Frontend environment setup (.env.local)
Create `frontend/.env.local` with:
```
NEXT_PUBLIC_API_BASE=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://mock-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vY2sLCJyb2xlIjoiYW9uIiwiaWF0IjoxNjAwMDAwMDAwLCJleHAiOjE2MzE1MzYwMDB9.mock-signature
NEXT_PUBLIC_POSTHOG_KEY=phc_test
```

**Why:** Next.js requires these variables at build time (static export). The Supabase key must be a valid JWT format (header.payload.signature) — the value shown is a mock JWT token used for local dev. Frontend will throw `Invalid Supabase anonymous key format` if this doesn't match the expected token structure.

**DO NOT:**
- Commit `.env.local` — it's gitignored by design
- Use simple placeholder strings like `"key"` for Supabase — JWT validation will fail

### CORS configuration (port mapping)
When frontend runs on a non-standard port (e.g., 3002, 3003, 3005 due to port conflicts), update `backend/.env`:
```
FRONTEND_ORIGINS=http://localhost:3002,http://localhost:3003,http://localhost:3005
```

**Why:** FastAPI's CORSMiddleware checks the `Origin` header against `allow_origins`. If the frontend port isn't listed, the browser blocks the response with "Failed to fetch" or "CORS policy: No 'Access-Control-Allow-Origin' header".

**How to find the actual frontend port:**
1. Start frontend: `npm run dev:frontend` from frontend directory
2. Check startup output for port — Next.js logs "Local: http://localhost:PORT"
3. If port X is in use, Next.js auto-allocates the next available port (3001, 3002, etc.)
4. Update FRONTEND_ORIGINS in backend/.env to include that port
5. Restart backend (uvicorn) to reload .env

**Verify CORS is working:** 
```bash
curl -i -H "Origin: http://localhost:3002" http://localhost:8000/health
```
Response should include:
```
access-control-allow-origin: http://localhost:3002
access-control-allow-credentials: true
```

### Port conflicts & cleanup
If you see "Port X is in use by process Y", clean up hung processes:

**Windows (PowerShell):**
```powershell
# Check which process owns port 8000
netstat -ano | findstr :8000

# Kill process by PID (replace PID with actual number)
Stop-Process -Id PID -Force
```

**macOS/Linux:**
```bash
lsof -i :8000
kill -9 PID
```

Always verify ports are free before starting servers:
- Backend: port 8000
- Frontend: port 3000–3010 (auto-allocated if ports taken)

### Debugging failing requests

**"Failed to fetch" or "Unable to connect to backend":**
1. Verify backend is running: `curl http://localhost:8000/health`
2. Check CORS headers: `curl -i -H "Origin: http://localhost:PORT" http://localhost:8000/health`
3. If CORS headers missing, update FRONTEND_ORIGINS in backend/.env with frontend port

**"Invalid Supabase anonymous key format":**
1. Check frontend/.env.local has the mock JWT token (not a placeholder string)
2. JWT format is `{header}.{payload}.{signature}` — each part is base64-encoded

**"ModuleNotFoundError: No module named 'app'":**
1. Ensure you're in the backend directory before running uvicorn
2. Use `python -m uvicorn app.main:app` (not `python app/main.py`)

## Operational safety
- Supabase: use ANON/public key only in frontend. Never introduce service_role keys.
- PostHog: client key only in frontend; keep consent gating consistent and default-safe.
- TMDB: key lives on backend; do not proxy it to the frontend.
