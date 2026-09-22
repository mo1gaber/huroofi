# Nour Al-Bayan PWA — Local Supabase Development Guide

## Prerequisites

| Tool | Install Command | Purpose |
|------|----------------|---------|
| Supabase CLI | `npm i -g supabase` | Local Supabase server |
| Docker Desktop | [docker.com/products/docker-desktop](https://docker.com/products/docker-desktop) | Required by Supabase CLI |

---

## Option A — Cloud Supabase (Recommended for getting started)

### Step 1 — Create a Free Project
1. Go to **[https://supabase.com/dashboard](https://supabase.com/dashboard)**
2. Click **"New Project"** and fill in your details
3. Wait ~2 minutes for the project to spin up

### Step 2 — Get Your Keys
1. In your project, go to **⚙️ Settings → API**
2. Copy the values:

```
Project URL  →  VITE_SUPABASE_URL
anon/public  →  VITE_SUPABASE_ANON_KEY
service_role →  (needed only for Edge Functions)
```

### Step 3 — Configure Environment
Open `.env.local` and replace the placeholder values:

```env
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Step 4 — Run Database Migrations
1. In Supabase Dashboard → **SQL Editor**
2. Paste the contents of `supabase/migrations/001_initial_schema.sql` → **Run**
3. Then paste `supabase/migrations/002_financial_tables.sql` → **Run**

### Step 5 — Create Your First Admin User
In Supabase Dashboard → **Authentication → Users → "Invite User"**:
- Email: your admin email
- Then in **SQL Editor**, run:
```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your@email.com';
```

### Step 6 — Test the Connection
```bash
node scripts/test-supabase.mjs
```

### Step 7 — Start the App
```bash
npm run dev
```

---

## Option B — Local Supabase (Offline / CI)

### Step 1 — Initialize
```bash
npx supabase init
```

### Step 2 — Start Local Stack (requires Docker running)
```bash
npx supabase start
```
This outputs local credentials like:
```
API URL:      http://127.0.0.1:54321
anon key:     eyJhbGciOiJIUzI1NiIsInR5c...
service_role: eyJhbGciOiJIUzI1NiIsInR5c...
Studio URL:   http://127.0.0.1:54323
```

### Step 3 — Use Local Keys in .env.local
```env
# ← Comment out cloud values, uncomment local:
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRFA0NiK7w9IC0kcBlaA2DC8uK0ajOo8UtkvYerQ5Sk
```
> The anon key above is the **standard local dev default** — same for every Supabase local project.

### Step 4 — Apply Migrations Locally
```bash
npx supabase db reset
```
This auto-runs all files in `supabase/migrations/` in order.

### Step 5 — Open Local Studio
```
http://127.0.0.1:54323
```
Full Supabase UI — tables, auth, SQL editor — running locally.

### Step 6 — Deploy Edge Functions Locally
```bash
npx supabase functions serve create-user --env-file .env.local
```

### Stop Local Stack
```bash
npx supabase stop
```

---

## Deploy Edge Function to Production

```bash
# 1. Login
npx supabase login

# 2. Link to your cloud project
npx supabase link --project-ref YOUR_PROJECT_REF

# 3. Set the service role secret (the Edge Function needs this)
npx supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# 4. Deploy
npx supabase functions deploy create-user
```

---

## Switching Between Local ↔ Cloud

It's as simple as editing TWO lines in `.env.local`:

```env
# ── CLOUD ─────────────────────────────────────
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...cloud_anon_key...

# ── LOCAL (comment out cloud, uncomment these) ─
# VITE_SUPABASE_URL=http://127.0.0.1:54321
# VITE_SUPABASE_ANON_KEY=eyJ...local_anon_key...
```
Then restart: `npm run dev`

---

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| `TypeError: Failed to fetch` | Wrong URL / not connected | Check `VITE_SUPABASE_URL` in `.env.local` |
| `Failed to send a request to the Edge Function` | Edge Function not deployed | Run `npx supabase functions deploy create-user` |
| `relation "public.profiles" does not exist` | Migrations not run | Run SQL files in Supabase Dashboard → SQL Editor |
| `Invalid API key` | Wrong anon key | Get fresh key from Dashboard → Settings → API |
| `permission denied` | RLS blocking request | Normal for anon users — sign in first |
| `JWT expired` | Session timed out | Auth auto-refreshes — reload the page |
