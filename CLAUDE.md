# GBP Autopilot — CLAUDE.md
# This file is read by Claude Code on every session. Follow everything here exactly.

---

## PROJECT IDENTITY

**App:** GBP Autopilot — multi-tenant SaaS for managing Google Business Profiles
**Owner:** Nik (solo developer, Brantford Ontario Canada)
**Stack:** Next.js 16 App Router · Supabase · Vercel · NVIDIA Nemotron 3 Ultra · Google Business Profile API
**Repo:** gbp-autopilot
**Live URL:** Set in NEXT_PUBLIC_APP_URL env var

---

## STACK — NON-NEGOTIABLE

```
Framework:     Next.js 16 App Router (src/ directory, @/* imports)
Database:      Supabase Postgres
Auth:          Supabase Auth (Google OAuth provider)
AI:            NVIDIA Nemotron 3 Ultra via NVIDIA's OpenAI-compatible endpoint
GBP API:       Google Business Profile API v4 via googleapis
Deployment:    Vercel
Styling:       Tailwind CSS + shadcn/ui
Animations:    framer-motion
Toasts:        react-hot-toast
Icons:         lucide-react
TypeScript:    strict — NO `any` types anywhere
```

**NEVER suggest or use:**
- Firebase / Firestore — not in this project
- Prisma — using Supabase client directly
- NextAuth — using Supabase Auth
- ChatGPT/OpenAI API endpoints — use NVIDIA's OpenAI-compatible endpoint only
- Express / separate server — Next.js API routes only
- Redux / Zustand — server components + React state only

---

## CRITICAL ARCHITECTURE RULES

### 1. TWO SEPARATE GOOGLE OAUTH FLOWS — NEVER MIX THEM

**Flow A — App Login (Supabase Auth):**
```typescript
supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/auth/callback' } })
```
- Logs the user into the app
- Handled by Supabase automatically
- Redirect: `/auth/callback` → exchange code → `/dashboard`

**Flow B — GBP Per-Business Connection:**
```typescript
// Opens popup → /api/gbp/auth-url?businessId=X → Google OAuth
// Callback: /api/gbp/callback → encrypt refresh token → store in businesses.gbp_refresh_token_enc
// Popup closes → postMessage({ type: 'GBP_AUTH_SUCCESS' }) to parent
```
- Connects a specific business's Google Business Profile
- Stores encrypted refresh token in Supabase
- One per business, not per user

**These are COMPLETELY DIFFERENT. Flow A never touches GBP tokens. Flow B never touches Supabase Auth.**

### 2. AUTOPILOT GATE — EVERY AI CALL

```typescript
// In EVERY API route that calls AI:
const { data: business } = await supabase
  .from('businesses')
  .select('autopilot_enabled')
  .eq('id', businessId)
  .single()

if (!business?.autopilot_enabled) {
  return Response.json({ error: 'AUTOPILOT_OFF' }, { status: 403 })
}
// ONLY THEN call AI
```

### 3. SUPABASE CLIENT RULES

```typescript
// Client components (browser) — uses anon key, RLS enforced:
import { createClient } from '@/lib/supabase/client'

// Server components + API routes — uses anon key + user session:
import { createServerSupabaseClient } from '@/lib/supabase/server'

// API routes that need to bypass RLS (RARE, admin only):
import { createServiceRoleClient } from '@/lib/supabase/server'
```

**NEVER import server client in a client component.**
**NEVER import service role client outside of /app/api/ routes.**

### 4. TOKEN ENCRYPTION — ALWAYS

```typescript
// Storing GBP refresh token:
import { encrypt } from '@/lib/crypto'
const encrypted = encrypt(tokens.refresh_token)
await supabase.from('businesses').update({ gbp_refresh_token_enc: encrypted })

// Reading GBP refresh token:
import { decrypt } from '@/lib/crypto'
const refreshToken = decrypt(business.gbp_refresh_token_enc)
```

**NEVER store plaintext tokens. NEVER log tokens.**

### 5. RLS — EVERY QUERY SCOPED TO USER

Every table has RLS. All policies use `auth.uid()`. You do NOT need to manually filter by user_id in client components — RLS handles it. But in API routes using service role client, you MUST manually filter:

```typescript
// Service role bypasses RLS — always add owner check:
.eq('owner_id', user.id)
```

---

## URL STRUCTURE

```
/                                    → redirects to /dashboard or /login
/login                               → Google login page
/auth/callback                       → Supabase auth exchange (route handler)
/dashboard                           → ProfilePicker (shows all user's businesses)
/dashboard/setup                     → BusinessSetup wizard (first time)
/dashboard/[businessId]/overview     → stats + activity
/dashboard/[businessId]/reviews      → review list + AI reply
/dashboard/[businessId]/posts        → post creator + AI generation
/dashboard/[businessId]/keywords     → keyword CRUD table
/dashboard/[businessId]/settings     → autopilot + GBP connect + profile info
```

**Business context always lives in the URL.** Never store current business in global state.

---

## DATABASE SCHEMA

```
profiles          id, display_name, avatar_url, email, created_at
businesses        id, owner_id, name, website_url, primary_city, province, country,
                  autopilot_enabled, risk_mode, gbp_connected, gbp_account_id,
                  gbp_location_id, gbp_location_name, gbp_refresh_token_enc,
                  created_at, updated_at
reviews           id, business_id, google_review_id, reviewer_name, reviewer_photo_url,
                  rating, comment, reply_status, reply_body, replied_at,
                  reviewed_at, created_at
content_items     id, business_id, type, status, title, body, cta_type, target_url,
                  review_id, scheduled_for, published_at, external_id,
                  created_at, updated_at
seo_keywords      id, business_id, keyword, service, city, current_rank,
                  previous_rank, priority, status, last_checked_at, created_at
activity_log      id, business_id, action, details (jsonb), created_at
```

---

## API ROUTES

```
POST /api/ai/generate-reply          body: { businessId, rating, reviewText, reviewerName }
POST /api/ai/generate-post           body: { businessId, service, topics, city }
GET  /api/gbp/auth-url               query: ?businessId=X
GET  /api/gbp/callback               query: ?code=X&state=businessId
POST /api/gbp/publish-reply          body: { businessId, reviewId, replyText }
POST /api/gbp/publish-post           body: { businessId, contentItemId }
POST /api/gbp/sync-reviews           body: { businessId }
```

---

## COMPONENT RULES

### Server vs Client

```
Server components (no 'use client'):
  - All page.tsx files
  - Data fetching with await supabase
  - Pass data as props to client components

Client components ('use client'):
  - All interactive UI (forms, modals, toggles)
  - useRouter, usePathname, useState, useEffect
  - Must receive data as props, not fetch independently
    (unless using SWR/React Query for real-time updates)
```

### Loading States

**Every component that fetches data MUST have:**
```tsx
// Skeleton while loading:
if (loading) return <div className="animate-pulse ..."><Skeleton /></div>

// Empty state when no data:
if (data.length === 0) return <EmptyState icon={X} message="No X yet" action="Add X" />

// Error state:
if (error) return <ErrorState message={error} />
```

### Mutations

**Every mutation MUST:**
```typescript
setLoading(true)
try {
  await supabase.from(...).insert/update/delete(...)
  toast.success('Done!')
} catch (err) {
  toast.error('Failed: ' + (err as Error).message)
} finally {
  setLoading(false)
}
```

---

## ENVIRONMENT VARIABLES

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server/API routes only

# NVIDIA AI (server/API routes only)
NVIDIA_API_KEY=
NVIDIA_REASONING_BUDGET=2048        # optional

# Google OAuth for GBP per-business connection
# (Different from Supabase Auth Google login)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# App
NEXT_PUBLIC_APP_URL=

# Encryption for GBP refresh tokens (openssl rand -hex 32)
ENCRYPTION_KEY=
```

**Client-safe (NEXT_PUBLIC_*):** SUPABASE_URL, SUPABASE_ANON_KEY, APP_URL
**Server-only (NEVER in client code):** SERVICE_ROLE_KEY, NVIDIA_API_KEY, GOOGLE_CLIENT_SECRET, ENCRYPTION_KEY

---

## CODE STYLE

```typescript
// Imports order:
// 1. React/Next
// 2. Third party (supabase, framer-motion, lucide)
// 3. Internal (@/lib, @/types, @/components)

// Named exports for components:
export default function ComponentName() {}

// Types always from @/types/index.ts — never inline interface in component files

// Tailwind: use cn() from @/lib/utils for conditional classes:
import { cn } from '@/lib/utils'
className={cn('base-class', condition && 'conditional-class')}

// No inline styles. No style={} props. Tailwind only.

// shadcn components from @/components/ui/
// Custom components from @/components/dashboard/ or @/components/auth/
```

---

## DESIGN SYSTEM

```
Background:    white (#ffffff)
Surface:       gray-50 (#f9fafb)
Border:        gray-200 (#e5e7eb)
Text primary:  black (#000000)
Text muted:    gray-500 (#6b7280)
Text subtle:   gray-400 (#9ca3af)
Accent:        black (buttons, active states)
Success:       green-500
Warning:       yellow-500
Error:         red-500

Border radius: rounded-xl (inputs), rounded-2xl (cards), rounded-3xl (large panels)
Font weight:   font-bold for headings, font-medium for labels, normal for body
Spacing:       p-6 (card padding), p-8 (large panel padding), gap-4/gap-6 (grids)
Shadows:       shadow-xl for modals/dropdowns only
Animations:    framer-motion for page transitions and modal enter/exit
```

---

## AI PROMPTS

### Review Reply
```
System: You are writing on behalf of {businessName}, a local business in {city}, {province}, Canada.
Write a professional Google review reply for a {rating}-star review from {reviewerName}.
Review: "{reviewText}"
Rules: Friendly, warm, never defensive. 1-3 stars: apologize once, invite private contact.
4-5 stars: thank genuinely, reference specifics. Max 450 chars. No hashtags. No emojis.
Never say "We value your feedback." Sound like a real local owner.
```

### GBP Post
```
System: Expert local SEO copywriter for {businessName} in {city}, {province}, Canada.
Write a Google Business Profile post about {service}. Topics: {topics}.
Rules: Professional local tone. Max 1500 chars. One clear CTA at end.
No hashtags. Customer benefit focus. Sound like a trusted local expert.
```

---

## WHAT NEVER TO DO

```
❌ Use Firebase, Firestore, or any Google Firebase product
❌ Use `any` TypeScript type
❌ Leave TODO comments — implement or remove
❌ Use Math.random() for any data shown to users
❌ Hardcode stats, fake reviews, or placeholder activity
❌ Mix the two Google OAuth flows
❌ Call AI without checking autopilot_enabled first
❌ Store plaintext GBP refresh tokens
❌ Import server secrets in client components
❌ Use useEffect for data that belongs in a server component
❌ Create components without loading + empty + error states
❌ Use inline styles or style={} props
❌ Skip toast notifications on mutations
```

---

## WHEN STUCK OR UNCERTAIN

1. Check `src/types/index.ts` for correct types
2. Check `supabase/schema.sql` for correct column names
3. Check this file for which Supabase client to use
4. When adding a new feature: server component fetches → passes props → client component renders
5. When touching GBP OAuth: re-read the two-flow invariant above
6. When in doubt about a Supabase query: add `.eq('owner_id', user.id)` as safety net
