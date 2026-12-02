# Deployment

How Zana is hosted, the settings used, and every problem we hit on the way.

> **Fill this in as you go, M5.** The rubric explicitly asks for the issues you resolved, not
> just the steps. A deployment doc that only says "we clicked deploy" scores nothing.

## Architecture

| Piece | Where | Notes |
|---|---|---|
| API | Render (free web service) | Node, builds to `dist/`, runs `node dist/main.js` |
| Frontend | Vercel | Static build from `client/` |
| Database | Neon (free Postgres) | Production only; development uses local Postgres |
| Images | `client/public/equipment/` | Committed files, no third party at runtime |

## Backend — Render

**Build Command**
```
npm install && npx prisma generate && npm run build
```

**Start Command**
```
npx prisma migrate deploy && node dist/main.js
```

**Environment variables**
```
DATABASE_URL   = Neon connection string, ends with ?sslmode=require
JWT_SECRET     = a long random string, different from development
FRONTEND_URL   = the Vercel URL, e.g. https://zana-kenya.vercel.app
```

> `migrate deploy` and not `migrate dev`: `migrate dev` is interactive and can reset the
> database. Against production data that is catastrophic. `migrate deploy` only applies
> migrations that already exist, in order, non-interactively.

## Frontend — Vercel

**Build Command**
```
npm run build
```

**Output Directory**
```
dist
```

**Environment variable**
```
VITE_API_URL = https://<your-api>.onrender.com
```

**SPA rewrite** — `client/vercel.json`:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```
Without this, refreshing `/equipment/3` returns a 404 because Vercel looks for a file at that path.

## Seeding production

```bash
cd api
DATABASE_URL="<neon-url>" npx tsx prisma/seed.ts
```

Without this the live catalog is empty and the demo has nothing to show.

## Problems we hit and how we solved them

### 1. Corporate wifi blocked the cloud database
Outbound connections to the Neon endpoint on port 5432 timed out on campus wifi, even though
`curl` from the same machine reached other hosts fine. **Fix:** development moved to a local
PostgreSQL instance; Neon was kept for production only, where Render connects from a data centre
rather than from our laptops.

### 2. npm blocked the Prisma install scripts
Newer npm versions block `postinstall` scripts by default. Without `@prisma/engines`' postinstall,
Prisma has no query engine and every command fails. **Fix:**
```bash
npm install-scripts approve prisma @prisma/engines @prisma/client esbuild && npm rebuild
```

### 3. `prisma init` created a config file that broke `.env`
Prisma 6.19 generates `prisma.config.ts`, which suppresses automatic `.env` loading, producing
`Environment variable not found: DATABASE_URL`. **Fix:** `rm prisma.config.ts` and use the classic
`.env` flow.

### 4. bcrypt would not compile
`bcrypt` needs native compilation (`node-gyp`, python, make) which a fresh WSL install does not
have. **Fix:** switched to `bcryptjs`, which is the same library in pure JavaScript with an
identical API.

### 5. The starter schema silently replaced ours
`prisma init` writes a 15-line template using a different generator. It migrated "successfully"
but created no tables. **Fix:** replace the whole file with ours, and verify with
`grep -c '^model ' prisma/schema.prisma` — it must print 7.

### 6. Build artefacts committed by accident
A `git add .` from the repository root committed `api/tsconfig.build.tsbuildinfo`, a TypeScript
incremental-build cache. It then blocked a teammate's `git pull` with
`error: The following untracked working tree files would be overwritten by merge`.
**Fix:** `git rm --cached api/tsconfig.build.tsbuildinfo`, add `*.tsbuildinfo` to `.gitignore`,
and add files by path from then on instead of `git add .`.

### 7. Merging was blocked by our own branch protection
The `main` ruleset required one approving review, but at that point the repository had only one
contributor — so no pull request could ever be approved and nothing could be merged. This is a
chicken-and-egg problem in a brand new repository.
**Fix:** added **Repository admin** to the ruleset's bypass list (Settings → Rulesets → protect
main -> Bypass list). The review requirement still applies to everyone else, which is the point of
having it.
