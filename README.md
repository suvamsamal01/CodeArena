# CodeArena⚡

A full-stack online coding platform inspired by LeetCode and HackerRank — built with a modular Vanilla JS frontend, **Monaco Editor**, **Node.js + Express + MongoDB**, **Firebase Google Authentication**, **Groq AI Assistant**, **self-hosted Judge0 code execution**, and optional **GitHub OAuth**.

---

## Features

- **Premium Dark & Light UI** — Glassmorphism cards, responsive desktop/tablet/mobile layouts, and persistent Dark/Light theme toggle.
- **Authentication & RBAC** — Email/Password (bcrypt + JWT) **and** Firebase Google Sign-In with auto-registration, profile photos, session persistence, and `student` / `admin` roles.
- **DSA Practice & JSON Problem Library** — 16 classic interview problems (10 with live in-browser JS sandboxes), difficulty/topic/status filters, bookmarks, and hints.
- **Multi-Language Code Playground** — Freeform code editor supporting JavaScript, Python 3, C, C++20, Java 21, TypeScript, Go, and Rust with per-language drafts and saved snippets.
- **Monaco Editor & Mock Interviews** — VS Code core editor with syntax highlighting, IntelliSense, formatting, timed mock coding interviews, automatic Groq AI code review & scoring (`0–100`), and **GitHub OAuth** repository access.
- **AI Coding Assistant (Groq)** — Dedicated chat interface for code explanation, debugging, progressive DSA hints (without spoiling full solutions), optimization, and Big-O complexity analysis.
- **Secure Judge0 Execution** — Self-hosted Judge0 API integration (`http://127.0.0.1:2358`) supporting Python 3, C, C++, Java, and JavaScript with hidden test-case protection and resource limits.
- **Student Dashboard & Analytics** — Solved counts, Easy/Medium/Hard breakdown, **7-day Daily Coding Streak tracker**, points, Elo rating, and clickable submission history with code viewer.
- **Gamification & Engagement** — XP & level progression, 8 achievement badges, Daily Coding Challenge (`+75 bonus XP`), persistent Notification Center, and printable Learning Path Certificates.
- **Learning Paths, Quizzes & Community** — Structured tracks with MongoDB progress checklists, server-graded MCQ quizzes, and a developer discussion forum.
- **Contests & Leaderboard** — Countdown timers, category filters, persistent reminders, and live MongoDB rankings with Google profile photos.
- **Admin Dashboard** — RBAC-protected console for live platform analytics, registered users, and quiz authoring.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML5, CSS3 (CSS Variables, Grid, Glassmorphism), Vanilla ES Modules |
| Code Editor | Monaco Editor v0.52.2 |
| Backend | Node.js, Express.js (MVC), `helmet`, `cors`, `express-rate-limit`, `express-validator`, `morgan` |
| Database | MongoDB & Mongoose |
| Authentication | Firebase Authentication (Google), `firebase-admin`, JWT, `bcryptjs` |
| Code Execution | Self-hosted Judge0 CE (`http://127.0.0.1:2358`) |
| AI Assistant | Groq API (backend-only, key never exposed to client) |
| Integrations | GitHub OAuth (repository access) |

---

## Project Structure

```text
CodeArena/
├── index.html                  # Landing page & live JS sandbox
├── pages/                      # Modular app pages (dashboard, practice, playground, ai-assistant, interview, contests, achievements, learning, community, leaderboard, profile, admin, login, signup, roadmap)
├── css/                        # Design tokens, base reset, components, landing, pages, responsive
├── data/                       # Dynamic JSON configs & per-problem definitions
│   ├── config/                 # site.json, navigation.json, languages.json, phase-modals.json
│   └── problems/               # index.json manifest + ca-*.json problem files
├── js/
│   ├── core/                   # config.js, api.js, auth.js, data-loader.js, dom.js, runner.js, store.js, theme.js
│   ├── components/             # navbar, footer, modal, toast, animations, problem-table, monaco-editor
│   └── modules/                # Page controllers
├── server/
│   ├── .env.example            # Placeholder-only environment template
│   └── src/
│       ├── config/             # env.js, db.js, firebase.js, judge0.js
│       ├── models/             # User, Problem, Submission, Contest, ContestParticipation, Notification, MockInterview, QuizQuestion, QuizAttempt, DiscussionPost, CourseProgress
│       ├── middleware/         # auth, errorHandler, rateLimiter, validate
│       ├── services/           # judge0Service, groqService, gamificationService
│       ├── controllers/        # MVC controllers
│       ├── routes/             # REST API routes
│       └── scripts/seed.js     # Seeds problems + optional admin account
└── docs/                       # ARCHITECTURE.md & EXTENDING_GUIDE.md
```

---

## Installation & Setup

### 1. Prerequisites
- **Node.js** `>= 18`
- **MongoDB** (local MongoDB Community Server or free MongoDB Atlas cluster)
- **Groq API Key** *(optional, for AI Assistant & AI Code Review)* — https://console.groq.com/keys
- **Firebase Project** *(optional, for Google Sign-In)* — enable Google provider + download Admin service account key
- **Self-hosted Judge0 CE** *(optional, for Python/C/C++/Java server execution)* — `http://127.0.0.1:2358`

### 2. Install Backend Dependencies
```powershell
cd server
npm install
```

### 3. Configure Environment Variables
```powershell
copy .env.example .env
```
Open `server/.env` and fill in your real values (`MONGODB_URI`, `JWT_SECRET`, and any optional integrations).  
Generate a strong `JWT_SECRET` with:
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Seed Problems & Optional Admin Account
```powershell
npm run seed
```
*(Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (8+ chars) in `server/.env` before seeding to create an admin login.)*

### 5. Run the Application
```powershell
npm run dev
```
Open **http://localhost:5000** in your browser.
- Health check: `http://localhost:5000/api/health`
- Sign In: `http://localhost:5000/pages/login.html`
- Dashboard: `http://localhost:5000/pages/dashboard.html`
- Practice: `http://localhost:5000/pages/practice.html`
- Playground: `http://localhost:5000/pages/playground.html`
- AI Assistant: `http://localhost:5000/pages/ai-assistant.html`
- Mock Interview (Monaco): `http://localhost:5000/pages/interview.html`
- Admin Dashboard: `http://localhost:5000/pages/admin.html`

---

## Security Notes
- All secrets live strictly in `server/.env` (excluded via `.gitignore`).
- Never commit `.env`, service account JSON files, or API keys.
- Hidden test cases and Judge0/Groq/GitHub tokens are never sent to frontend JavaScript.
- Arbitrary code is never executed via `eval` or `child_process` on the Node.js server.

See [server/README.md](./server/README.md) for REST API endpoint documentation and [docs/EXTENDING_GUIDE.md](./docs/EXTENDING_GUIDE.md) for guides on adding new problems, languages, and pages.
