# Zana

**Construction equipment, shared.** A marketplace where contractors and equipment owners in
Kenya list, find and rent construction equipment — from a spirit level to an excavator - with
tracked rentals, booked collection windows and a trust layer.


Built for **SDG 9 — Industry, Innovation and Infrastructure**: small contractors can rent the
machinery they could never afford to buy.

## Live

| | URL |
|---|---|
| **API** | https://zana-api-v90r.onrender.com |
| **Frontend** | https://zana-kenya-black.vercel.app |

> The API runs on Render's free tier and sleeps after 15 minutes of inactivity.
> The first request afterwards takes 30–60 seconds; every request after that is
> instant. See [DEPLOYMENT.md](DEPLOYMENT.md) section 5.

## Features

- **Browse and search** equipment by keyword, category, county and maximum daily rate
- **Shortlist** items you want to come back to
- **Rent** by date range, with the total cost computed on the server

- **Track** a rental through its lifecycle: requested → approved → out for delivery → delivered → returned
- **Automatic late fees** calculated from the due date
- **Book a collection window**, with double-booking prevented server-side
- **Reviews**: renters rate equipment from the detail page, but only after returning it — enforced server-side, once per rental
- **Admin desk**: approve listings, approve rentals, advance delivery status
## Screenshots

Captured from the live deployment at https://zana-kenya-black.vercel.app

![The catalogue](client/public/dash.png)

![An equipment detail page with the availability calendar](client/public/detailed_item.png)

![The admin desk](client/public/Admin.png)


## Tech stack

| Layer | Technology |
|---|---|
| Backend | NestJS 12 (TypeScript, ESM), port 3000 |
| ORM | Prisma 6.19 with PostgreSQL |
| Auth | JWT via passport-jwt, bcrypt (bcryptjs), role guards |
| Frontend | React 19 + Vite, Tailwind CSS v4, React Router |
| Tests | Vitest (unit) + Supertest (e2e) |
| Deploy | Render (API) + Vercel (frontend) + Neon (production database) |

## Structure

```
zana-kenya/
├── api/
│   ├── prisma/
│   │   ├── schema.prisma         7 models
│   │   ├── migrations/
│   │   ├── seed.ts               6 categories, 3 users
│   │   └── seed-equipment.ts     40 listings
│   ├── src/
│   │   ├── prisma/               PrismaService
│   │   ├── auth/                 JWT, roles guard
│   │   ├── categories/
│   │   ├── equipment/
│   │   ├── rentals/
│   │   ├── slots/
│   │   ├── reviews/
│   │   └── admin/
│   └── test/                     e2e tests
├── client/
│   └── src/
│       ├── components/           EquipmentCard, AvailabilityCalendar
│       ├── pages/
│       └── context/
├── docs/
│   ├── team/                     one profile per member
│   └── screenshots/
├── CONTRIBUTING.md
├── DEPLOYMENT.md
├── CONTRIBUTIONS.md
└── README.md
```

## Known limitations

Documented rather than hidden — see [DEPLOYMENT.md](DEPLOYMENT.md) section 8.

- **Free-tier sleeping.** The Render service sleeps after 15 minutes idle; the
  first request afterwards is slow.
- **`availableUnits` is denormalised.** Per-date availability is computed from
  overlapping rentals, but the stored counter can drift and is not the source
  of truth.
- **Guard order in `PATCH /rentals/:id/status`.** Some invalid transitions
  return `409` where `400` would be more accurate.

## Getting started

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for full setup including the Postgres role creation
and the npm script-approval step that this project needs.

```bash
git clone https://github.com/Musyoki-Musyoka/zana-kenya.git
cd zana-kenya/api
npm install
npm install-scripts approve prisma @prisma/engines @prisma/client esbuild && npm rebuild
cp .env.example .env          # fill in YOUR_USERNAME and JWT_SECRET
rm -f prisma.config.ts
npx prisma migrate dev
npx tsx prisma/seed.ts
npm run start:dev
```

```bash
cd ../client
npm install
echo "VITE_API_URL=http://localhost:3000" > .env
npm run dev
```

## API

Base URL: `http://localhost:3000`

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | Returns `{ access_token, user }` |
| POST | `/auth/login` | public | Returns `{ access_token, user }` |
| GET | `/auth/profile` | JWT | Returns `{ userId, email, role }` |
| GET | `/categories` | public | 6 categories |
| GET | `/equipment` | public | `{ data, meta }` — `search`, `categoryId`, `county`, `maxPrice`, `available`, `page`, `limit` |
| GET | `/equipment/:id` | public | Includes category, owner, `avgRating`, `reviewCount` |
| GET | `/equipment/:id/booked-dates` | public | `[{ startDate, endDate }]` — feeds the calendar |
| POST | `/equipment` | JWT | Creates a `PENDING` listing |
| GET | `/equipment/:id/reviews` | public | Reviews with author name |
| POST | `/equipment/:id/reviews` | JWT | Only from your own `RETURNED` rental |
| POST | `/rentals` | JWT | Total cost computed server-side |
| GET | `/rentals/me` | JWT | Your rentals |
| GET | `/rentals` | ADMIN | All rentals |
| PATCH | `/rentals/:id/status` | ADMIN | Advances status, applies `fineAmount` |
| POST | `/slots` | JWT | 409 on overlap |
| GET | `/slots/me` | JWT | Your booked collection windows |
| GET | `/shortlist/me` | JWT | Saved items with `avgRating`, `reviewCount` |
| POST | `/shortlist/:equipmentId` | JWT | 201, or 409 if already saved |
| DELETE | `/shortlist/:equipmentId` | JWT | `{ removed: true, equipmentId }`; 404 if not saved |
| GET | `/admin/equipment` | ADMIN | All listings including `PENDING` |
| PATCH | `/admin/equipment/:id` | ADMIN | Approve / reject |
| PATCH | `/admin/equipment/:id/details` | ADMIN | Correct title, rate, county, units |
| GET | `/admin/users` | ADMIN | All users, password hashes excluded |
| PATCH | `/admin/users/:id/role` | ADMIN | Promote / demote; blocks removing the last admin |
| GET | `/admin/slots` | ADMIN | Every collection window |
| DELETE | `/admin/slots/:id` | ADMIN | Remove a window |
| DELETE | `/admin/reviews/:id` | ADMIN | Removes a review |

**Roles:** `USER`, `ADMIN`

## Data model

- **User** — email (unique), name, hashed password, phone, county, role
- **Category** — name and slug, both unique
- **Equipment** — title, rate per day, condition enum, `totalUnits` / `availableUnits`, county, owner, status
- **ShortlistItem** — one row per user per saved item, `@@unique([userId, equipmentId])`
- **RentalRequest** — snapshots `equipmentName` and `ratePerDay`, plus dates, total, fine, status
- **CollectionSlot** — one per rental (`rentalId @unique`), date plus `HH:MM` start and end
- **Review** — one per rental (`rentalId @unique`), 1–5 rating, optional comment

### Why rentals snapshot the name and rate

A rental is a historical record. If an owner later renames a listing or changes the price, an old
rental must still show what was agreed. So the title and rate are copied onto the rental at
creation. `equipmentId` stays as a live pointer for joining.

### Why `availableUnits` is separate from `totalUnits`

`totalUnits` is what the owner owns; `availableUnits` is what is free right now. Approving a
rental decrements it, returning restores it, both inside a transaction. That is why the catalog
can show "3 of 4 available" changing live.

## Tests

```
cd api
npm test          # unit - 15 tests
npm run test:e2e  # e2e  - 20 tests
```

| Suite | Type | Tests | What it proves |
|---|---|---|---|
| `src/rentals/late-fee.spec.ts` | unit | 6 | late fee across the 0 / 7 / 14 day boundaries |
| `src/rentals/rental-pricing.spec.ts` | unit | 9 | day counting, partial days round up, inverted ranges, cost maths |
| `test/moderation.e2e-spec.ts` | e2e | 7 | `PENDING` and `REJECTED` listings stay out of the public catalog; admin sees them; 401/403 |
| `test/reviews.e2e-spec.ts` | e2e | 9 | a review is only possible from your own `RETURNED` rental; duplicate, wrong listing and out-of-range ratings all refused |
| `test/zana.e2e-spec.ts` | e2e | 4 | authentication, admin-only access and the rental lifecycle |

**35 tests.** The e2e suites boot the real `AppModule` against a real database,
so guards, pipes and Prisma are all exercised - nothing is mocked.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| ADMIN | admin@zana.co.ke | admin123 |
| USER (owner) | owner@zana.co.ke | owner123 |
| USER (renter) | renter@zana.co.ke | renter123 |

## Team

| Member | Role |
|---|---|
| Anthony Musyoka | Team Lead, Backend Lead |
| Anne Mutahi | Frontend Lead |
| Jonah | Availability calendar, seed data, e2e tests |
| Vincent Kipkosgei | Data and assets |
| Amos | Deployment |

See [CONTRIBUTIONS.md](CONTRIBUTIONS.md) for what each person built, and
[DEPLOYMENT.md](DEPLOYMENT.md) for how this is hosted.
