# AI Usage Disclosure — Assignment 1

- **Student:** Askhat Bekeshev (`250187`)
- **Variant:** Variant 3 — *Gym and Fitness Class Booking*

## AI Tools Used

- **Gemini (Antigravity Assistant):** Used as a study and debugging assistant during development.

## Where AI assisted

1. **Concept clarification:** Discussed how Node.js reads streamed `http.IncomingMessage` bodies via `data`/`end` events without blocking the Event Loop, and how to serialize concurrent file writes with a simple Promise chain instead of external locking packages.
2. **Debugging minor issues:** Helped troubleshoot a Windows PowerShell script execution policy error with `npm` and caught edge cases during testing (such as handling socket drainage when returning `413 Payload Too Large` early and avoiding `Number("") === 0` coercion before empty-string checks).
3. **Frontend styling & documentation formatting:** Assisted with responsive CSS grid rules and accessible color badges in `public/style.css`, as well as formatting the Markdown endpoint table and layout of `README.md`.

## What I implemented and verified myself

1. **Core Node.js HTTP server & routing (`server.js`, `lib/http-utils.js`):** Implemented `http.createServer`, the `Map`-based route table (`"METHOD /path"`), centralized `404` and `405` (`Allow` header) handling, `res.on('finish')` request timing logs, streamed `application/x-www-form-urlencoded` body parsing with the 10 KB limit, and the CSV export endpoint (`GET /api/history.csv`).
2. **Domain logic, validation & unit tests (`lib/calculator.js`, `lib/validate.js`, `tests/calculator.test.js`):** Implemented Variant 3's Karvonen heart-rate training zones formula (`maxHR = 220 - age`, five intensity zones from 50% to 100% without intermediate rounding), server-side field and cross-field validation (`restingHr < maxHr`), and `node:test` unit tests covering hand-calculated values and category boundaries.
3. **Async persistence & manual testing (`lib/storage.js`, `data/history.json`):** Implemented `fs/promises` JSON storage, configured personal student metadata and seed records, and tested all HTML and JSON routes via browser DevTools and Postman.
