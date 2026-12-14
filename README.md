# Gym and Fitness Class Booking — Assignment 1 (Server-Side Fundamentals with Node.js)

- **Student:** Askhat Bekeshev (`250187`)
- **Course:** Web Technologies 2 (Back End) — WT (B) 1208
- **Variant:** Variant 3 — *Gym and Fitness Class Booking*
- **A1 Calculator:** Karvonen Heart-Rate Training Zones (`Warm-up`, `Fat Burn`, `Aerobic`, `Anaerobic`, `Maximum`)
- **Repository:** https://github.com/SolomonDemeter07/wt2-3-Bekeshev_Askhat

---

## Overview

A zero-dependency Node.js web service built strictly with Node.js built-in modules (`node:http`, `node:fs/promises`, `node:crypto`, `node:url`, `node:test`, `node:assert`). It computes five personalized Karvonen heart-rate training zones and resting heart-rate fitness categories from a user's **age** and **resting heart rate**, persists calculation history asynchronously to `data/history.json`, and serves both a responsive HTML UI and JSON/CSV API endpoints.

### Karvonen Formula

- $\text{maxHR} = 220 - \text{age}$
- $\text{reserveHR} = \text{maxHR} - \text{restingHR}$
- $\text{zoneHR}(I) = (\text{maxHR} - \text{restingHR}) \times I + \text{restingHR}$ for intensities $50\%, 60\%, 70\%, 80\%, 90\%, 100\%$

---

## Project Structure

```text
├── server.js               # HTTP server, Map route table, centralized 404/405/413/500 & request logger
├── lib/
│   ├── calculator.js       # Pure Karvonen heart-rate zones & category calculation (no I/O)
│   ├── validate.js         # Server-side validation returning { ok, values, errors }
│   ├── storage.js          # Async fs/promises history persistence with promise write queue
│   └── http-utils.js       # sendHtml, sendJson, readBody (10 KB stream cap), parseQuery
├── public/
│   ├── index.html          # Responsive calculator form page
│   └── style.css           # Mobile & desktop styles with accessible category badges
├── data/
│   └── history.json        # Calculation history (includes seed record for Askhat Bekeshev, 250187)
├── tests/
│   └── calculator.test.js  # Built-in node:test unit tests (typical, rounding, boundaries, categories)
├── .env.example
├── .gitignore
├── AI_USAGE.md
└── package.json
```

---

## Installation and Running

Requires **Node.js LTS (24.x or newer)**. No external npm packages are installed (`dependencies` is empty).

```bash
npm install
npm test
npm start
```

For automatic reload during development:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Environment Variables

Copy `.env.example` to `.env` if you want to override defaults:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT`   | `3000`  | TCP port on which the HTTP server listens |

---

## Endpoints

| Method | Path | Input | Success Response | Error Responses |
|--------|------|-------|------------------|-----------------|
| `GET` | `/` | — | `200 text/html; charset=utf-8` — Calculator form page | `405` with `Allow: GET` for other methods |
| `GET` | `/style.css` | — | `200 text/css; charset=utf-8` — Stylesheet | `405` with `Allow: GET` |
| `POST` | `/calculate` | `application/x-www-form-urlencoded` (`age`, `restingHr`) | `200 text/html; charset=utf-8` — Zones table, category badge, and last 10 calculations | `400` HTML with all field errors & preserved values; `413` if body > 10 KB |
| `GET` | `/api/calculate` | Query string `?age=20&restingHr=60` | `200 application/json` — `{ input, result, calculatedAt }` | `400` JSON `{ "error": "ValidationError", "details": { ... } }` |
| `GET` | `/api/history` | Optional `?limit=` (`1–100`, default `20`) | `200 application/json` — Array of calculations, newest first | `400` JSON for invalid `limit` |
| `DELETE` | `/api/history` | — | `204 No Content` — Clears `data/history.json` | — |
| `GET` | `/api/history.csv` | — | `200 text/csv` (`Content-Disposition: attachment; filename="history.csv"`) — *Bonus* | `405` with `Allow: GET` |
| `GET` | `/about` | — | `200 text/html; charset=utf-8` — Student info, ID, variant, and domain | `405` with `Allow: GET` |
| *any* | *unknown* | — | — | `404` JSON for `/api/*`, `404` HTML for all other paths |

---

## Screenshots

### 1. Calculator Form (`GET /`)
![Calculator Form](docs/screenshots/01-form.png)

### 2. Calculation Result (`POST /calculate`)
![Calculation Result](docs/screenshots/02-result.png)

### 3. Validation Error Page (`400 Bad Request` with preserved input)
![Validation Error 400](docs/screenshots/03-error-400.png)

### 4. Postman JSON API (`GET /api/calculate?age=20&restingHr=60`)
![Postman JSON API](docs/screenshots/04-postman-api.png)

---

## Decisions

`lib/calculator.js` was designed as a pure, deterministic function with zero I/O so that all Karvonen zone boundaries and resting heart-rate categories can be unit-tested directly with `node:test` and reused in Assignment 2 without modification. Intermediate heart-rate reserve multiplications are kept unrounded and `Math.round` is applied only to the final displayed BPM thresholds to avoid cumulative rounding drift. In `server.js`, routing uses a `Map` of `"METHOD /path"` keys to handler functions rather than an `if/else` chain, allowing `404 Not Found` and `405 Method Not Allowed` (with dynamically computed `Allow` headers) to be handled consistently in a single place. To prevent lost updates when multiple requests finish simultaneously, `lib/storage.js` serializes file writes through an in-memory Promise queue using `fs/promises`. Finally, `readBody` tracks incoming stream bytes chunk-by-chunk and aborts buffering immediately above 10 KB with HTTP `413` to protect server memory.
