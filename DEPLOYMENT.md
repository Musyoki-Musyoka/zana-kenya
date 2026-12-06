# Deployment

How **Zana Kenya** is deployed, what broke on the way, and how each problem was
fixed. Two applications, three services:

| App | Folder | Host | URL |
|---|---|---|---|
| API (NestJS + Prisma) | `api/` | Render | https://zana-api-v90r.onrender.com |
| Web client (React + Vite) | `client/` | Vercel | _see section 6_ |
| Database (PostgreSQL) | — | Neon | Frankfurt, `eu-central-1` |

---

## 1. Environment

Local development used:

- Node `v26.13.0`
- Prisma **6.19.3** (pinned deliberately — see problem 2)
- PostgreSQL 16 on `localhost:5432`, database `zana_local`
- API on port `3000`, client dev server on `5173`, Prisma Studio on `5555`

Production used the free tier of Neon, Render and Vercel. Total cost: **$0**.

---

## 2. Problems we hit, and what we did

### Problem 1 — `P1001: Can't reach database server` from the university network

**Symptom.** Creating the Neon project worked, and the connection string looked
correct, but every client failed:

```
Error: P1001: Can't reach database server at
`ep-...eu-central-1.aws.neon.tech:5432`
```

**Diagnosis.** Neon's direct endpoint listens on **5432**. The campus network
blocks outbound traffic to 5432. The database was running and the credentials
were right — the packet never left the building.

**Fix.** Two-track approach, because the two tracks are genuinely unrelated:

1. **For development:** local PostgreSQL on `localhost:5432` instead of Neon.
   Nothing about it is remote, so nothing is blocked.
2. **For production:** Neon is still the database, but **Render** talks to it,
   not a laptop. Render connects from a data centre with no such restriction.

**Lesson.** `localhost` is relative. The same code that fails from a laptop can
succeed from a server, because the network path is different — not the code.

### Problem 2 — Prisma 7 broke the build

`npm install prisma @prisma/client` resolved to Prisma 7, which changed client
generation and the config file format, and failed against our existing schema.

**Fix.** Pinned both packages to `6.19.3` in `package.json` and committed the
lockfile. Render then installed the exact same versions we had tested locally.

**Lesson.** For a deadline, pin your versions. `^6.19.3` is a range, and a range
can move under you between your machine and the build server.

### Problem 3 — `bcrypt` would not compile

```
gyp ERR! build error
```

`bcrypt` is a native addon; it compiles C++ at install time and needs a
toolchain. It also fails on some hosts with no build tools.

**Fix.** Switched to `bcryptjs@3.0.3` — pure JavaScript, same API
(`hash`, `compare`), no compilation. Passwords are still bcrypt hashes and the
stored format (`$2b$10$...`) is identical.

**Lesson.** Prefer pure-JS dependencies on platforms you don't control.

### Problem 4 — 11 × `TS2307: Cannot find module`

The Nest build failed on missing types for JWT, Passport and validation.

**Fix.**

```bash
npm i @nestjs/jwt @nestjs/passport passport passport-jwt class-validator class-transformer
npm i -D @types/passport-jwt @types/bcrypt tsx
```

The distinction that matters: `passport` is the runtime dependency,
`@types/passport-jwt` is compile-time only. Getting that wrong produces a build
error or a runtime crash, never a useful message.

### Problem 5 — Render built nothing: wrong root directory

The first deploy cloned the monorepo root, found no `package.json` for the API,
and failed immediately.

**Fix.** On the Render service, **Settings → Build & Deploy**:

| Setting | Value |
|---|---|
| Root Directory | `api` |
| Build Command | `npm install && npx prisma generate && npm run build` |
| Start Command | `npx prisma migrate deploy && node dist/main.js` |

Three details that are easy to get wrong:

- **`npx prisma generate` must be in the build command.** `dist/` is built on
  Render; the Prisma client is generated, not committed, and is gitignored.
  Skip it and the build succeeds but the app crashes on first query.
- **`prisma migrate deploy` must be in the start command**, not the build.
  It applies committed migrations only, is idempotent, and is safe to run on
  every boot. `migrate dev` is a developer command and refuses to run
  non-interactively.
- **`node dist/main.js`, not `dist/main`.** The API is ESM (`"type": "module"`),
  where extensionless imports do not resolve.

### Problem 6 — Neon's pooled endpoint broke migrations

The connection string Neon offers by default is the **pooled** one:

```
postgresql://neondb_owner:***@ep-purple-dawn-bhn8enmc-pooler.c-10.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

Two things in it break Prisma:

| Part | Problem | Fix |
|---|---|---|
| `-pooler` in the host | PgBouncer in transaction mode cannot hold the prepared statements migrations need | delete `-pooler` |
| `&channel_binding=require` | not a parameter Prisma understands | delete it |

Working string:

```
postgresql://neondb_owner:PASSWORD@ep-purple-dawn-bhn8enmc.c-10.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

The direct (non-pooled) endpoint is fine for this app: one API instance, a
handful of connections, no need for a pooler.

### Problem 7 — no way to seed a managed database

`npx tsx prisma/seed.ts` from a laptop failed with `P1001` (problem 1). The
obvious alternative — Render's shell — is **not available on the free plan**:

> *Shell is not supported for free compute plans.*

**Fix.** Generated an idempotent `seed-production.sql` and ran it in
**Neon → SQL Editor**, which is a browser tool and therefore HTTPS on 443.

Three properties made it safe to paste into production:

1. **Idempotent.** `ON CONFLICT ("slug") DO NOTHING` for categories,
   `ON CONFLICT ("email") DO UPDATE` for users, and `WHERE NOT EXISTS` for
   equipment. Running it twice still leaves 40 listings, not 80. A failure
   halfway through was therefore recoverable by simply running it again.
2. **Transactional.** The whole file is wrapped in `BEGIN; ... COMMIT;`, so a
   single bad statement rolls back every insert rather than leaving a
   half-seeded database.
3. **Resolved by natural key, never by hardcoded id.** Category and owner ids
   are looked up by slug and email:

   ```sql
   (SELECT "id" FROM "Category" WHERE "slug" = 'heavy-machinery')
   ```

   Neon's sequences do not start where local development's did, so a literal
   `categoryId = 1` would have pointed at nothing.

The user rows were generated with the same `bcryptjs` the app uses, so
`admin123` verifies correctly against `bcrypt.compare()` in `auth.service.ts`.
A hand-written hash would have failed silently as a 401 on a correct password.

### Problem 8 — availability was date-blind

Not strictly a deployment fault, but it only appeared once real data was in
front of us. `Equipment.availableUnits` was being decremented on booking and
incremented on return, with no reference to dates. Two bookings for the same
machine in December and December alternately exhausted the counter: the second
booking correctly said `409 Not enough units`.

**Fix.** Availability is now computed per date range by summing the `units` of
live rentals that overlap the requested window:

```ts
const overlapping = await this.prisma.rentalRequest.findMany({
  where: {
    equipmentId: equipment.id,
    status: { in: [...ACTIVE_RENTAL_STATUSES] },
    startDate: { lte: end },
    endDate: { gte: start },
  },
  select: { units: true },
});
```

This surfaced again during testing — see problem 10, where it rejected our own
test fixture.

### Problem 9 — CORS ordering

`main.ts` allows exactly two origins:

```ts
app.enableCors({
  origin: ['http://localhost:5173', process.env.FRONTEND_URL ?? ''],
  credentials: true,
});
```

The API is deployed before the frontend, so `FRONTEND_URL` does not exist yet.
The order is forced:

1. Deploy the API with `FRONTEND_URL` **empty**.
2. Deploy the client, get its URL.
3. Put that URL back into Render's `FRONTEND_URL` and save — which redeploys.

A wrong `FRONTEND_URL` produces **no error message in the UI** — just a request
blocked by the browser, visible only in the console. This single variable is the
most common cause of "the deployed site is blank".

### Problem 10 — our own test suite was wrong, not the code

`test/reviews.e2e-spec.ts` failed with four identical errors:

```
AssertionError: expected 409 to be 201
 ❯ makeRental test/reviews.e2e-spec.ts:80:24
```

The test reused one listing across several tests. That listing had
`totalUnits: 1`, and the first test left it `REQUESTED` — which counts as
active. The second test therefore tried to double-book a single unit on
overlapping dates, and the API refused with `409`, correctly.

**Fix.** Every test now creates its own listing, and `afterAll` deletes them in
foreign-key order (reviews → slots → rentals → equipment).

**Lesson.** A failing test is a question, not a verdict. Four identical failures
almost always mean the *setup* is broken; genuinely broken code tends to fail in
varied ways. Read the assertion line — `makeRental:80` is inside a helper, which
says the behaviour under test was never reached.
Problem 11 — Repository missing from Vercel's import list

Symptom: The "zana-kenya" repository was not appearing in Vercel's Import Git Repository list, even though I was already a collaborator on the GitHub repository.

Diagnosis: Vercel's GitHub App did not have the necessary repository access permissions. Being a GitHub collaborator alone did not guarantee that Vercel could access the repository.

Fix: I opened Vercel's Import Git Repository page, selected Adjust GitHub App Permissions, and was redirected to GitHub. Under Repository Access, I selected Only select repositories, selected "zana-kenya", and saved the permissions. I then returned to Vercel and refreshed the repository list.

Lesson: GitHub repository collaboration permissions and Vercel GitHub App permissions are separate. Always ensure that the Vercel GitHub App has access to the repository before attempting deployment.


---

## 3. Deploying the API to Render

1. `render.com` → sign in with GitHub → **New +** → **Web Service** → connect
   `Musyoki-Musyoka/zana-kenya`.
2. Fill in:

   | Field | Value |
   |---|---|
   | Name | `zana-api` |
   | Region | Frankfurt |
   | Branch | `main` |
   | Root Directory | `api` (behind **Advanced**) |
   | Runtime | Node |
   | Build Command | `npm install && npx prisma generate && npm run build` |
   | Start Command | `npx prisma migrate deploy && node dist/main.js` |
   | Instance Type | Free |

3. **Environment** → three variables:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | the Neon direct connection string (problem 6) |
   | `JWT_SECRET` | `openssl rand -base64 32` |
   | `FRONTEND_URL` | empty for now (problem 9) |

   `JWT_SECRET` must be stable from the first deploy onwards — changing it
   invalidates every issued token and logs everyone out.

4. **Deploy Web Service**. A successful first deploy logs, in order:

   ```
   Generated Prisma Client (v6.19.3)
   Applying migration 20261202091004_init_zana
   Applying migration 20261202125422_add_reviews
   All migrations have been successfully applied.
   Nest application successfully started
   ==> Your service is live
   ```
   

5. Verify:

   ```bash
   curl https://zana-api-v90r.onrender.com/categories
   ```

   `[]` is success: the process is up, Prisma connected, the table exists and is
   empty. An empty array is a *healthy* answer.

### Seeding production

Neon → **SQL Editor** → paste the contents of `seed-production.sql` → **Run**,
then verify:

```sql
SELECT COUNT(*) FROM "Category";   -- 6
SELECT COUNT(*) FROM "User";       -- 3
SELECT COUNT(*) FROM "Equipment";  -- 40
```

Confirm it from outside the database entirely:

```bash
curl "https://zana-api-v90r.onrender.com/equipment?limit=3"
curl -X POST https://zana-api-v90r.onrender.com/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@zana.co.ke","password":"admin123"}'
```

A token in the second response proves the whole chain: Render → Neon → Prisma →
bcrypt → JWT.

---

## 4. Deploying the client to Vercel

1. `vercel.com` → sign in **with GitHub**.
2. **Add New → Project** → **Import Git Repository** → `zana-kenya`.
   - If the repo is missing from the list, Vercel's GitHub App simply has not
     been granted access to it. Click **Adjust GitHub App Permissions** next to
     the search box → tick `zana-kenya` → **Install**.
   - Being a GitHub collaborator is **not** sufficient: Vercel keeps its own
     repository permission list.
3. Configure:

   | Setting | Value |
   |---|---|
   | Root Directory | `client` |
   | Framework Preset | Vite |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |

4. **Environment Variables**:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://zana-api-v90r.onrender.com` |

   - The `VITE_` prefix is **mandatory**. Vite only exposes variables with it to
     browser code; a variable named `API_URL` is silently absent at runtime.
   - **No trailing slash.** `${base}/equipment` with `base = ".../"` produces
     `//equipment`.
5. Deploy. `client/vercel.json` carries the SPA rewrite, so a deep link such as
   `/equipment/12` is served `index.html` rather than a 404:

   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
6. Copy the deployment URL back into Render's `FRONTEND_URL` and save.
7. Verify on the live site: the catalog loads, login works, a shortlist item can
   be saved.

---
Deployment challenge: Configuring environment variables in Vercel

During deployment, I initially found the environment variable configuration confusing, particularly when setting the variable key and value and selecting the appropriate deployment environments.

Solution: I opened the Vercel project configuration, located Environment Variables, entered the required key ("VITE_API_URL") and the backend API URL as its value, selected the appropriate deployment environments, and redeployed the application.

Lesson: Environment variables must be configured correctly in the hosting platform. Frontend applications using Vite require the appropriate "VITE_" prefix for client-side environment variables.

## 5. Free-tier behaviour

Worth knowing before a demo.

| Service | Sleeps? | After | Wake time | How it wakes |
|---|---|---|---|---|
| Render (web service) | Yes | 15 min idle | 30–60 s | any HTTP request |
| Neon (compute) | Yes | ~5 min idle | ~1 s | first query |
| Vercel (static) | No | — | — | — |

There is no process to start and no terminal to keep open: Render runs
`node dist/main.js` inside a container it manages, and restarts it on crash.

Warm the API before recording the demo:

```bash
for i in 1 2 3; do
  curl -s -o /dev/null -w "%{http_code} in %{time_total}s\n" \
    https://zana-api-v90r.onrender.com/categories
  sleep 2
done
```

The first call after idling takes 30–60 s; the second is instant. This is a
deliberate free-tier limitation, not a defect.

---

## 6. Live URLs

| | URL |
|---|---|
| API | https://zana-api-v90r.onrender.com |
| Client | https://zana-kenya-black.vercel.app |
| Client (legacy) | https://zana-kenya.vercel.app |
| Repository | https://github.com/Musyoki-Musyoka/zana-kenya |

The **legacy** deployment points at an older fork and can lag behind `main`.
`zana-kenya-black` is the one to use: it builds from `main` on every push.

Test accounts (seeded):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@zana.co.ke` | `admin123` |
| Equipment owner | `owner@zana.co.ke` | `owner123` |
| Renter | `renter@zana.co.ke` | `renter123` |

---

## 7. Tests

```
cd api
npm test          # unit - 15 tests
npm run test:e2e  # e2e  - 20 tests
```

| Suite | Type | Tests | Covers |
|---|---|---|---|
| `late-fee.spec.ts` | unit | 6 | late fee at 0 / 7 / 14 days, boundary cases |
| `rental-pricing.spec.ts` | unit | 9 | day counting, rounding up, inverted ranges, cost maths |
| `moderation.e2e-spec.ts` | e2e | 7 | `PENDING`/`REJECTED` hidden from the public catalog, admin visibility, 401/403 |
| `reviews.e2e-spec.ts` | e2e | 9 | review only from your own `RETURNED` rental; duplicate, wrong listing, rating bounds |
| `zana.e2e-spec.ts` | e2e | 4 | authentication, admin-only access, rental lifecycle |

**35 tests.** The e2e suites boot the real `AppModule` against a real database,
so guards, pipes and Prisma are exercised - not mocks.

## 8. Intentional limitations

Recorded honestly rather than hidden:

- **Free tier sleeps** (section 5). Cold start after 15 minutes idle.
- **`availableUnits` is a denormalised column.** Availability for a *specific
  date range* is computed from overlapping rentals (problem 8), but the stored
  counter can drift and is not the source of truth. A single source would be
  better.
- **Corrupted guard order in the rental status endpoint.** Some invalid
  transitions return `409` where `400` would be more accurate, because the
  status check runs before the existence and ownership checks. A code-quality
  issue, documented rather than fixed, to avoid destabilising the status graph
  the day before submission.
- **No refresh token.** JWTs are long-lived and expire; there is no rotation.
- **Free-tier single instance**, so no horizontal scaling and no shared cache.
