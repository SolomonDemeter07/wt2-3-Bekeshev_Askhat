# Gym and Fitness Class Booking — Assignment 2

- **Student:** Askhat Bekeshev (`250187`)
- **Variant:** Variant 3 — *Gym and Fitness Class Booking*
- **Main Resource:** `FitnessClass` (`title`, `type`, `startsAt`, `durationMin`, `capacity`, `level`, plus `id`, `createdAt`, `updatedAt`)
- **A1 Feature Preserved:** Karvonen Heart-Rate Training Zones Calculator (`lib/calculator.js` unchanged, all A1 unit tests still pass)
- **Repository:** https://github.com/SolomonDemeter07/wt2-3-Bekeshev_Askhat

---

## Overview

A server-rendered **Express 5** web application organized with the **MVC + Service + Repository** architecture, custom middleware, EJS templating, and JSON file persistence (`data/classes.json`). Users can browse, search, filter, sort, paginate, create, update, and delete `FitnessClass` sessions using the Post/Redirect/Get (`303`) pattern, query read-only JSON endpoints under `/api/*`, and calculate personalized Karvonen heart-rate training zones.

### Dependencies

- **Runtime dependencies (`dependencies`):** only `express` (`5.x`) and `ejs`.
- **Development dependency (`devDependencies`):** `supertest` — installed strictly for the bonus `node:test` + Supertest integration test suite (`tests/api.test.js`); not imported by application code at runtime.

---

## Project Structure

```text
├── app.js                         # Express 5 app setup and strict middleware chain (exported for tests)
├── server.js                      # Imports app.js and calls app.listen(process.env.PORT || 3000)
├── routes/
│   ├── pages.routes.js            # GET /, GET /about
│   ├── classes.routes.js          # HTML CRUD routes mounted at /classes (/new before /:id)
│   ├── calculator.routes.js       # GET /calculator
│   └── api.routes.js              # Read-only JSON routes mounted at /api
├── controllers/
│   ├── classes.controller.js      # Shared controller for HTML pages and /api/classes JSON
│   └── calculator.controller.js   # Shared controller for /calculator HTML and /api/calculate JSON
├── services/
│   └── classes.service.js         # CLASS_SCHEMA, search/filter/sort/pagination, business rules (no req/res/fs)
├── models/
│   └── classes.repository.js      # Async fs/promises CRUD with write queue on data/classes.json
├── middlewares/
│   ├── logger.js                  # Custom request logger (method, URL, status, duration ms on finish)
│   ├── validate.js                # Reusable validate(schema) factory (string, number, integer, date, enum)
│   ├── load-class.js              # Loads FitnessClass by :id into req.item / res.locals.item or sends 404
│   ├── not-found.js               # 404 handler for unknown routes
│   └── error-handler.js           # Central 4-parameter error handler (HTML for pages, JSON for /api/*)
├── views/
│   ├── partials/
│   │   ├── header.ejs             # Shared HTML head and navigation bar
│   │   └── footer.ejs             # Shared footer with student name and ID
│   ├── classes/
│   │   ├── list.ejs               # List page with search, type filter, sort, and pagination
│   │   ├── show.ejs               # Class details page with flash banner and delete confirmation
│   │   └── form.ejs               # Reusable create/edit form with validation & conflict error feedback
│   ├── home.ejs                   # Domain overview and upcoming classes
│   ├── calculator.ejs             # A1 Karvonen Heart-Rate Zones calculator view
│   ├── about.ejs                  # Student info, variant, domain, and architecture summary
│   └── error.ejs                  # HTML error page (400, 404, 409, 500)
├── public/
│   └── style.css                  # Responsive styles for tables, forms, badges, alerts, and pagination
├── lib/
│   ├── calculator.js              # Unchanged A1 pure Karvonen heart-rate zones module
│   └── validate.js                # Calculator input bounds and cross-field validation
├── data/
│   └── classes.json               # 10 realistic FitnessClass seed records (includes Askhat Bekeshev, 250187)
└── tests/
    ├── calculator.test.js         # Unchanged A1 unit tests (6 tests)
    ├── validate.test.js           # Custom validate(schema) unit tests (4 tests)
    └── api.test.js                # Supertest tests for JSON API, business rules, and XSS escaping (7 tests)
```

### Middleware Order in `app.js`

1. Body parsers (`express.urlencoded`, `express.json`) and static assets (`express.static` with `index: false`)
2. Custom request `logger` (`res.on('finish')`)
3. Mounted routers (`/`, `/classes`, `/calculator`, `/api`)
4. `notFound` (`404`)
5. Central `errorHandler(err, req, res, next)`

---

## Installation and Running

Requires **Node.js 24+** (tested on Node.js LTS).

```bash
npm install
npm test
npm start
```

For automatic reload during development:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser. Copy `.env.example` to `.env` if you want to override `PORT` (default: `3000`).

---

## Pages (Server-Rendered with EJS)

| Method | Path | Purpose | Success | Errors |
|--------|------|---------|---------|--------|
| `GET` | `/` | Home page with domain summary, upcoming classes, and links | `200` | — |
| `GET` | `/classes` | List classes with search (`?q=`), type filter (`?type=`), sort (`?sort=&order=`), and pagination (`?page=&limit=`) | `200` | `400` for invalid query values |
| `GET` | `/classes/new` | Empty form to create a `FitnessClass` | `200` | — |
| `POST` | `/classes` | Create a `FitnessClass` (PRG pattern) | `303` redirect to `/classes/:id?msg=created` | `400` validation or past date; `409` schedule conflict (re-renders form with entered values and error messages) |
| `GET` | `/classes/:id` | Details page for a single `FitnessClass` | `200` | `404` HTML error page |
| `GET` | `/classes/:id/edit` | Pre-filled form to edit an existing `FitnessClass` | `200` | `404` HTML error page |
| `POST` | `/classes/:id` | Update an existing `FitnessClass` (PRG pattern) | `303` redirect to `/classes/:id?msg=updated` | `400`, `404`, `409` (re-renders form on `400`/`409`) |
| `POST` | `/classes/:id/delete` | Delete a `FitnessClass` after browser `confirm()` | `303` redirect to `/classes?msg=deleted` | `404` HTML error page |
| `GET` | `/calculator` | A1 Karvonen Heart-Rate Training Zones calculator | `200` | `400` HTML form with field errors |
| `GET` | `/about` | Student name, ID (`250187`), Variant 3, and domain summary | `200` | — |

### Search, Filter, Sort & Pagination Query Parameters

- `?q=` — case-insensitive search across `title`, `type`, and `level`.
- `?type=` — filters by enum (`yoga`, `crossfit`, `boxing`, `pilates`, `cardio`, `strength`).
- `?sort=&order=` — sorts by `startsAt`, `title`, `durationMin`, `capacity`, or `createdAt` with `asc` or `desc`. Any invalid value returns `400`.
- `?page=&limit=` *(Bonus)* — paginates the list page with **Previous** / **Next** links that preserve all active search, filter, and sort values.

---

## Read-Only JSON Endpoints

Controllers and services are shared with the HTML pages; only the output format (`res.render` vs `res.json`) differs.

| Method | Path | Purpose | Success | Errors |
|--------|------|---------|---------|--------|
| `GET` | `/api/classes` | JSON array of classes supporting `q`, `type`, `sort`, `order` (and optional `page`, `limit`) | `200` JSON array | `400` JSON `ValidationError` |
| `GET` | `/api/classes/:id` | Single `FitnessClass` JSON object | `200` JSON object | `404` JSON `{ "error": "NotFound", "message": "..." }` |
| `GET` | `/api/calculate` | A1 Karvonen Heart-Rate Zones calculation (`?age=20&restingHr=60`) | `200` JSON `{ input, result, calculatedAt }` | `400` JSON `ValidationError` |
| *any* | `/api/*` (unknown) | Unknown API route | — | `404` JSON `{ "error": "NotFound", "message": "..." }` |

---

## Business Rules

Implemented in the service layer (`services/classes.service.js`), independent of HTTP/Express objects:

1. **No Overlapping Same-Type Studio Classes (`409 Conflict`):** Each class type (`yoga`, `crossfit`, `boxing`, `pilates`, `cardio`, `strength`) shares a dedicated studio zone. Before creating or updating a class, the service calculates its time window `[startsAt, startsAt + durationMin)` and checks all existing classes of the same `type` (excluding the record itself on update). If two windows overlap (`startA < endB && startB < endA`), the service throws a `CONFLICT` domain error which `errorHandler` maps to HTTP `409` and displays directly on the form while preserving the user's input. Back-to-back sessions (`endA === startB`) and different studio types at the same time are allowed.
2. **Future Schedule Requirement (`400 Bad Request`):** Every created or updated class must have a `startsAt` timestamp strictly in the future; past timestamps are rejected with a `VALIDATION_ERROR` mapped to HTTP `400`.

---

## Security & XSS Protection

- All user-supplied values in EJS templates are rendered with `<%= %>` (HTML-escaped).
- `<%- %>` is strictly restricted to partial includes (`<%- include('partials/header') %>` and `<%- include('partials/footer') %>`).
- Verified both manually in the browser and automatically in `tests/api.test.js` by creating a class titled `<script>alert(1)</script>` and confirming it renders literally as escaped text without executing JavaScript.

---

## Screenshots

### 1. Classes List with Active Filter & Sort (`GET /classes?type=yoga&sort=capacity&order=desc`)
![Classes list with filters](docs/screenshots/a2-01-list-filters.png)

### 2. Form Validation Errors (`400 Bad Request` with preserved input)
![Create form with validation errors](docs/screenshots/a2-02-form-errors.png)

### 3. Class Details Page (`GET /classes/:id`)
![Class details page](docs/screenshots/a2-03-details.png)

### 4. Not Found Error Page (`404 Not Found`)
![404 Not Found page](docs/screenshots/a2-04-404.png)

### 5. XSS Escaping Test (`<script>alert(1)</script>` rendered safely without alert)
![XSS script escaping test](docs/screenshots/a2-05-xss-script-test.png)
