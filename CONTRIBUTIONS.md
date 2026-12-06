# Contributions

Read alongside the private peer evaluation. Each entry names the files, the pages
and the pull requests behind it.

Team of five. Roles were assigned on day one; the split below reflects what each
person actually shipped.

---

## Anthony Musyoka — Team Lead, Backend Lead

**Architecture**

- Data model: 7 Prisma models (`User`, `Category`, `Equipment`, `ShortlistItem`,
  `RentalRequest`, `CollectionSlot`, `Review`) and 4 enums, with the constraints
  that carry the business rules — `@@unique([userId, equipmentId])` on the
  shortlist, `@unique` on `Review.rentalId` and `CollectionSlot.rentalId`, so a
  rental can be reviewed once and collected once.
- Task board with an explicit `Depends on` for every task, so build order was
  decided before code was written.

**Backend** — `api/src/**`

- Authentication: register, login, JWT strategy, `RolesGuard` — `auth/**`
- Categories and equipment: search across title, description and county;
  filters by category, county and max price; pagination — `categories/**`,
  `equipment/**`
- Rentals: server-computed total cost, stock checked **per date range**, status
  graph with four legal transitions in a single transaction — `rentals/**`
- Late fees computed from the due date — `rentals/late-fee.ts`
- Reviews with five validation rules (own rental, RETURNED, correct listing,
  once only, not your own listing) — `reviews/**`
- Collection slots with `HH:MM` validation and overlap rejection — `slots/**`
- Admin desk: listing approval, user roles with a last-admin guard, slot
  deletion, review moderation — `admin/**`
- Shortlist: `GET /shortlist/me`, `POST /shortlist/:equipmentId`,
  `DELETE /shortlist/:equipmentId` — `shortlist/**`

**Frontend**

- Availability strip on the equipment detail page
- Review form, listing only the signed-in user's own `RETURNED` rentals —
  `client/src/components/ReviewForm.jsx`

**Testing** — 35 tests across five files

- `api/src/rentals/late-fee.spec.ts` (6) and
  `api/src/rentals/rental-pricing.spec.ts` (9) — unit
- `api/test/moderation.e2e-spec.ts` (7) — `PENDING` and `REJECTED` listings stay
  out of the public catalog while the admin sees them
- `api/test/reviews.e2e-spec.ts` (9) — walks a rental through all four status
  transitions and proves every review shortcut is refused

**Deployment and documentation**

- Neon project, Render web service, production seed via the Neon SQL editor,
  CORS configuration
- `DEPLOYMENT.md`: ten problems with symptom, diagnosis, fix and lesson
- `README.md`, `CONTRIBUTING.md`, `CONTRIBUTIONS.md`
- Recorded demo

**Pull requests:** #61 #62 #63 #64 #65 #66 #67 #68 #70 #71 #72 #73 #74 #76 #80

---

## Anne Mutahi — Frontend Lead

**Built**

- `client/src/pages/Shortlist.jsx` — the saved-items page
- Catalogue hero with the crane image — `client/src/pages/Catalog.jsx`
- The shortlist heart toggle on `EquipmentCard`, including its disabled and
  error states
- The `/shortlist` route and navigation link — `client/src/App.jsx`,
  `client/src/components/Nav.jsx`
- Team profile — `docs/team/anne.md`
- Site screenshots — `docs/screenshots/`

**Pull requests:** #75 #82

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
- `api/test/zana.e2e-spec.ts` — 4 e2e tests over authentication, admin-only
  access and the rental lifecycle.

**Pull requests:** #78 #79

---

## Vincent Kipkosgei — Data and Assets

**Built**

- `api/prisma/seed-equipment.ts` — 40 listings across 6 categories with real
  descriptions, prices and Kenyan counties, using upserts keyed on
  `(title, county)` so it is safe to re-run.
- 40 matching images in `client/public/equipment/`.

**Pull requests:** #69 #84

---

## Amos — Deployment

**Built**

- The Vercel project and the first frontend deployment.
- Diagnosed and documented the GitHub App permission problem that blocked
  repository import — `DEPLOYMENT.md`, Problem 11.
- Documented the Vite environment variable requirement — `DEPLOYMENT.md`,
  section 4.

**Pull requests:** #83

---

## A note on the split

The backend, the testing and most of the documentation were carried by Anthony.
Frontend screens were shared between Anne and Jonah; Vincent supplied the seed
data, images and screenshots; Amos took the frontend deployment. That is an
honest description of how this project went, and it is written here rather than
smoothed over.
