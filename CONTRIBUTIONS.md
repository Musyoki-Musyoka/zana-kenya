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

## Anne Mutahi — Frontend Lead

**Built**

- Built the shared frontend foundation and visual theme, including global styles, mobile-responsive layouts, typography, colors and component styling — `client/src/index.css`
- Built the catalog hero and shortlist page — `client/src/pages/Catalog.jsx`, `client/src/pages/Shortlist.jsx`
- Added the equipment card heart toggle for saving and removing equipment — `client/src/components/EquipmentCard.jsx`
- Added the `/shortlist` route and navigation link — `client/src/App.jsx`, `client/src/components/Nav.jsx`
- Added my team profile — `docs/team/anne.md`
- Added website screenshots and their README documentation — `README.md`, `client/public/Admin.png`, `client/public/dash.png`, `client/public/detailed_item.png`

**Pull requests**

- [#75](https://github.com/Musyoki-Musyoka/zana-kenya/pull/75)


---

## TODO: MEMBER_3_NAME — Calendar and Admin UI

**Built**

- TODO: describe the availability calendar and admin screens, with file paths

**Pull requests**

- TODO: link your merged PRs

---

## Vincent kipkosgei — Data and Assets

**Built**

- `api/prisma/seed-equipment.ts` — 40 listings across 6 categories with real descriptions, prices and Kenyan counties, using upserts keyed on `(title, county)` so it is safe to re-run.
- Sourced and added 40 matching images to `client/public/equipment/**`
- Captured and added 6 screenshots to `docs/screenshots/**` — catalogue, detail, availability calendar, my-rentals, admin, and mobile — from the live deployed app.

**Pull requests**

- PR #69

---

## TODO: MEMBER_5_NAME — QA and Deployment

**Built**

- TODO: describe the deployment config and the tests you wrote, with file paths

**Pull requests**

- TODO: link your merged PRs
