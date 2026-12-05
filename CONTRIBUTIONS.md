# Contributions

<!-- ============================================================
     ⛔ DO NOT SUBMIT THIS FILE WHILE ANY "TODO:" LINE REMAINS.
     Run:  bash check-submission.sh
     ============================================================ -->

Grading reads this as an **individual** log, alongside a private peer evaluation.
Be specific: name the files, the endpoints, the pages, and link the PRs.

> "Helped with the frontend" scores nothing.
> "Built the catalog page with debounced search — `client/src/pages/Catalog.jsx`, PR #12" scores everything.

---

## Anthony Musyoka — Team Lead, Backend Lead

**Built**

- Prisma schema: 7 models and 4 enums
- Authentication: register, login, JWT strategy, RolesGuard — `api/src/auth/**`
- Categories and equipment modules with search, filters and pagination — `api/src/categories/**`, `api/src/equipment/**`
- Reviews module with five validation rules — `api/src/reviews/**`
- Rentals module: server-computed total, status transitions, late fees
- Seed data: 6 categories, 3 users
- Project docs: `README.md`, `CONTRIBUTING.md`, `DEPLOYMENT.md`
- Deployment and the recorded demo

**Pull requests:** _add links_

---

## TODO: MEMBER_2_NAME — Frontend Lead

**Built**

- TODO: name every page and component you built, with file paths

**Pull requests**

- TODO: link your merged PRs

---

## TODO: MEMBER_3_NAME — Calendar and Admin UI

**Built**

- TODO: describe the availability calendar and admin screens, with file paths

**Pull requests**

- TODO: link your merged PRs

---

## Jonah — Availability calendar and seed data

**Built**

- `client/src/pages/EquipmentDetail.jsx` — the monthly availability calendar:
  Monday-first grid, month navigation, booked dates struck through and
  unclickable, and a guard that refuses a date range crossing an existing
  booking. Wired to `GET /equipment/:id/booked-dates`.
- `api/prisma/seed-reviews.ts` — creates 6 listings, walks 20 rentals to
  `RETURNED` and attaches a review to each, using upserts so it is safe to
  re-run. Gives the deployed app real star ratings.
- `api/test/zana.e2e-spec.ts` — 4 e2e tests over auth, admin access and the
  rental lifecycle.

**Pull requests:** #78

Your edit kwa  contributions.md file...
---

## TODO: MEMBER_5_NAME — QA and Deployment

**Built**

- TODO: describe the deployment config and the tests you wrote, with file paths

**Pull requests**

- TODO: link your merged PRs
