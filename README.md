# Carl's D&D — Event Decor Website & Private Owner Portal

A soft, cozy, mobile-first website for **Carl's D&D** (balloon garlands, glowing backdrops, neon signs, themed props, and teddy bear / character cutouts) with a private, no-code **Owner Account** (`/owner`) synced live with the customer website.

## Local Development

1. Install all dependencies:
   ```bash
   npm run install:all
   ```
2. Run locally (Express API on `:3001`, Vite frontend on `:5173`):
   ```bash
   npm run dev
   ```
3. Or build and run locally in production mode (on `:3001`):
   ```bash
   npm run build
   npm start
   ```
4. Run automated API tests:
   ```bash
   npm test
   ```

## Free Hosting ($0/month) on Vercel + Neon Postgres + Vercel Blob

1. Push this single repository to **GitHub**.
2. Go to **Vercel** (free Hobby plan) -> **Add New Project** -> import your GitHub repo -> click **Deploy**.
3. In your Vercel project dashboard, open the **Storage** tab:
   - Click **Create Database -> Neon Postgres** (Free tier) and connect it to the project (sets `POSTGRES_URL` / `DATABASE_URL`).
   - Click **Create Database -> Blob** (Free tier) and connect it to the project (sets `BLOB_READ_WRITE_TOKEN`).
4. Redeploy once from the **Deployments** tab so the storage environment variables take effect.
   - Public customer website: `https://your-project.vercel.app`
   - Private Owner Account (hidden from customers): `https://your-project.vercel.app/owner`
   - Initial Owner PIN: **`2026`** (change it anytime inside **Account & Site**).

## How Storage Works Automatically

- **Locally:** Uses built-in SQLite (`server/data/carls-dnd.db`) and local `server/uploads/`.
- **On Vercel:** Automatically switches to **Neon Postgres** (`POSTGRES_URL` / `DATABASE_URL`) and **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`) when those environment variables are present.
