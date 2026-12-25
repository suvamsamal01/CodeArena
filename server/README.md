# CodeArena Backend API (Phase 1 Foundation)

Modular Node.js + Express + MongoDB + Judge0 REST API built with clean MVC architecture.

## Setup

1. Install dependencies:
   ```powershell
   cd c:\Users\subha\CodeArena\server
   npm install
   ```
2. Configure environment variables:
   ```powershell
   copy .env.example .env
   ```
   Fill in `MONGODB_URI`, a strong `JWT_SECRET`, and (for remote code execution) `JUDGE0_API_URL` + `JUDGE0_API_KEY`.
3. Seed problems (and optional admin user) into MongoDB:
   ```powershell
   npm run seed
   ```
4. Start the API + frontend server:
   ```powershell
   npm run dev
   ```
   Health check: `http://127.0.0.1:5000/api/health`

## REST API Endpoints

### Health
- `GET /api/health` — Service & configuration status (no secrets exposed)

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a student account (bcrypt + JWT)
- `POST /api/auth/login` — Login & receive Bearer JWT
- `POST /api/auth/logout` — Logout (protected)
- `GET /api/auth/me` — Current user & solved problems (protected)
- `PATCH /api/auth/me` — Update profile fields (protected)

### Problems (`/api/problems`)
- `GET /api/problems` — List problems (`?difficulty=&topic=&search=&page=&limit=`)
- `GET /api/problems/:idOrSlug` — Problem details (hidden test cases excluded for students)
- `POST /api/problems` — Create problem *(Admin only)*
- `PUT /api/problems/:id` — Update problem & test cases *(Admin only)*
- `DELETE /api/problems/:id` — Delete problem *(Admin only)*

### Code Execution & Submissions (`/api/submissions`) *(Protected)*
- `POST /api/submissions/run` — Execute via Judge0 with `customInput` or sample tests
- `POST /api/submissions/submit` — Grade against all test cases (visible + hidden), update score/streak/contest
- `GET /api/submissions/me` — Authenticated user's submission history

### Contests (`/api/contests`)
- `GET /api/contests` — List contests with participant counts
- `GET /api/contests/:idOrSlug` — Contest details & live rankings
- `POST /api/contests/:id/join` — Join contest *(Protected)*
- `POST /api/contests` — Create contest *(Admin only)*
- `PUT /api/contests/:id` — Update contest *(Admin only)*
- `DELETE /api/contests/:id` — Delete contest *(Admin only)*

### Dashboard, Leaderboard & Admin (`/api`)
- `GET /api/dashboard` — Student stats, difficulty breakdown & recent submissions *(Protected)*
- `GET /api/leaderboard` — Global student ranking
- `GET /api/admin/analytics` — Platform counts & verdict breakdown *(Admin only)*
- `GET /api/admin/users` — User management list *(Admin only)*

### AI Assistant — Groq Only (`/api/ai`)
- `GET /api/ai/status` — Provider, model & configuration status (never exposes `GROQ_API_KEY`)
- `POST /api/ai/chat` — General coding & DSA chat
- `POST /api/ai/explain` — Step-by-step code explanation
- `POST /api/ai/debug` — Debugging assistance & minimal fix
- `POST /api/ai/hint` — Progressive DSA hints (does not reveal full solutions)
- `POST /api/ai/optimize` — Optimization & Big-O complexity analysis
