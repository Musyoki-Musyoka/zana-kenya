# Contributing to Zana

**The one rule: `main` is always deployable. Nothing is pushed to `main` directly — every change
arrives by pull request with one approval.**

## First run

```bash
git clone https://github.com/Musyoki-Musyoka/zana-kenya.git
cd zana-kenya/api
npm install
npm install-scripts approve prisma @prisma/engines @prisma/client esbuild && npm rebuild
```

> `npm install-scripts approve` is needed because newer npm blocks postinstall scripts.
> Without it Prisma cannot find its query engine and `tsx` cannot find esbuild.

### Database (local Postgres — not Neon)

```bash
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE ROLE \"$(whoami)\" LOGIN SUPERUSER PASSWORD 'zana_dev_pw';"
sudo -u postgres psql -c "CREATE DATABASE zana_local OWNER \"$(whoami)\";"
cp .env.example .env
```

In `.env`, replace `YOUR_USERNAME` with whatever `whoami` prints:

```
DATABASE_URL="postgresql://YOUR_USERNAME:zana_dev_pw@localhost:5432/zana_local?schema=public"
JWT_SECRET="zana-dev-secret-change-me"
```

Then:

```bash
rm -f prisma.config.ts      # it stops .env loading
npx prisma migrate dev
npx tsx prisma/seed.ts
npm run start:dev
```

Each person runs their **own** database. Never share one — we will wipe each other's data.

### Frontend

```bash
cd ../client
npm install
echo "VITE_API_URL=http://localhost:3000" > .env
npm run dev
```

## Branch naming

`type/Z-XX-short-description` — lowercase, hyphens.

| Prefix | Use for |
|---|---|
| `feature/` | new functionality — `feature/Z-16-rentals-create` |
| `fix/` | a bug fix |
| `test/` | tests |
| `docs/` | documentation |
| `chore/` | config, deps — `chore/Z-02-scaffold-api` |

Short-lived. A branch should live hours, not days.

## Commits

Present tense, imperative, capitalised, no full stop.

```
Add rental status transitions with stock movement
Fix overlap check ignoring cancelled slots
Update README setup steps
```

Bad: `update`, `fixes`, `final`, `asdf`.

## Before opening a PR

```bash
cd api && npm run start:dev     # it builds
curl -s localhost:3000/categories | head -c 100
git checkout main && git pull
git checkout feature/Z-XX-your-thing
git merge main                  # resolve conflicts here, not in the PR
```

## Pull requests

Keep them under ~10 files and one purpose. Template:

```markdown
## What
Adds POST /rentals with server-computed total cost.

## Why
Closes Z-16. Patrons can now request equipment.

## How to test
1. cd api && npm run start:dev
2. Log in as renter@zana.co.ke / renter123
3. POST /rentals with { equipmentId, startDate, endDate, units }
4. Expect 201 with totalCost equal to rate x units x days

## Checks
- [ ] Runs locally
- [ ] No .env or secrets in the diff
- [ ] Screenshot attached for UI changes
```

Use **Squash and merge**. Delete the branch afterwards.

## Reviewing

Pull the branch and run it. Comment on specific lines. Comment on the code, never the person.
"You forgot to filter cancelled bookings" → "This query would also match cancelled bookings."

## Never commit

`.env` · `node_modules/` · `dist/`

If a secret is ever pushed, rotate the key first. Deleting the file does not remove it from history.

## Gotchas this team has already hit

| Symptom | Fix |
|---|---|
| `role "you" does not exist` | Run the CREATE ROLE command above |
| `Environment variable not found: DATABASE_URL` | `rm prisma.config.ts` |
| `Cannot find module '@nestjs/jwt'` | `npm install @nestjs/jwt @nestjs/passport passport passport-jwt class-validator class-transformer` |
| `install scripts blocked` | `npm install-scripts approve prisma @prisma/engines @prisma/client esbuild && npm rebuild` |
| bcrypt fails to compile | We use **bcryptjs**, not bcrypt. `import bcrypt from 'bcryptjs';` |
| `invalid URI query parameter: schema` | `?schema=public` is Prisma-only. Test with Prisma, not psql. |
| Downloaded a file from Windows in WSL | `cp /mnt/c/Users/<you>/Downloads/f ~/ && sed -i 's/\r$//' ~/f` |

## Daily rhythm

Two minutes, once a day:

```bash
git checkout main && git pull
```

And one line each in the group chat: **did / doing / blocked.**
