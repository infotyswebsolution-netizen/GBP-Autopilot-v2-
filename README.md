# GBP Autopilot

Multi-tenant SaaS for managing Google Business Profiles. SEO-focused automation for local contractors.

**Stack:** Next.js 16 · Supabase · Vercel · NVIDIA Nemotron 3 Ultra · Google Business Profile API

---

## Setup

### 1. Clone and install

```bash
npm install
cp .env.local.example .env.local
```

### 2. Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in the SQL editor
3. Enable Google OAuth provider: Authentication → Providers → Google
4. Add redirect URLs:
   - `https://<your-project>.supabase.co/auth/v1/callback`
   - `http://localhost:3000/auth/callback` (dev)
   - `https://yourdomain.com/auth/callback` (prod)

### 3. Google Cloud

1. Create a project at [console.cloud.google.com](https://console.cloud.google.com)
2. Enable **Google Business Profile API** and **My Business Reviews API**
3. Create OAuth 2.0 credentials with redirect URIs:
   - `http://localhost:3000/api/gbp/callback` (dev)
   - `https://yourdomain.com/api/gbp/callback` (prod)
4. Copy Client ID and Secret to `.env.local`

### 4. NVIDIA AI

Get an API key at [build.nvidia.com](https://build.nvidia.com) and save it as `NVIDIA_API_KEY`.

### 5. Encryption key

```bash
openssl rand -hex 32
```

Paste the 64-character hex string as `ENCRYPTION_KEY` in `.env.local`.

### 6. Run

```bash
npm run dev
```

---

## Architecture

Two separate Google OAuth flows — never mixed:

- **Flow A (App login):** `supabase.auth.signInWithOAuth` → `/auth/callback` → session
- **Flow B (GBP per-business):** popup → `/api/gbp/auth-url` → Google → `/api/gbp/callback` → encrypted token in DB

All AI generation calls require `autopilot_enabled = true` on the business row (403 `AUTOPILOT_OFF` otherwise).

GBP refresh tokens are encrypted with AES-256-GCM before storage. Never logged, never sent to the client.

---

## Deployment (Vercel)

1. Connect the repo
2. Add all env vars from `.env.local.example`
3. Set `NEXT_PUBLIC_APP_URL` to your production domain
4. Deploy
