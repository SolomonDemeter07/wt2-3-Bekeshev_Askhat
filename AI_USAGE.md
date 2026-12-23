# AI Usage Disclosure — Assignment 1 & Assignment 2

- **Student:** Askhat Bekeshev (`250187`)
- **Variant:** Variant 3 — *Gym and Fitness Class Booking*

## AI Tools Used

- **Gemini (Antigravity Assistant):** Used as an architecture, debugging, and documentation assistant across A1 and A2.

---

## Assignment 2 — Express 5 MVC Architecture

### Where AI assisted

1. **Architecture & Express 5 conventions:** Discussed how to keep strict separation between routes, controllers, services, and the repository without leaking `fs` into controllers or `req`/`res`/status codes into services, and how Express 5 automatically forwards rejected async promises to the 4-parameter error handler without `try/catch` boilerplate.
2. **Validation & middleware design:** Assisted with designing the reusable `validate(schema)` middleware factory (including calendar-date checks such as rejecting impossible dates like February 31) and wiring `res.locals.formContext` so `400` validation errors and `409` conflict errors cleanly re-render the EJS form with preserved inputs.
3. **EJS templates, styling & documentation:** Assisted with responsive CSS rules in `public/style.css`, pagination query-string preservation in `views/classes/list.ejs`, Supertest boilerplate, and formatting the `README.md` route tables.

### What I implemented and verified myself

1. **Express 5 setup & repository (`app.js`, `server.js`, `models/classes.repository.js`, `data/classes.json`):** Split app creation from `app.listen()`, configured Express 5 with EJS and static serving (`index: false`), built the async `fs/promises` JSON repository with a serialized write queue, and authored 10 domain-realistic `FitnessClass` seed records including my full name and student ID.
2. **Middleware chain & domain rules (`middlewares/*`, `services/classes.service.js`):** Built custom `logger`, `validate(schema)`, `loadClass`, `notFound`, and `errorHandler` middlewares in the required order, plus service-layer search, enum filtering, sorting, pagination, future-date enforcement (`400`), and studio schedule overlap prevention (`409 Conflict`).
3. **MVC routes, controllers, EJS views & tests (`routes/*`, `controllers/*`, `views/*`, `tests/*`):** Connected shared controllers for HTML pages and `/api/*` JSON endpoints, verified `<%= %>` XSS escaping with `<script>alert(1)</script>`, confirmed PRG `303` redirects and flash banners, and ran `npm test` (17/17 passing tests across `calculator.test.js`, `validate.test.js`, and `api.test.js`).

---

## Assignment 1 — Node.js HTTP Server & Karvonen Calculator

### Where AI assisted

1. **Concept clarification:** Discussed how Node.js reads streamed `http.IncomingMessage` bodies via `data`/`end` events without blocking the Event Loop, and how to serialize concurrent file writes with a Promise chain.
2. **Debugging minor issues:** Helped troubleshoot PowerShell execution policy issues with `npm` and edge cases such as `Number("") === 0` coercion and `413 Payload Too Large` socket handling.
3. **Styling & documentation formatting:** Assisted with accessible category badge styles in `public/style.css` and Markdown formatting in `README.md`.

### What I implemented and verified myself

1. **Core Node.js HTTP server & routing:** Built the zero-dependency A1 HTTP server with `Map` routing, `404`/`405` handling, request timing logs, and CSV export.
2. **Karvonen heart-rate zones calculator (`lib/calculator.js`, `tests/calculator.test.js`):** Implemented the pure Karvonen formula and boundary unit tests, preserved unchanged in Assignment 2.
