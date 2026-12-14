# AI Usage Disclosure — Assignment 1

- **Student:** Askhat Bekeshev (`250187`)
- **Variant:** Variant 3 — *Gym and Fitness Class Booking*

## AI Tools Used

- **Google Antigravity (Gemini):** Used as a development assistant to break down the Assignment 1 specification, scaffold the built-in Node.js module structure (`server.js`, `lib/`, `public/`, `tests/`), and structure the README documentation.

## Which Parts Assisted by AI

1. **Specification breakdown & architecture:** Interpreting how Variant 3's Karvonen heart-rate zones formula maps to the required module layout (`calculator.js`, `validate.js`, `storage.js`, `http-utils.js`).
2. **Boilerplate & UI styling:** Drafting responsive CSS rules for category badges and accessible HTML form markup, as well as the CSV export helper (`GET /api/history.csv`) and `Map`-based route table.
3. **Unit test scaffolding:** Structuring `node:test` cases for typical values and category boundaries.

## What I Verified, Customized, and Tested Myself

1. **Domain math & boundaries:** Verified the Karvonen formula hand-calculations (`maxHR = 220 - age`, `zoneHR = (maxHR - restHR) * intensity + restHR`) across all five zones (`50–60%` through `90–100%`) and confirmed no intermediate rounding occurs.
2. **Personalization & seed data:** Configured personal student details (`Askhat Bekeshev`, ID `250187`) in the HTML footer, `/about` page, `package.json`, and initial seed record in `data/history.json`.
3. **Manual & API verification:** Tested `GET /`, `POST /calculate` (valid, `400` invalid with preserved form inputs, and `413` oversized body), `GET /api/calculate`, `GET /api/history?limit=...`, `DELETE /api/history`, `GET /api/history.csv`, `404`, and `405` responses locally and in Postman.
