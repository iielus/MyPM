# MyPM (Clean) — React + Express + Prisma (SQLite)

This is a fresh, fixed version of the MyPM app with common pitfalls addressed.

## What’s fixed
- Added `@types/cors` and `@types/morgan` for TypeScript.
- Removed `Status` enum import from Prisma and used a string union instead.
- Prisma client auto-generates on install (`postinstall` script).
- `dueDate` validated as string and parsed on server to avoid Zod datetime issues.

## Prereqs
- Node.js 18+
- npm
- (Optional) `sqlite3` CLI

## Setup & Run

### 1) Backend (API)
```bash
cd server
npm i                      # runs prisma generate automatically
npx prisma migrate dev -n init
npm run dev                # http://localhost:4000
```

Optional seed:
```bash
npm run seed
```

### 2) Frontend (React)
```bash
cd ../client
npm i
npm run dev                # http://localhost:5173
```

### Tips
- If you see a Prisma error about generating the client: run `npx prisma generate` inside `server`, then re-run `npm run dev`.
- If CORS blocks, ensure frontend runs on 5173 and backend allows that origin in `server/src/server.ts`.
