# Project Engineering — Tech Debt Simulation

This public repository contains the completed **Tech Debt Simulation: Engineering Review** assignment from the supplied Project Engineering archive.

The assignment reviews an intentionally imperfect Express user API, documents eight meaningful engineering findings, and applies a focused refactor covering validation, error handling, application structure, repository access, identifier generation, and automated testing.

## Contents

| Path | Purpose |
| --- | --- |
| `tech-debt-simulation/ENGINEERING_REVIEW.md` | Engineering review, impacts, fixes, and proposed improvements |
| `tech-debt-simulation/app.js` | Testable Express application factory and server entry point |
| `tech-debt-simulation/routes/userRoutes.js` | Validated user API routes |
| `tech-debt-simulation/db.js` | In-memory repository adapter with direct lookup and safe IDs |
| `tech-debt-simulation/app.test.js` | Automated API tests |

## Run the challenge

```bash
cd tech-debt-simulation
npm install
npm test
npm start
```

The API exposes `GET /health`, `GET /users`, `GET /users/:id`, and `POST /users`.
