# Implementation Plan: Curated Multi-Vertical Directory & Job Board (India + Global)

## 1. Product Vision & Architecture Overview

A high-contrast, fast, SEO-first curated directory and job board tailored for the Indian and Global technology ecosystem. Built on **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Cloud Firestore**, and **Firebase Authentication**, with dual-currency monetization via **Razorpay (INR)** and **Stripe (USD)**.

### Core Verticals
1. **AI & SaaS Tools** — Developer tools, AI products, and SaaS platforms built in India or serving global/remote teams.
2. **Tech & Relocation Jobs** — High-signal engineering, product, and AI roles across India, Global hubs, and Remote-first teams (highlighting salary bands and visa/relocation sponsorship).
3. **Vetted B2B Agencies** — Verified engineering studios, AI consultancies, design agencies, and DevOps partners with transparent hourly/project pricing.

### Technical Stack
- **Framework**: Next.js 15+ (App Router, React Server Components, Route Handlers, Metadata API)
- **Language**: TypeScript (strict mode) + Zod for runtime schema validation
- **Styling**: Tailwind CSS v4 (or v3.4+) with a crisp light-first design system inspired by **Product Hunt** (clear cards, category pills, prominent CTAs) and **Levels.fyi** (dense tabular badges, verified markers, structured compensation/rate strips)
- **Database & Auth**: Firebase (Cloud Firestore + Firebase Authentication + Firebase Admin SDK for server-side verification and webhook writes)
- **Payments**:
  - **Razorpay** (`razorpay` Node SDK + Checkout JS) for INR transactions
  - **Stripe** (`stripe` Node SDK + Stripe Checkout) for USD transactions
- **Hosting / Deployment**: Vercel or Firebase App Hosting (SSR + Route Handlers support required for dynamic metadata and webhook signature verification)

---

## 2. Project & Directory Structure

```text
a:\Platform\
├── src/
│   ├── app/
│   │   ├── layout.tsx                      # Root layout, fonts, sticky header + sticky newsletter bar
│   │   ├── page.tsx                        # Main directory shell (reads URL params, initial SSR data)
│   │   ├── tools/
│   │   │   └── [tag]/page.tsx              # Programmatic SEO landing page for Tools by tag
│   │   ├── jobs/
│   │   │   └── [tag]/page.tsx              # Programmatic SEO landing page for Jobs by tag
│   │   ├── agencies/
│   │   │   └── [tag]/page.tsx              # Programmatic SEO landing page for Agencies by tag
│   │   ├── listing/
│   │   │   └── [slug]/
│   │   │       └── page.tsx                # SEO detail page + generateMetadata + JSON-LD
│   │   ├── submit/
│   │   │   └── page.tsx                    # Public "Submit a Listing" + Featured Upgrade checkout
│   │   ├── admin/
│   │   │   └── page.tsx                    # Protected Admin Approval Dashboard
│   │   ├── login/
│   │   │   └── page.tsx                    # Firebase Auth (Google + Email/Password)
│   │   ├── sitemap.ts                      # Dynamic XML sitemap of approved listings
│   │   ├── robots.ts                       # Crawler directives (disallows /admin, /api)
│   │   └── api/
│   │       ├── auth/
│   │       │   └── session/route.ts        # Verifies Firebase ID token, sets HttpOnly session cookie
│   │       ├── listings/
│   │       │   ├── route.ts                # Server-validated listing submission, honeypot & rate limit
│   │       │   └── [id]/
│   │       │       └── click/route.ts      # Increments outbound clicks_count for sponsor ROI stats
│   │       ├── newsletter/
│   │       │   └── route.ts                # Newsletter signup endpoint (honeypot + rate limit)
│   │       ├── checkout/
│   │       │   ├── razorpay/route.ts       # Creates Razorpay order (INR) + pending order doc
│   │       │   └── stripe/route.ts         # Creates Stripe Checkout session (USD) + pending order doc
│   │       ├── webhooks/
│   │       │   ├── razorpay/route.ts       # Verifies HMAC signature, promotes featured status
│   │       │   └── stripe/route.ts         # Verifies stripe-signature, promotes featured status
│   │       └── admin/
│   │           └── listings/
│   │               └── [id]/route.ts       # Approve/reject, toggle verified/featured (Admin only)
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx                  # Brand, 3 vertical tabs, Submit CTA, Auth menu
│   │   │   └── StickyNewsletterBar.tsx     # Sticky weekly digest signup bar
│   │   ├── directory/
│   │   │   ├── DirectoryClient.tsx         # Coordinates search, sidebar facets, URL sync, grid
│   │   │   ├── FilterSidebar.tsx           # Region, Tags, Verified, vertical-specific facets
│   │   │   ├── SearchInput.tsx             # Debounced instant keyword filter
│   │   │   ├── ListingCard.tsx             # Unified card with vertical-specific badge strip
│   │   │   └── EmptyState.tsx              # Clear filters / submit CTA fallback
│   │   ├── detail/
│   │   │   ├── ListingHero.tsx             # Logo, title, verified/featured badges, primary CTA
│   │   │   ├── MetadataStrip.tsx           # Levels.fyi-style structured spec grid
│   │   │   └── JsonLd.tsx                  # Safe JSON-LD script injector
│   │   ├── submit/
│   │   │   ├── SubmitListingForm.tsx       # Dynamic form switching metadata fields by vertical
│   │   │   └── FeaturedUpgradeCard.tsx     # INR (Razorpay) / USD (Stripe) currency & checkout UI
│   │   └── admin/
│   │       └── AdminDashboard.tsx          # Pending queue, live listings table, quick toggles
│   ├── lib/
│   │   ├── firebase/
│   │   │   ├── client.ts                   # Client SDK initialization (Auth + Firestore)
│   │   │   ├── admin.ts                    # Firebase Admin SDK singleton (Firestore + Auth)
│   │   │   └── auth-server.ts              # Session cookie verification & admin claim guard
│   │   ├── payments/
│   │   │   ├── pricing.ts                  # Featured tier pricing config (INR & USD)
│   │   │   ├── razorpay.ts                 # Razorpay client & signature verification helper
│   │   │   └── stripe.ts                   # Stripe client & webhook helper
│   │   ├── seo/
│   │   │   └── jsonld.ts                   # Builders for JobPosting, SoftwareApplication, ProfessionalService
│   │   ├── validation/
│   │   │   └── listing-schema.ts           # Shared Zod schemas for forms & API routes
│   │   └── utils/
│   │       ├── slugify.ts                  # Clean slug generation + suffix collision helper
│   │       ├── formatters.ts               # INR (Lakhs/Crores) & USD currency formatters
│   │       └── rate-limit.ts               # Sliding-window IP rate limiter (Upstash/in-memory)
│   └── types/
│       └── listing.ts                      # Core TypeScript types & discriminated unions
├── scripts/
│   ├── set-admin-claim.ts                  # CLI script to grant { admin: true } to an account
│   └── seed-listings.ts                    # Realistic India + Global seed data for all 3 verticals
├── firestore.rules                         # Security rules (authored via firestore-rules-author)
├── firestore.indexes.json                  # Composite indexes for directory & admin queries
└── .env.example                            # Required public & server environment variables
```

---

## 3. Unified Firestore Data Model & Indexes

### 3.1 `listings` Collection (`listings/{listingId}`)

A single unified collection keeps querying, SEO routing (`/listing/[slug]`), featured upgrades, and admin moderation consistent while using a **discriminated `metadata` object** for vertical-specific attributes.

#### Shared Document Fields
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Firestore document ID |
| `vertical` | `'tool' \| 'job' \| 'agency'` | Drives tab placement, card layout, form fields, and JSON-LD type |
| `title` | `string` | Tool name, job title, or agency name |
| `slug` | `string` | URL-safe unique slug (indexed for `/listing/[slug]` lookups) |
| `tagline` | `string` | Concise 1-line summary (max 120 chars) |
| `description` | `string` | Detailed Markdown/plain text description for detail page |
| `website_url` | `string` | Product URL, agency site, or company careers URL |
| `logo_url` | `string \| null` | Public logo URL (or fallback monogram generated in UI) |
| `region` | `'India' \| 'Global' \| 'Remote'` | Primary geographic target |
| `tags` | `string[]` | Normalized lowercase tags (max 6, e.g., `["ai", "nextjs", "fintech"]`) |
| `is_verified` | `boolean` | Editorial verification badge (Admin-only write) |
| `is_featured` | `boolean` | Paid or editorial spotlight pin (Admin/Webhook-only write) |
| `featured_until` | `Timestamp \| null` | Automatic 30-day expiry timestamp for paid Featured Upgrades (`now + 30d`); UI & sorting treat a listing as effectively featured only while `is_featured === true && (!featured_until || featured_until > now)` |
| `clicks_count` | `number` | Atomic outbound click counter incremented on "Apply / Visit" actions for sponsor ROI reporting (default `0`) |
| `status` | `'pending' \| 'approved' \| 'rejected'` | Moderation state; public queries filter `status == 'approved'` |
| `payment_status` | `'none' \| 'pending' \| 'paid'` | Tracks whether a Featured Upgrade payment succeeded |
| `submitted_by_uid` | `string \| null` | Firebase Auth UID of submitter (if signed in) |
| `contact_email` | `string` | Submitter contact email (**stripped before sending public payloads**) |
| `created_at` | `Timestamp` | Server timestamp at creation |
| `updated_at` | `Timestamp` | Server timestamp on edit |
| `published_at` | `Timestamp \| null` | Timestamp set when Admin sets `status = 'approved'` |

#### Category-Specific `metadata` Discriminated Union

1. **AI & SaaS Tools (`vertical === 'tool'`)**
   ```ts
   export interface ToolMetadata {
     pricing_tier: 'free' | 'freemium' | 'paid' | 'open_source';
     starting_price_usd?: number | null;
     starting_price_inr?: number | null;
     billing_cycle?: 'monthly' | 'yearly' | 'one_time' | 'usage';
     platforms: ('web' | 'api' | 'ios' | 'android' | 'cli' | 'desktop')[];
     ai_native: boolean;
     made_in_india?: boolean;
   }
   ```

2. **Tech & Relocation Jobs (`vertical === 'job'`)**
   ```ts
   export interface JobMetadata {
     company_name: string;
     employment_type: 'full_time' | 'contract' | 'part_time' | 'internship';
     experience_level: 'junior' | 'mid' | 'senior' | 'staff_principal';
     location_city?: string | null; // e.g., "Bengaluru", "London", "Berlin"
     salary_min?: number | null;
     salary_max?: number | null;
     salary_currency: 'INR' | 'USD' | 'EUR' | 'GBP';
     salary_period: 'year' | 'month';
     visa_sponsorship: boolean;
     relocation_support: boolean;
     apply_url: string;
     expires_at?: string | null; // ISO date string for JobPosting validThrough
   }
   ```

3. **Vetted B2B Agencies (`vertical === 'agency'`)**
   ```ts
   export interface AgencyMetadata {
     hourly_rate_min: number;
     hourly_rate_max: number;
     rate_currency: 'USD' | 'INR';
     min_project_size: 'under_5k' | '5k_25k' | '25k_100k' | '100k_plus';
     team_size: '1_10' | '11_50' | '51_200' | '200_plus';
     headquarters: string; // e.g., "Bengaluru, India" or "San Francisco, USA"
     core_services: string[]; // e.g., ["Next.js", "LLM Agents", "UI/UX"]
     case_study_url?: string | null;
   }
   ```

### 3.2 Supporting Collections
- **`orders/{orderId}`**:
  - `listing_id`, `listing_slug`, `provider` (`'razorpay' | 'stripe'`), `currency` (`'INR' | 'USD'`), `amount_minor_units` (paise/cents), `status` (`'created' | 'paid' | 'failed'`), `provider_order_id`, `provider_payment_id`, `webhook_event_id` (for idempotency), `created_at`, `paid_at`.
- **`newsletter_subscribers/{subscriberId}`**:
  - `email` (use normalized lowercase email as document ID to guarantee deduplication cleanly), `preferred_verticals` (`string[]`), `region_interest` (`string`), `status` (`'active' | 'unsubscribed'`), `subscribed_at`, `source` (`'sticky_bar'`).

### 3.3 Required Firestore Composite Indexes (`firestore.indexes.json`)
- `listings`: `(status ASC, vertical ASC, is_featured DESC, published_at DESC)` — primary tab feed query
- `listings`: `(status ASC, is_featured DESC, published_at DESC)` — all-verticals / sitemap query
- `listings`: `(status ASC, slug ASC)` — detail page SSR lookup
- `listings`: `(status ASC, created_at DESC)` — Admin moderation queue
- `orders`: `(provider_order_id ASC)` — fast lookup during Razorpay/Stripe webhook processing

### 3.4 Firestore Provisioning & Security Rules Strategy
- **Database Provisioning**: Check existing Firestore instances (`firestore:databases:list`) before initializing; follow Standard or Enterprise SDK guidelines accordingly.
- **Security Rules (`firestore.rules`)**: Delegate authoring to the **`firestore-rules-author`** subagent (or `firestore-rules-creation` skill). Core rules principles:
  - `listings`: Public `read` ONLY when `resource.data.status == 'approved'` (or `request.auth.token.admin == true`). Also **never expose `contact_email` to public client reads**—either store private submission contact details in a subcollection `listings/{id}/private/contact` readable only by Admin, or serve public directory/detail data through Next.js Server Components/Route Handlers that strip sensitive fields. (Separating `contact_email` into `listings/{id}/private/meta` is the cleanest security boundary if client SDK reads are used directly.)
  - Client `create` on `listings` (if enabled directly) must enforce `status == 'pending'`, `is_verified == false`, `is_featured == false`, and `payment_status == 'none'`—or route all submissions through `POST /api/listings` using Admin SDK for strict Zod validation + rate limiting + slug collision resolution.
  - `orders`: Deny all public client reads/writes; readable only by Admin or matching `submitted_by_uid`; writable only via Firebase Admin SDK (checkout & webhook routes).
  - `newsletter_subscribers`: Allow `create` (or handle via `POST /api/newsletter`), deny `read`/`list`/`update`/`delete` to public users so subscriber emails cannot be scraped.

---

## 4. Instant Multi-Facet Filtering & Real-Time Search

Firestore natively restricts queries to a single `array-contains` / `array-contains-any` clause and lacks full-text substring search. To deliver **instant (<50ms) multi-facet sidebar filtering + keyword search** without introducing third-party search infra on day one:

1. **Server-Side Initial Load + Revalidation**:
   - The directory page (`src/app/page.tsx`) fetches approved listings for the active tab (ordered by `is_featured DESC, published_at DESC`) via Firebase Admin SDK with short-lived caching (`revalidate = 60` or on-demand `revalidatePath('/')` when Admin approves a listing).
   - Strip private fields before passing serialized DTOs to `DirectoryClient`.
2. **Client-Side Instant Facet Engine**:
   - `DirectoryClient` holds the active tab's dataset in memory and applies zero-latency filtering for:
     - **Vertical Tab**: `AI & SaaS Tools` | `Tech & Relocation Jobs` | `Vetted B2B Agencies`
     - **Region**: `All` | `India` | `Global` | `Remote`
     - **Tags**: Multi-select tag chips (computed dynamically with live result counts from the active vertical)
     - **Verified Status**: `Verified Only` toggle
     - **Vertical-Specific Quick Facets**:
       - *Tools*: `Pricing Tier` (`Free`, `Freemium`, `Paid`, `Open Source`), `AI-Native`
       - *Jobs*: `Visa Sponsorship`, `Relocation Support`, `Employment Type`
       - *Agencies*: `Min Project Size`, `Rate Currency`
     - **Real-Time Keyword Search**: Instant case-insensitive matching across `title`, `tagline`, `tags`, `company_name` / `headquarters`, and `core_services` (debounced 100ms for input smoothness).
3. **URL State Synchronization**:
   - Sync active tab and filters to URL query params (`/?tab=jobs&region=Remote&visa=true&tags=ai,typescript&q=staff`) via `router.replace(..., { scroll: false })` so filtered views are shareable and survive refreshes.
4. **Scale Path**:
   - When a single vertical exceeds ~1,500–2,000 approved documents, swap the client filter engine cleanly behind a `searchListings()` abstraction to Algolia or Typesense synced via Firestore triggers without changing UI components.

---

## 5. SEO-Optimized Detail Pages (`/listing/[slug]`) & JSON-LD

Every listing gets a server-rendered, statically-cacheable/ISR detail page at `src/app/listing/[slug]/page.tsx`.

### 5.1 Dynamic Metadata (`generateMetadata`)
- Fetch approved listing by `slug`. Return `notFound()` if missing or `status !== 'approved'` (unless viewed in Admin preview).
- Populate:
  - `title`: e.g. `"{title} — {Company/Vertical} | Platform"`
  - `description`: `tagline` (truncated cleanly to 155 chars)
  - `alternates.canonical`: `https://<domain>/listing/{slug}`
  - `openGraph` & `twitter`: title, description, dynamic/brand OG image, `type: 'website'` or `'article'`.

### 5.2 JSON-LD Structured Data (`src/lib/seo/jsonld.ts`)
Render `<script type="application/ld+json">` inside the Server Component based on `listing.vertical`:
- **For Jobs (`JobPosting`)**:
  - `@type: "JobPosting"`
  - `title`, `description`, `datePosted` (`published_at`), `validThrough` (`expires_at`), `employmentType`
  - `hiringOrganization`: `{ "@type": "Organization", "name": metadata.company_name, "sameAs": website_url, "logo": logo_url }`
  - `jobLocationType`: `"TELECOMMUTE"` when `region === 'Remote'`, plus `applicantLocationRequirements` (`India` / `Global`)
  - `jobLocation`: `Place` with `addressLocality` / `addressCountry` when city/India is specified
  - `baseSalary`: `MonetaryAmount` with `currency` (`INR`/`USD`/`EUR`) and `QuantitativeValue` (`minValue`, `maxValue`, `unitText: "YEAR" | "MONTH"`)
- **For AI & SaaS Tools (`SoftwareApplication`)**:
  - `@type: "SoftwareApplication"`
  - `name`, `description`, `url`, `applicationCategory: "BusinessApplication"` (or `"DeveloperApplication"`), `operatingSystem: platforms.join(", ")`
  - `offers`: `{ "@type": "Offer", "price": starting_price_usd ?? 0, "priceCurrency": "USD" }` (or INR equivalent)
- **For Vetted B2B Agencies (`ProfessionalService`)**:
  - `@type: "ProfessionalService"`
  - `name`, `description`, `url`, `areaServed: region`, `priceRange` formatted from hourly rates.

### 5.3 Programmatic Tag SEO Routes & Crawlability
- **Programmatic Landing Pages**: In addition to client-side query-param filtering (`/?tab=tools&tags=ai`), expose dedicated indexable SSR routes:
  - `/tools/[tag]` (e.g., `/tools/ai`, `/tools/nextjs`)
  - `/jobs/[tag]` (e.g., `/jobs/remote`, `/jobs/relocation`, `/jobs/rust`)
  - `/agencies/[tag]` (e.g., `/agencies/mvp`, `/agencies/ai-agents`)
  - Each route renders a shared server-fetched `DirectoryClient` pre-filtered to that vertical + tag, with tailored `generateMetadata` (`title`, `description`, `canonical`) and `CollectionPage` JSON-LD.
- `src/app/sitemap.ts`: Queries all `status == 'approved'` slugs + `updated_at` AND extracts unique `(vertical, tag)` pairs to output valid XML sitemap entries for `/`, `/tools/[tag]`, `/jobs/[tag]`, `/agencies/[tag]`, and every `/listing/[slug]`.
- `src/app/robots.ts`: Allows `/`, `/tools/*`, `/jobs/*`, `/agencies/*`, and `/listing/*`; disallows `/admin`, `/api/*`, `/login`.

---

## 6. Public Submission & Dual-Currency Featured Upgrade Flow

### 6.1 Submission Experience (`/submit`) & Anti-Spam
1. **Vertical Selector**: Radio/tab selector (`AI & SaaS Tool`, `Tech / Relocation Job`, `B2B Agency`) dynamically swaps the metadata section of the form.
2. **Validation**: Shared Zod schema validates URLs, salary ranges (`salary_max >= salary_min`), tags, and generates a clean unique slug (`slugify(title)` + short suffix if collision exists in Firestore).
3. **Honeypot & Rate Limiting**:
   - Both `/submit` and the sticky newsletter signup bar include a visually hidden honeypot input (e.g., `website_confirm` / `company_fax` with `tabIndex={-1}` and `aria-hidden="true"`). Any submission with a non-empty honeypot silently returns `200 OK` without writing to Firestore.
   - `POST /api/listings` and `POST /api/newsletter` enforce IP-based sliding-window rate limiting (`src/lib/utils/rate-limit.ts`, using in-memory LRU for single-instance/dev and Upstash Redis when configured in production).
4. **Outbound Click Tracking (`clicks_count`)**:
   - Every "Apply / Visit Website" CTA on cards and detail pages fires a lightweight non-blocking `POST /api/listings/[id]/click` (via `navigator.sendBeacon` or `fetch(..., { keepalive: true })`) that atomically increments `clicks_count` (`FieldValue.increment(1)`), enabling Sponsor ROI stats in `/admin`.
5. **Submission Tiers**:
   - **Standard Listing (Free)**: Submits via `POST /api/listings`, stores `status: 'pending'`, `is_featured: false`, `payment_status: 'none'`.
   - **Featured Upgrade (Paid Spotlight)**: Highlighted card showing 30-day pinned placement at the top of the vertical, a subtle gold/indigo `Featured` border & badge, and newsletter inclusion. Includes a currency switcher:
     - **India (INR)** — e.g., `₹2,499` via **Razorpay**
     - **Global (USD)** — e.g., `$29` via **Stripe**

### 6.2 Payment & Webhook Architecture (Server-Verified)

> **Security Rule**: Never trust client-side payment success callbacks to set `is_featured: true`. Only cryptographically verified server webhooks may mutate `is_featured` and `payment_status`.

- **Razorpay Flow (INR)**:
  1. `POST /api/listings` saves the listing (`status: 'pending'`, `payment_status: 'pending'`).
  2. `POST /api/checkout/razorpay` creates an order via Razorpay SDK (`amount` in paise, `currency: 'INR'`, `notes: { listingId, orderId }`), writes `orders/{orderId}` with `status: 'created'`, and returns `{ orderId, razorpayOrderId, amount, keyId }`.
  3. Client opens Razorpay Checkout modal; on completion, redirects to `/submit?status=payment_processing&slug=...`.
  4. `POST /api/webhooks/razorpay` reads raw body, verifies `x-razorpay-signature` using HMAC-SHA256 (`RAZORPAY_WEBHOOK_SECRET`), checks idempotency against `orders/{orderId}`, and inside a Firestore transaction marks `orders/{orderId}.status = 'paid'` and updates `listings/{listingId}` (`is_featured: true`, `featured_until: now + 30d`, `payment_status: 'paid'`).

- **Stripe Flow (USD)**:
  1. `POST /api/checkout/stripe` creates a Stripe Checkout Session (`mode: 'payment'`, `currency: 'usd'`, `metadata: { listingId, orderId }`, `success_url`, `cancel_url`), writes `orders/{orderId}`, and returns `{ url }`.
  2. Client redirects to Stripe Checkout.
  3. `POST /api/webhooks/stripe` reads raw body (`await req.text()`), verifies `stripe-signature` via `stripe.webhooks.constructEvent`, checks idempotency (`webhook_event_id`), and inside a Firestore transaction marks the order paid and promotes `is_featured: true` + `featured_until`.

- **Moderation Policy**: Paid listings remain `status: 'pending'` until approved in `/admin` (surfaced at the top of the Admin queue with a `Paid Featured` badge) so spam cannot bypass review.

---

## 7. Admin Approval Dashboard (`/admin`) & Firebase Auth

### 7.1 Authentication & RBAC
- **Providers**: Google Sign-In + Email/Password configured in Firebase Auth (`firebase.json` / Console; ensure `localhost` and production domains are added to Authorized Domains).
- **Admin Role**: Assigned via Firebase Auth Custom Claims (`{ admin: true }`) using `scripts/set-admin-claim.ts` (via Firebase Admin SDK `auth.setCustomUserClaims(uid, { admin: true })`).
- **Session Handling**:
  - On sign-in at `/login`, client posts ID token to `POST /api/auth/session`.
  - Server verifies ID token via Admin SDK and sets an HttpOnly, Secure `__session` cookie (`createSessionCookie`).
  - `/admin` Server Component and `/api/admin/*` Route Handlers verify the session cookie (`verifySessionCookie`) and require `decodedClaims.admin === true`, redirecting/returning `401/403` otherwise.

### 7.2 Dashboard Capabilities (`/admin`)
- **Moderation Tabs**: `Pending Review` (prioritizing `payment_status === 'paid'`), `Approved`, `Rejected`.
- **Listing Actions**:
  - **Approve** (sets `status: 'approved'`, sets `published_at`, triggers `revalidatePath('/')` and `revalidatePath('/listing/' + slug)`).
  - **Reject** (sets `status: 'rejected'`).
  - **Toggle Verified** (`is_verified: !current`) & **Toggle Featured** (`is_featured: !current`, auto-sets or overrides `featured_until` 30-day expiry).
  - **Sponsor ROI Metrics**: Displays `clicks_count` and active `featured_until` countdown per listing so sponsors can be shown exact outbound click performance.
  - **Quick Edit Modal**: Fix typos, normalize tags, or correct salary/pricing formatting before publishing.
- **Newsletter Overview**: Total active subscriber count and CSV export route (`/api/admin/newsletter/export`) for weekly newsletter sends.

---

## 8. UI/UX Design System (Product Hunt × Levels.fyi)

- **Palette & Contrast**:
  - Canvas: `#FAFAFA` / `#FFFFFF` pure crisp cards with `1px solid #E5E7EB` borders (minimal shadow; hover shifts border to `#111827` or `#D1D5DB`).
  - Ink: `#0F172A` primary text, `#475569` secondary text, high-contrast `#111827` primary CTA buttons.
  - Semantic Badges:
    - **Featured**: Warm amber/gold left accent border + `Featured` pill.
    - **Verified**: Crisp emerald/blue checkmark badge (`Verified`).
    - **Relocation / Visa**: Distinct purple/indigo pill (`Visa Sponsored` / `Relocation`) for instant scanning.
- **Typography**: `Inter` or `Plus Jakarta Sans` for UI + `JetBrains Mono` (`tabular-nums`) for salary ranges, tool prices, and agency hourly rates so rows align cleanly like Levels.fyi.
- **Sticky Weekly Newsletter Signup Bar**:
  - Fixed bottom bar (or sticky sub-header banner on desktop, compact bottom sheet on mobile) with single-input email field + `Join Weekly Digest` button + vertical preference chip (`All` / `Jobs` / `Tools` / `Agencies`).
  - Persists dismissal in `localStorage` once dismissed or subscribed; submits to `POST /api/newsletter` -> Firestore `newsletter_subscribers`.

---

## 9. Phased Implementation Roadmap

### Phase 1: Project Setup, Mock Seed Preview & Firebase Foundation
1. Scaffold Next.js App Router + TypeScript + Tailwind CSS project in `a:\Platform`.
2. Build the full UI shell, unified types, `featured_until` expiry helper, mock seed dataset, directory filters, programmatic tag routes (`/tools/[tag]`, `/jobs/[tag]`, `/agencies/[tag]`), `/listing/[slug]` JSON-LD pages, `/submit` (with honeypot), `/admin` preview, and outbound `clicks_count` tracking so the entire product is previewable in the browser immediately.
3. Configure Firebase project (`firebase-tools`), enable Auth (Google + Email/Password), provision Cloud Firestore, add `client.ts` / `admin.ts`, and author `firestore.rules` (via **`firestore-rules-author`** subagent) + `firestore.indexes.json`.

### Phase 2: Shared Types, Validation & Seed Data
1. Implement `src/types/listing.ts` (unified model + discriminated metadata unions).
2. Implement Zod schemas (`src/lib/validation/listing-schema.ts`), slugifier, and INR/USD formatters.
3. Build `scripts/set-admin-claim.ts` and `scripts/seed-listings.ts` (15–20 realistic listings across Tools, Relocation Jobs, and B2B Agencies).

### Phase 3: Directory Shell, Multi-Facet Sidebar & Real-Time Search
1. Build `Navbar` with the 3 vertical tabs (`AI & SaaS Tools`, `Tech & Relocation Jobs`, `Vetted B2B Agencies`).
2. Build `DirectoryClient`, `FilterSidebar`, `SearchInput`, and `ListingCard` with Levels.fyi-style tabular metadata strips and URL query-param synchronization.
3. Build `StickyNewsletterBar` + `POST /api/newsletter`.

### Phase 4: SEO Detail Pages, JSON-LD & Sitemap
1. Implement `/listing/[slug]/page.tsx` with `generateMetadata` and `notFound()` handling.
2. Build `src/lib/seo/jsonld.ts` (`JobPosting`, `SoftwareApplication`, `ProfessionalService`) and embed via `JsonLd.tsx`.
3. Implement `app/sitemap.ts` and `app/robots.ts`.

### Phase 5: Public Submission & Razorpay / Stripe Webhooks
1. Build `/submit` dynamic multi-vertical form (`SubmitListingForm.tsx` + `FeaturedUpgradeCard.tsx`) and `POST /api/listings`.
2. Implement `POST /api/checkout/razorpay` & `POST /api/webhooks/razorpay` (HMAC signature verification + transaction).
3. Implement `POST /api/checkout/stripe` & `POST /api/webhooks/stripe` (raw body verification + idempotent transaction).

### Phase 6: Auth & Admin Approval Dashboard
1. Build `/login` and `POST /api/auth/session` (HttpOnly session cookie).
2. Build `/admin` and `PATCH /api/admin/listings/[id]` with on-demand Next.js cache revalidation (`revalidatePath`).

### Phase 7: Testing, Security Audit & Verification
1. Verify Firestore Security Rules using Firebase Emulator Suite (confirm non-admins cannot read `contact_email`, cannot approve listings, and cannot forge `is_featured`).
2. Test Razorpay Test Mode & Stripe CLI (`stripe listen --forward-to localhost:3000/api/webhooks/stripe`) end-to-end.
3. Validate `/listing/[slug]` HTML output against Google Rich Results Test / Schema.org validator for `JobPosting` and `SoftwareApplication`.
4. Run `next build` and end-to-end smoke checks across desktop and mobile viewports.

---

## 10. Environment Variables Reference (`.env.example`)

```env
# Firebase Client (Public)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Firebase Admin (Server-only)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# Razorpay (INR)
NEXT_PUBLIC_RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# Stripe (USD)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# App Config
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```
