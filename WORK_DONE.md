# MithilaVahan — Work Done & Operational State

A running log of what has been built and the current live/config state, so setup
steps aren't repeated. Newest entries first. See [README.md](./README.md) for the
feature overview and [HOW_IT_WORKS.md](./HOW_IT_WORKS.md) for the deep dive.

---

## Live deployment & config state

| Thing | Value / State |
|-------|---------------|
| Live site | https://mithilavahan.in (+ www) |
| Frontend host | Vercel — root dir `client`, SPA rewrite in `client/vercel.json`, auto-deploys on push to `main` |
| Backend host | Render — service `mithilavahan-api`, root dir `server`, https://mithilavahan-api.onrender.com, **Free tier** (cold-starts after ~15 min idle) |
| Database | MongoDB Atlas (free M0), db `mithilavahan` |
| Repo | github.com/kndnkmr/MithilaVahan (branch `main`) |
| Web Push | **Enabled** — `VAPID_*` env vars set on Render; `/api/push/public-key` returns the key |
| Cloudinary | **Enabled** — `CLOUDINARY_*` env vars set on Render (shared account, `mithilavahan/` folder); uploads return hosted `res.cloudinary.com` URLs |
| Image fallback | If Cloudinary keys were absent, `server/utils/cloudinary.js` falls back to base64 (not the case in prod now) |
| SEO | Google Search Console verified (HTML-file method); sitemap submitted (now generated at build; submit `https://www.mithilavahan.in/sitemap.xml`); homepage force-indexed |
| Deferred (paid) | Render Starter upgrade for `mithilavahan-api` (~$7/mo, removes cold start); distance-based auto-fare (maps API); online payment gateway |

**Verification quick-checks**
- Client build: `cd client && npm run build` (leaflet chunk-size warning is normal, not an error)
- Backend loads: `cd server && node -e "require('./server.js')"` (a MongoDB `uri undefined` error locally is expected — `MONGODB_URI` is only set on Render)
- Indexing: search `site:mithilavahan.in` on Google
- Push key live: `GET /api/push/public-key`
- Enquiry (public): `POST /api/enquiries` `{type,name,phone,details}` → 201
- Luxury filter: `GET /api/vehicles?luxury=true` → 200

**Booking modes:** `trip` (in-city), `hire` (per-day + hourly-package guidance), `outstation`
(one-way/round), `airport` (direction: pickup/drop).
**Public pages:** `/services`, `/routes`, `/fares`, `/fleet`, `/contact`, `/enquire?type=`,
`/vehicles?tag=luxury`, `/d/:id` (driver profile), `/blog` (11 articles), **`/book`** (guests can
fill it + see fares; auth required only at final submit, intent preserved via `?next=`).
**Public APIs:** `GET /api/trips/reviews` (testimonials), `GET /api/trips/estimate` (fare quote),
`GET /api/drivers/:id/profile` (driver trust page) — all render/behave gracefully if data is thin.

**Test accounts:** rider `9700000011` / `test123`; driver `9700000022` / `test123`.
⚠️ The driver test account was left **deactivated** during admin deactivate/reactivate testing —
reactivate it via **Admin → Drivers → Reactivate** if you need to log in as that driver.

---

### Batch 4 — hardening and reliability (ported from Promedicoz)
- **Server hardening** (`server/server.js`): `trust proxy` (before this, rate limits counted every visitor as one IP behind Render's proxy), `helmet` security headers, a global rate limit, `express-mongo-sanitize` (blocks `$` operator injection), `express-async-errors` (a failing async handler returns 500 instead of hanging), process-level `unhandledRejection` guards, and production errors that do not leak internals.
- **Database retry**: the server stays up and retries the connection every 30 s, so `/api/health` reports `Disconnected` and the server recovers by itself. Before, it exited on the first failure.
- **Password change signs out other devices**: `User.passwordChangedAt`; tokens issued earlier are refused (`tokenIsStale` in `middleware/auth.js`). Change-password returns a fresh token for the current device.
- **Alerts**: `utils/healthWatch.js` emails `ADMIN_EMAIL` on 10+ server errors in 10 min or database down 3+ min (max once an hour). `.github/workflows/uptime.yml` checks site, server and database every ~10 min and emails on failure. It also keeps the free Render server awake.
- **Nightly encrypted backup** (same design as Promedicoz): `utils/backup.js` writes every collection as EJSON, gzips, encrypts with AES-256-GCM using `BACKUP_KEY`, and stores it as a private Cloudinary raw file (`mithilavahan/backups/`, newest 14 kept) at ~02:30 IST. Admin page shows a "Database backups" card with Back up now and encrypted downloads.
  - Turn on: `openssl rand -hex 32`, save it in a password manager as "MithilaVahan BACKUP_KEY", add `BACKUP_KEY` on Render (service `mithilavahan-api`), then Admin > Back up now.
  - Restore: `BACKUP_KEY=... node scripts/restore-backup.js FILE.mvbak --json out.json` to look inside, or `--to "<MONGODB_URI>"` to restore into a new database (refuses a database that already has data unless `--overwrite`).
- Tests: `cd server && npm test` (23 checks, no database needed).

### Batch 5 — automatic nudges and admin alerts
- `server/utils/tripReminders.js`: one list of reminders, run every 5 min, each sent once per trip (an atomic `trip.reminded.<key>` flag; `timestamps: false` so it does not change `updatedAt`). Free web push, English then Hindi, driver messages never name the rider. Current: pickup in ~1 h (rider and driver, only for trips booked ahead), driver "has the trip started?" 15 min past pickup, rider "still finding a driver" after 10 min, driver "confirm payment" after 3 h, rider "rate your ride" 2 h after completion.
- `server/utils/helpAlerts.js`: emails `ADMIN_NOTIFY_EMAIL` (or `ADMIN_EMAIL`) once per trip and rule when a trip starts needing help, using the same rules as the admin "Needs help" tab. A failed email releases the claim so the next run retries.
- `server/utils/signupAlerts.js`: email on every new driver sign-up; one list of new riders per day after 7 PM IST (with who has not booked). Accounts are marked only after the email is accepted.
- Add a reminder by adding one object to `REMINDERS`. Tests: `server/tests/reminders.test.js`.

### Batch 6 — SEO prerender (one registry)
- `client/src/seo/pages.js` is the single source for page titles, descriptions, sitemap priorities and JSON-LD. `components/SEO.jsx` reads it (`<SEO path="/fares" />`), and `scripts/prerender.mjs` (runs after `vite build`) writes a static `dist/<path>/index.html` per public page with the right title, description, canonical, Open Graph / Twitter tags and structured data. WhatsApp and Facebook do not run JavaScript, so shared links now show the correct preview.
- `dist/sitemap.xml` is generated from the same registry (50 URLs). `public/sitemap.xml` was removed. New blog articles (`data/blogData.js`) and destinations (`data/destinations.js`) are picked up automatically.
- Structured data: Organization + WebSite on every page, Article + BreadcrumbList on blog posts, BreadcrumbList on destinations, FAQPage on Home (from `data/faqs.js`, shared with the visible FAQ).
- To add a static page: add one entry to `STATIC_PAGES`. If it should be prerendered, also add its first path segment to the exclusion list in `client/vercel.json` (a test fails if you forget). Pages with dynamic children in the app (e.g. `/vehicles/:id`) must stay `prerender: false`.
- `npm test` (client, 9 checks) now runs before every build and blocks a broken one.
- Site URL: the live site redirects `mithilavahan.in` to `www.mithilavahan.in`, so every canonical, Open Graph URL and sitemap entry uses `https://www.mithilavahan.in` (constant `SITE` in `client/src/seo/pages.js`). Search Console must use the `www` property, and the sitemap to submit is `https://www.mithilavahan.in/sitemap.xml`.

### New logo
- **Mark**: a wheel ("Vahan") whose spokes are lotus petals ("Mithila"), on the marigold rounded square. Component `client/src/components/Logo.jsx` (`<Logo tone="dark|light" />`, `<LogoMark />`). **Wordmark** in the display font, dark "Mithila" with marigold "Vahan" (white and light marigold on dark backgrounds). The header wordmark scales for phones and fits down to 320 px wide.
- Same artwork everywhere: favicon and app icons (`public/icon.svg`, `icon-192.png`, `icon-512.png`, maskable icon, Apple touch icon), the share image (`public/og-image.png`, source `client/scripts/og-image.html`), the footer, the login panel and the driver poster. The old `og-image.svg` was removed.
- Service worker cache bumped to v4 so returning visitors get the new icons.
- To regenerate the icons or share image: the SVG source is `public/icon.svg` and the HTML sources are in `client/scripts/` and `marketing/poster/`; render them with a headless browser at the sizes above.

### Quality sweep: speed and tap targets
- A crawl of all 57 public pages on a phone-sized screen found no errors, sideways scrolling, broken images or dead internal links, and nothing slower than 6 seconds.
- **Faster first load**: pages are now split by route (`client/src/services/lazyPage.js`). Home, Login, Register and the booking form stay in the main file; the admin panel, driver dashboard, maps, blog, fares and the other pages download only when opened. The first download dropped from 245 KB to 140 KB compressed. If a page file is missing after a new deploy, the app reloads once to pick up the new version.
- **Tap targets**: footer links, "Use my location", vehicle titles, the language switch, chips and text links were enlarged (the count of targets under 28 px fell from 119 to 0 on the pages checked). Layout is unchanged.

### Admin Trips filters
- Trips tab: status chips with live counts (All, Needs driver, Accepted, Started, Completed, Cancelled), plus filters for trip type, vehicle, city and date (Today, 7, 30, 90 days), "Clear all filters", and "Show more" (50 at a time, up to 200). Filtering and counts happen on the server (`server/utils/tripFilters.js`), so they stay correct beyond the first 50 trips; only whitelisted values are used. "Today" means since midnight India time. Tests: `server/tests/tripFilters.test.js`.

### Admin filters
- Every admin list now has a search box and status chips with counts (`components/admin/FilterBar.jsx`): Drivers (All, Pending, Approved, Rejected, Deactivated; search name, phone, city), Riders (All, Active, Deactivated), Vehicles (All, Pending, Approved, Rejected; search model, registration, owner, city), Complaints (All, Open, In progress, Resolved), Enquiries (All, New, Contacted, Closed; search name, phone, type, details). "Showing N of M" appears when a filter hides rows. Trips already had search and a status filter.
- Vehicles flags a registration number that appears more than once (not counting rejected ones) with a "Duplicate registration" badge, to catch double submissions.
- The stat cards that jump to Drivers still pre-select the Pending filter.

### Driver recruitment kit
- `marketing/DRIVER_RECRUITMENT.md`: WhatsApp messages (Hindi and English), answers to common driver questions, where to post and print, a weekly rhythm, and tracked links per channel (`utm_source` and `utm_medium` on `/drive`, so Google Analytics shows which channel brings drivers).
- `marketing/poster/`: a bilingual poster as a share image (1080x1350 PNG) and a print PDF (A4), plus the HTML source. The QR code decodes to `https://www.mithilavahan.in/drive?utm_source=poster&utm_medium=print&utm_campaign=drivers` (checked). The poster prints the site's WhatsApp number (+91 97423 06716); edit it in the HTML if needed.
- Claims on the poster are limited to what the site already says: no commission, riders pay the driver directly, free to join for now, go online or offline as you like, documents needed are licence, RC and insurance.

### Admin delete tools
- **Trips tab**: a checkbox on every trip that is not in progress, "Select all shown", "Delete N selected", and a Delete button on each row (confirm first). Trips with a driver on the road (accepted or started) cannot be deleted: cancel first. A deleted trip is unlinked from any complaint about it. `POST /api/admin/trips/delete`.
- **Enquiries and Complaints**: a Delete button per row (`DELETE /api/admin/enquiries/:id`, `/complaints/:id`).
- **Riders and Drivers**: Delete / Delete account. It is the same soft delete as a user deleting their own account (hidden at once, details removed after 90 days, restorable from "Deleted accounts"), and is refused while the person has a trip in progress (`DELETE /api/admin/users/:id`).
- Rules live in `server/utils/adminDelete.js`; tests in `server/tests/adminDelete.test.js`.

### Admin navigation regrouped
- The admin sections are in four labelled groups that are all visible at once (no sideways scroll): Operations (Needs help, Trips, Book for caller), People (Drivers, Riders, Vehicles), Inbox (Enquiries, Complaints), Manage (Announcements, Tidy up, Deleted accounts, Settings). Red counts show on Needs help, Enquiries and Complaints. Component: `client/src/components/admin/AdminNav.jsx`. To add a section, add one entry to `GROUPS` and render its content in `AdminDashboard.jsx`.
- The Database backups card moved into Settings.

### Batch 10: admin cleanup and add tools
- **Tidy tab** (`server/utils/tidyOld.js`, same idea as Promedicoz "Tidy old"): rules are plain tested functions, the admin sees a preview and ticks what to clean, nothing changes until confirmed. Rules: ride requests nobody accepted 3+ days past their time are cancelled; accepted trips never started (3+ days) and started trips never completed (2+ days) are closed with a reason; open enquiries older than 30 days are closed; closed enquiries older than 90 days are deleted. The backlog is closed silently. Every 10 minutes an automatic job expires only requests that lapsed 3 to 14 days ago and tells the rider once ("Your ride request expired").
- **Test data** (`server/utils/testData.js`): lists accounts named "test" (whole word) or using the 97000000xx phones, never an admin, with a checkbox per account. Removing wipes the account at once, deletes trips booked by test riders, their vehicles and complaints, and deletes test enquiries.
- **Book for caller** tab: takes a phone booking. Existing rider is reused (and told by push); a new caller gets an account with a temporary password shown once plus a ready WhatsApp message. Uses the normal booking rules and dispatch (`bookedBy: 'admin'` on the trip). A failed booking for a new caller removes the account it created.
- **Add vehicle** button on each driver card: adds a vehicle for the driver and approves it at once.
- Endpoints: `GET/POST /api/admin/tidy`, `GET /api/admin/test-data`, `POST /api/admin/test-data/clean`, `POST /api/admin/bookings`, `POST /api/admin/drivers/:id/vehicles`. Tests: `tidyOld.test.js`, `bookForCaller.test.js`.

### Admin alerts for new queries
- `server/utils/queryAlerts.js`: when someone sends a service enquiry (wedding, corporate, tour, other) or a support complaint, the admin gets (1) an email to `ADMIN_NOTIFY_EMAIL` / `ADMIN_EMAIL` with the details plus Call and WhatsApp buttons, (2) a phone push on every admin device that enabled notifications, and (3) a live toast in an open admin panel. The admin tabs "Enquiries" and "Complaints" show a red count of new / open items (`stats.newEnquiries`, `stats.openComplaints`). A failing alert never blocks the visitor's submission. Tests: `server/tests/queryAlerts.test.js`.
- To get phone pushes, log in as admin on your phone and tap Allow on the notification prompt.

### Fix: no reload on first visit
- `client/src/main.jsx` reloaded the page whenever a service worker took control, including on a visitor's very first visit (a flash of "Updating to the latest version" and an extra counted page view). It now reloads only when a worker was already controlling the page (a real update).
- Google Analytics is live: `VITE_GA_MEASUREMENT_ID` and `VITE_WHATSAPP_NUMBER` are set in Vercel (Production). In the GA stream settings, "Page changes based on browser history events" should be OFF, because the app sends its own page views.

### Batch 9: admin trip desk
- The "Needs help" tab can now fix what it flags. **Assign driver** (or **Reassign**) opens a list of approved drivers in the trip's city, those with a matching vehicle first and online ones first, plus an optional vehicle. It notifies the rider, the new driver and any replaced driver, and marks the trip `assignedBy: 'admin'`. **Cancel trip** tells both sides (an admin cancel now notifies the driver too).
- New **Trips** tab: search any trip by rider or driver name or phone, address or trip id, filter by status, and use the same actions. The admin panel loads the stuck-trip count on open (red badge on the tab) and opens on "Needs help" when something is stuck.
- Endpoints: `GET /api/admin/trips`, `GET /api/admin/trips/:id/candidates`, `PUT /api/admin/trips/:id/assign`. Tests with stubbed models: `server/tests/adminTrips.test.js`.

### Batch 8: account deletion with 90-day retention
- Users can delete their own account at `/account` (`DELETE /api/auth/me`, needs the password, refused while a trip is in progress). It is a soft delete: signed out everywhere, cannot log in (message says to email support within 90 days), driver goes offline, vehicles hidden, push devices removed, public driver profile gone.
- `server/utils/accountDeletion.js`: a daily job anonymizes accounts 90 days after deletion (name, phone, email, UPI, documents, emergency contact, referral code, vehicle photos and registration number). Trips are kept without the person's name, as the Privacy Policy says. Registering again with the same phone or email anonymizes the old account at once.
- Admin: "Deleted" tab lists accounts still inside the window with a Restore button (`GET /api/admin/deleted-users`, `PUT /api/admin/users/:id/restore`). Deleted users are excluded from admin counts and lists.
- Privacy Policy text updated. Tests: `server/tests/accountDeletion.test.js`.

### Batch 7: UI redesign (design system first)
- **Look**: Mithila-inspired palette (marigold `brand`, sindoor maroon `ink`, cream `paper`, leaf green), Baloo 2 display font (Latin + Devanagari) with Inter body, a Madhubani-style lattice pattern (`.pattern-gold`, `.pattern-maroon`) and a triangle border strip (`.border-strip`). Tokens live in `client/tailwind.config.js`; shared classes (`btn-primary`, `btn-light`, `btn-outline`, `card`, `card-hover`, `chip`, `eyebrow`, `input`) in `src/index.css`.
- **Reusable pieces** (`client/src/ui/`): `Icon` (one line-icon set, replaces emoji), `VehicleArt` (illustrated car, suv, auto, tempo, bus, truck, bike), `Section` / `SectionHead`, `PageHero` (inner-page header), `DestinationArt`. New pages should use these and not rebuild styles.
- **Redesigned**: Home (hero with sample-trip ticket, vehicle cards, how it works, route cards, services grid, fares band, why, FAQ, driver CTA, app strip), navbar, mobile bottom bar (raised Book button), footer, hero booking widget, fare quote, testimonials, login/register panel, booking form (icon mode tiles, illustrated vehicle picker, payment cards), and the inner-page headers (fleet, routes, services, contact, blog, vehicles, drive, how-it-works, legal pages, destinations).
- **Photos removed from destinations**: the stock photos in `data/destinations.js` were often the wrong place (Janakpur and Sitamarhi showed a studio mixing desk, Patna a Jaipur palace). The site now uses illustrated tiles. The `img` fields are still in the data, unused.
- Second pass: trip cards (route timeline, status bar, illustrated vehicle), My Trips, driver dashboard (status panel with online switch, onboarding checklist, empty states), admin panel header/stat cards/tabs, Support, Refer, vehicle browse and detail (illustration when the owner has no photos, instead of stock photos).

### Batch 3 — ops tooling and shared UI (built to be extended, not rebuilt)
- **Admin "Needs help" tab**: rules live in one list, `server/utils/needsHelp.js` (`RULES` + `THRESHOLDS`). Current rules: SOS, no driver accepted, accepted but not started, trip running 12h+, payment claimed but unconfirmed. Add a rule by adding one object; the API (`GET /api/admin/needs-help`), tab and red count badge pick it up. "Handled" is stored per trip and rule (`Trip.helpAck`, `PUT /api/admin/trips/:id/help-ack`). Unit tests: `server/tests/needsHelp.test.js` (`npm test`).
- **Announcement banner**: `Announcement` model (EN/HI message, optional link, info/success/warning, audience all/guest/rider/driver, optional start/end, active). Public `GET /api/announcements`; admin CRUD under `/api/admin/announcements`; admin "Announcements" tab. Visitors can dismiss each one. Links accept only `/path` or `https://`.
- **Shared components**: `LoadingBlock` / `Spinner` / `Skeleton`, `VerifiedBadge` (kinds: driver, vehicle; add a kind in one map), `useBi()` helper in `services/i18n.js` for `{ en, hi }` data.
- Fares, Fleet and Routes are now bilingual. Fares and Fleet content is data (`{ en, hi }` entries), so changing copy or adding a vehicle is one entry. Place names stay in English.

### Batch 2 — onboarding
- Change password for logged-in users: `PUT /api/auth/change-password`, page `/account/password`, link in the account menu.
- `AuthLayout` split-panel (brand panel on desktop) for Login and Register. Register accepts `?role=driver`; Login/Register links keep `?next=`.
- `/drive` recruitment page and `/how-it-works` (EN/HI), linked from footer and Home driver CTA, added to sitemap.
- Driver Profile tab: profile-strength meter (6 items) and autosaved draft (7 days, cleared on save).

## Changelog

### Batch 1 — recovery, reliability, analytics (commit 42222f8)
- Password reset: `POST /api/auth/forgot-password` (always generic reply, 5/hr limit), `PUT /api/auth/reset-password/:token` (hashed token, 30 min, single-use). Pages `/forgot-password`, `/reset-password/:token`.
- Admin reset for users without email: `PUT /api/admin/users/:id/password` (random 8-char password shown once; "Reset password" button on driver and rider rows).
- Session-expired banner (`mv:session-expired` from the axios interceptor), booking drafts in localStorage (12h, per account), safe `?next=` redirects.
- GA4 via `VITE_GA_MEASUREMENT_ID` and guest WhatsApp button via `VITE_WHATSAPP_NUMBER`. Both stay off until set in Vercel and redeployed.

### Email notifications, vehicle edit, mobile fixes
- Resend emails (`server/utils/email.js`) to admin (`ADMIN_EMAIL`) and vehicle owner on new vehicle; sender `FROM_EMAIL`. Driver profile has an email field.
- Vehicle Edit button/flow for drivers. Navbar Book CTA is desktop-only; tighter mobile padding.
- Blog now has 19 articles.

### Usability overhaul (3 tiers) — easier for first-time users
- **Login wall removed (biggest win)** — `/book` is now a **public route**; guests can fill the
  whole form and see fares, and are asked to sign in **only at the final "Request trip"**. Intent
  is preserved: RiderBook sends `/login?next=<current /book url>`, and Login + Register honor
  `?next=` for riders, restoring the prefilled booking after auth. A guest hint banner explains this.
- **Booking form fully bilingual** — RiderBook was mostly hardcoded English; now every label,
  button, placeholder, toast switches EN/हिंदी (~28 new i18n keys). Vehicle dropdown shows friendly
  emoji+label instead of raw "car/auto/tempo".
- **Desktop navbar "Book" CTA for everyone** (guests included); removed the duplicate rider Book
  text link. **Mobile bottom-nav overlap fixed** (`main` got `pb-16 md:pb-0`).
- **Home decluttered** — removed the duplicate "Booking modes" grid (the hero tabs already cover
  it); replaced with a single "View all services" link.
- **Fares reconciled to one set** across Home / Fares / Routes / DestinationDetail
  (Hatchback ₹10/km, Sedan ₹11/km, SUV ₹14/km) — they previously disagreed.
- **Polish**: My Trips friendly empty state + "Book your first ride" CTA; Fleet luxury button
  label fixed (Browse vs Book); bigger fare-quote tap targets; bilingual headings on Contact + Routes.
- **Known follow-up:** Fares.jsx / Fleet.jsx bodies and Routes table headers are still English
  (deliberately deprioritised — core flows are bilingual; these are secondary info pages).

### Beyond Savaari — content engine, scheduling, fare quote, driver profiles
- **Blog expanded to 11 original articles** — added airport-taxi guide, Darbhanga→Kathmandu by
  road, Darbhanga Junction station guide, wedding-car booking, and Chhath/festival travel. All
  original Mithilanchal content, each leads to a booking/enquiry; all in `sitemap.xml`. This is
  the main ongoing SEO lever (Savaari ranks largely on volume of route/travel content).
- **Scheduled ("book for later") bookings surfaced** — RiderBook When toggle got helper text +
  a min datetime; TripCard shows a 🗓️ scheduled time line + a "Scheduled" badge for advance
  trips (bilingual). Detects advance trips as scheduledAt > 30 min after createdAt.
- **Instant fare-quote widget** — `FareQuote.jsx` (public, no login): vehicle + one-way/round +
  distance (or a route preset) → live ₹low–high via `GET /api/trips/estimate`. On Home and
  Routes. Bilingual.
- **Public driver profiles** — `GET /api/drivers/:id/profile` (privacy-safe: first name, rating,
  trips completed, approved vehicles, recent reviews — no phone/identity). `DriverProfile.jsx`
  at `/d/:id`; the driver's name on a trip card (rider view) links to it. A trust edge Savaari
  doesn't offer (they hide drivers behind the brand).

### Savaari-parity content + growth (testimonials, routes, fares, fleet, contact, install/share)
- **Real testimonials** — public `GET /api/trips/reviews` returns recent 4–5★ trips that have
  review text (rider first name + route label + rating, privacy-safe). `Testimonials.jsx` shows
  them on Home + Services and renders **nothing when there are none** (honest — no fake reviews).
- **Popular routes hub (`/routes`)** — scannable Darbhanga→X table (distance, time, "from" fare)
  grouped by category, each linking to its detailed route page. In sitemap.
- **Hourly local packages** — hire booking offers 4hr/40km, 8hr/80km, 12hr/120km buttons (add to
  notes); Services "Local hire & packages" card.
- **Fare transparency (`/fares`)** — how fares work, indicative rate table, what's extra (tolls/
  night/Nepal), no-commission promise.
- **Fleet guide (`/fleet`)** — each vehicle type with seats/luggage/best-for + book buttons.
- **Contact page (`/contact`)** — email (support@mithilavahan.in), in-app support, enquiry,
  during-trip (call/WhatsApp/SOS), service areas, hours.
- **1-click Install + Share (mirrors Promedicoz)** — shared `PwaContext` (canInstall/isInstalled/
  promptInstall) wrapped at app root so navbar/home/install don't fight over the one-time
  `beforeinstallprompt`. Home hero has Install (native prompt on Chromium, else `/install`) +
  Share (native share sheet, else `/install`). `InstallButton` refactored to `usePwa()`.
- **Home popular-search shortcuts** — hero row: Airport cab, Luxury car, Wedding car,
  Darbhanga→Patna (bilingual).
- Nav/footer wired for all new pages; new pages added to `sitemap.xml`.
- **Note:** `/fares` and `/fleet` are English-only so far (Services/Enquire are bilingual);
  a follow-up can translate them via the same inline `{en,hi}` + `useLang()` pattern.

### Services expansion — "better than Savaari" (Phases A/B/C + polish)
Goal: match Savaari's breadth (one-way/round, local, airport, tempo, luxury, wedding,
corporate, tour) while keeping MithilaVahan's edge (no commission, live tracking, local,
bilingual). Built in phases; every phase live-tested with regression checks.

- **Phase A — Airport transfers** — new `airport` booking mode with a direction toggle
  ("Going to airport" / "Coming from airport") and an airport picker (Darbhanga DBR, Patna PAT,
  Gaya GAY). Backend: `airport` mode + `airportDirection`/`airportName` on the Trip model,
  validated in `tripController`; fare reuses the per-km `trip` logic. Home service card +
  TripCard label ("Airport transfer"), bilingual. Backward-compatible — existing modes untouched.
- **Phase B — Services grid + enquiry system** —
  - **`/services`** page: 9-card Savaari-style grid. Local / Outstation / Airport / Hire /
    Tempo route into the booking form with the right mode/type prefilled; Luxury → the luxury
    browse; Wedding / Corporate / Tour → enquiry.
  - **Enquiry system**: new `Enquiry` model (type wedding|corporate|tour|other; name+phone+
    details required; status new|contacted|closed; adminNote). `POST /api/enquiries` is
    **public** (uses new `optionalAuth` middleware — links the user if signed in, never blocks).
    `/enquire?type=` form is per-type (tailored copy) with a success screen.
  - **Admin → Enquiries tab**: list, tap-to-WhatsApp the enquirer, mark contacted/closed.
    `GET /admin/enquiries`, `PUT /admin/enquiries/:id`.
  - Nav: "Services" in navbar + footer; "View all services" link on Home.
- **Phase C — information & trust layer** — Services page gained "How it works" (3 steps),
  "Why MithilaVahan" (4 cards), and a 5-question FAQ. Enquire pages gained per-type "What's
  included" bullets + 2 FAQs each. (Destination route pages already had fare tables + FAQs.)
- **Luxury vehicle tag** — owners tick "premium / luxury" when adding a vehicle (`isLuxury` on
  the Vehicle model); public list supports `?luxury=true`; BrowseVehicles supports
  `/vehicles?tag=luxury` (luxury heading, "✨ Luxury only" toggle, ✨ badge on cards).
- **Bilingual Services & Enquire pages** — both fully EN/हिंदी via inline `{en,hi}` strings +
  `useLang()` (chosen over 60+ flat dict keys for these prose-heavy pages).

### Discoverability, brand & ops
- **Cloudinary image hosting live** — reused the existing (Promedicoz) Cloudinary account;
  verified with a real upload returning a hosted URL. New vehicle photos / QR / documents
  are hosted, not base64. Added a bilingual "re-upload" hint on the driver's vehicle list
  when an old (pre-Cloudinary) photo fails to load.
- **Per-page SEO** — added `react-helmet-async`; each public page (Home, Browse Vehicles,
  Destinations + per-destination, Blog + per-article, About) sets its own title, description,
  canonical, and Open Graph/Twitter tags. Replaced the old client-only `useSeo` hook.
- **Social share image** — branded 1200×630 `og-image.png` (+ SVG source), plus static OG/
  Twitter tags in `index.html` so non-JS crawlers (WhatsApp/Facebook) get a preview card.
- **Brand logo** — reusable `Logo` component (SVG mark + wordmark) in navbar and footer;
  matching favicon / PWA `icon.svg`.
- **Auto-updating service worker (Promedicoz-matched)** — `sw.js` self-activates via
  `skipWaiting()` inside its own `install` handler (no fragile page-messaging handshake — that
  was what left devices stuck on an old cached build). `main.jsx` checks for a new build on
  load, every 15 min, and on tab focus/return, then reloads once (with an "Updating…" toast)
  when the new worker takes control. Cache bumped to `mithilavahan-v3`. Ends the "I don't see
  my changes" cache lag. NOTE: a device must load this SW once to adopt the new behaviour; if
  a user is stuck on a very old cache, one incognito load / cache clear fixes them.
- **Google Search Console** — verified via HTML file, sitemap submitted (26 URLs), homepage
  requested for indexing. (Google Business Profile intentionally skipped — a physical video
  verification is a poor fit for an online platform; organic web search is the right channel.)

### Driver, rider & admin behaviour
- **Meaningful driver online/offline** — offline drivers get an empty available list and are
  blocked from accepting (`isOnline` gate in `tripController`); auto-set offline on socket
  disconnect (no ghost drivers). Toggle shows a loading state, a status hint, and an offline
  empty-state with a one-tap "Go online".
- **Admin deactivate/reactivate** — admins can deactivate any **driver or rider** (blocks
  login via `authController`/`auth` middleware, excludes from dispatch, keeps history), with a
  confirm dialog and a "Deactivated" badge. New `GET /api/admin/riders` + a Riders tab.
- **Role-aware contact** — the trip card's WhatsApp message now differs by sender/receiver and
  trip stage (rider shares pickup; driver identifies themselves), and there's a tap-to-call
  button beside it ("Call driver" / "Call rider").
- **Rider polish** — specific paid/confirm toasts (not a generic "Done"), an SOS double-tap
  guard, a notice when a linked vehicle is no longer available, and hire-days validation.

### Earlier (Phase 1 + Phase 2 core)
- Phase 1: auth, driver+vehicle onboarding + admin approval, three booking modes, race-safe
  trip lifecycle, direct UPI/cash payment handshake, ratings, admin panel.
- Phase 2 core: safety (emergency contact + SOS + public share link), Web Push, PWA install,
  live GPS tracking (free Leaflet/OpenStreetMap), nearest-driver dispatch (`2dsphere`).
- In-app modals replaced `window.prompt/confirm` (`Modal.jsx`); in-app image viewer
  (`ImageViewer.jsx`) for documents; password show/hide; UPI number as a primary pay field;
  rider "Browse vehicles" page; bilingual per-status/per-role trip guide + onboarding checklist.

---

## Health check (last full run)

Full end-to-end verification against the **live** app passed:
- Client build ✓ · all backend modules load ✓
- All public routes + key files (og-image, sitemap, robots, manifest, sw, icon) 200 ✓
- Public API (push key, cities, vehicles, estimate) healthy; protected routes 401 unauth ✓
- Full trip lifecycle: request → (offline gate) → accept → start → complete → claim-paid →
  confirm-payment → rate; second rating correctly blocked ✓
- Cloudinary upload returns a hosted URL and the image is publicly reachable ✓

## Share and More menu
- Share everywhere: header icon, footer, account menu, blog, destination, vehicle and driver pages, Account "Invite friends". Links carry `utm_source=share`, plus `?ref=CODE` when logged in (`client/src/services/share.js`).
- Mobile bottom bar has a "More" tab (sheet with all pages, Share, Install app, WhatsApp help, language, login/account).
- Account page has a notifications on/off switch.
- iPhone Safari users see a dismissible "Add to Home Screen" tip above the bottom bar (`IosInstallHint.jsx`, hidden 14 days after closing).
- The fare estimate widget has a "Share this fare" button (WhatsApp / phone share sheet).
- "Refer & earn" renamed to "Invite friends" everywhere (no reward exists; it only counts signups). Page is now bilingual.
- Driver dashboard has a "Promote me" tab (`components/PromoteMe.jsx`): personal link (`/d/<id>`), Share / SMS / copy link / copy message, QR code with PNG download, printable A5 card. Links carry `utm_source=driver_*` so shares are countable. Added `qrcode.react`.
- `/install` page share row: added Email and "Copy message"; links now always use the www site with `utm_source=share`.
- Driver "Promote me" stats strip: profile visits this month (plus total), requests naming the driver's vehicles, trips completed and fares collected this month. Visits are counted once per visitor per 30 minutes, never for the driver themself (`utils/profileViews.js`, `GET /api/drivers/me/stats`, `?count=1` on the profile call). Counts are monthly in India time.

## Find a ride (cars and autos first)
- `/vehicles` is now "Find a ride": pick a plan (City, Airport, Outstation, Full-day hire, Wedding, or Tours), then Car / Auto (tempo, bus, truck, bike under "More vehicles"), then a car class (Hatchback, Sedan, SUV, 7-seater, Luxury). Each car shows a price range for the rider's trip, and results sort by price or rating. If nothing matches, "Request a ..." opens the booking form with the preference in the notes.
- Vehicles have `category` (cars only) and `features` (ac, carrier, decorated = wedding-ready). Drivers and admin set them in the vehicle forms. When unset, the class is guessed from the model name (`server/utils/vehicleClass.js`). Prices use the owner's own rates, else class rates; a luxury car with no rate shows "Price on request".
- `/tours`: 7 ready-made tours (`client/src/data/tours.js`) with a price range only, from the same estimate as the fare widget.
- Home leads with Car, Auto, Luxury and Wedding tiles; other vehicles are a "More vehicles" row. Hero text now says "Cabs and autos".
- Fixed: guests tapping Book on a vehicle, destination, route or home tile were sent to Register and lost their choice. They now open the booking form, and login happens at submit.
- `/book` accepts `km`, `days` and `note` in the link.
- Public vehicle list and detail no longer return the owner's phone or WhatsApp number (nothing in the app used them). Contact details still reach the rider through the trip after a driver accepts.

## Admin tools and funnel (batch 11)
- **Edit vehicle** (Admin → Vehicles → Edit): model, registration, city, seats, rates, class, features, luxury, listed/hidden, remove photos. Approval status is untouched. Checks in `server/utils/adminEdits.js`.
- **Find person** (Admin → People): search by name, phone, email or city; see trips, vehicles, enquiries, complaints; edit name, city, and a driver's WhatsApp, UPI number and UPI ID on their behalf. Login phone, role and status cannot be changed there.
- **Funnel** (Admin → Operations): Opened Find a ride → chose a car or sent a request → opened the booking form → trip requests made, for today, 7 or 30 days, plus Tours and sign-ups. Anonymous daily counts only (`DailyCount`, `POST /api/events`, allow-listed names, rate limited, admins not counted). Trip requests and sign-ups come from the database.
- Client tests for the booking link, car classes and tours (`client/tests/ride.test.mjs`).

## New booking alerts (batch 12)
Before: a new request pushed only to online drivers near real GPS pickup coordinates, so typed addresses reached no one unless their app was open. The admin and the chosen vehicle's owner heard nothing.
Now (`server/utils/tripAlerts.js`, called from `requestTrip`):
- **Admin:** email (ADMIN_NOTIFY_EMAIL or ADMIN_EMAIL) with call/WhatsApp buttons, web push, and a live toast in the admin panel, for every new request.
- **Vehicle owner:** if the rider picked a specific vehicle, its owner gets a push at once, online or not.
- **Drivers:** approved, online drivers in the city who own a listed vehicle of the requested type get a push (up to 15, nearest-driver pings are not repeated).
Pushes open the driver dashboard. People must have allowed notifications (Account → Notifications).

## Rider privacy and vehicle hold (batch 13)
Found: every online driver in a city got every request with the rider's phone, WhatsApp number and share link, over the live broadcast and the "available" list, before accepting. A request for one named vehicle could be taken by any driver, and drivers saw requests for vehicle types they cannot serve.
Now:
- Before accepting, drivers see the rider's first name only (`server/utils/tripPrivacy.js`). Phone and WhatsApp appear after accepting, as before.
- A request that names one vehicle is held for that vehicle's owner for 15 minutes (only the owner is pushed and can accept). After 15 minutes it opens to every matching driver, by live broadcast and push. If the server restarts during the hold, the request still shows in drivers' lists once the hold ends; only the push is lost.
- The available list only shows vehicle types the driver has an approved vehicle for (a driver with none yet sees all).

## Security hardening (batch 14)
- Dependencies updated: server `npm audit` is clean. Client: axios 1.22, react-router-dom 6.30.6, socket.io-client 4.8.4, `ws` forced to 8.23. One react-router advisory remains (open redirect via backslash in `<Link>`/`navigate`); it is not reachable because `safeNext` already refuses `//` and backslashes (test added). Fixing it means React Router 7.
- CORS now allows only mithilavahan.in, www.mithilavahan.in and mithilavahan.vercel.app (plus `CORS_ORIGINS` / `CLIENT_URL` env, plus localhost outside production). Same for socket.io. `server/utils/corsOrigins.js`.
- Website headers in `client/vercel.json`: Content-Security-Policy, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy. The CSP was checked in a real browser on 11 pages with Google Analytics loading. If you add a new outside service (a new script, API or embed), add its address to the CSP or the browser will block it.
- Server errors no longer send `err.message` to the visitor; the message is logged instead.

## Abuse limits (batch 15)
- One rider can have at most 3 requests waiting for a driver and 10 requests in 24 hours (`server/utils/tripLimits.js`, answers 429 with an English + Hindi message). Adjust `MAX_OPEN` / `MAX_PER_DAY` there.
- Enquiries: 6 per hour per connection. Complaints: 8 per hour per connection.
- Error boundary (`client/src/components/ErrorBoundary.jsx`): a crash on one page shows "Something went wrong" (EN/HI) with Reload, Go home and WhatsApp, instead of a blank screen. Moving to another page clears it. Checked in a browser by making a page file fail to download.
- End-to-end test on a real in-memory MongoDB (`server/tests/booking.e2e.test.js`, uses `mongodb-memory-server`): sign up, admin approval, list a car, guest browse (price, no phone), book a named car, the 15-minute hold, accept, start, complete, rate, public profile, the request limit and admin-only routes. Runs with the other server tests locally and on GitHub.
- Hindi added to: vehicle detail (also shows class/features and links to the driver), driver profile (new "Book Ravi" button), shared trip page (English and Hindi together, since the person opening it has not picked a language), Support, Places to explore, each destination page (headings, fares table, FAQ, buttons) and the install page. Still English: blog article text, destination descriptions and the legal pages (Terms, Privacy, Refund, About).
- Backup restore is now tested for real (`server/tests/restore.e2e.test.js`): snapshot an in-memory database, encrypt it like the nightly job, restore it with `scripts/restore-backup.js` into a new database, and check documents, ids and dates match; a second restore into the same database is refused.
- Indexes added for open requests by city, a rider's and a driver's own trips, and the public vehicle list. Trip lists are capped at the latest 100.

## Accessibility (batch 16)
Checked 23 pages (guest and logged-in rider) with axe-core (WCAG 2 A/AA). Before: low text contrast on most pages, unlabeled dropdowns and password boxes. Now 0 issues on all 23.
- Button orange: `brand-600` darkened to #b0521a and primary buttons use it (white text now 5.2:1, was 3:1). Light grey text moved to darker shades. WhatsApp-green buttons use #0F7A41.
- Every dropdown and password box has a label for screen readers.

## Cancellation rules (batch 17)
No fees (no money goes through us); the rules protect the other person (`server/utils/cancelRules.js`, policy page updated):
- Before a driver accepts: rider cancels freely. A driver cannot cancel a request.
- After accept: a reason is required. Rider cancel = "late cancel".
- Driver "I can't do this trip": the trip is NOT cancelled. It goes back to "requested", other drivers are pushed, the rider is told, and the drop-out is recorded on the trip. 3 drop-outs in 30 days emails the admin.
- Driver "Rider did not come": allowed 15 minutes after pickup time (or after accepting, if later). Marks a no-show.
- A started trip can be cancelled only with a reason; the admin gets an email.
- Admin → Find person shows late cancels, drop-outs and no-shows for the last 30 days.
- Approving a vehicle with no photos now asks "Approve anyway?".
- Modals are marked as dialogs for screen readers.

## Hindi, remaining pages
Terms, Privacy, Cancellation & Refund and About are bilingual, with a note that the English version applies if they differ. All 15 destination descriptions have Hindi (`client/src/data/destinationsHi.js`). Privacy now also mentions the anonymous page counts and that drivers see only the rider's first name until accepting.
- React Router upgraded to 7.18.7 (client `npm audit` is now clean). Checked with the mocked browser tests (find a ride, share/More, admin tools, cancel flow, Hindi pages, promote, stats, iPhone hint) and a crawl of the live site after deploy.
- Blog list and article pages: buttons and headings in Hindi; the list says the articles are in English. Related-article links and two small links made taller for easier tapping (live crawl of 58 pages: no dead links, no errors).

## Real place photos (batch 18)
The blog used generic stock photos (often not the place) and tours used emoji. Now 20 real photos of the actual places from Wikimedia Commons (free licences, each checked by eye): Darbhanga Raj Kila, Darbhanga Junction, Darbhanga Airport, Madhubani station paintings, Muzaffarpur and Samastipur junctions, Punaura Dham (Sitamarhi), Saharsa, Mahabodhi Temple, Vaishali, Rajgir, Nalanda, Baidyanath Dham, Golghar (Patna), Hundru Falls (Ranchi), Howrah Bridge, Janaki Mandir (Janakpur), Boudhanath (Kathmandu), Chhath ghat, NH 22.
- Files: `client/public/places/<key>.webp` (shown, 1200x675) and `.jpg` (link previews). Credits in `client/src/data/placePhotos.js`.
- Used on tour cards, blog list and articles, destination cards and destination pages. Credits (author, licence, link) under big photos and in a "Photo credits" fold on list pages, as the licences require.
- Test `client/tests/photos.test.mjs`: every destination, tour and article has a photo, both files exist, and the credit is complete.
- One listing per registration number (`server/utils/registration.js`): adding a vehicle (driver or admin) is refused if a non-rejected vehicle already has the same number, however it is typed ("BR06 EB 1116" = "br06-eb-1116"). Approving a vehicle is refused if another approved one has the same number. Existing data is unchanged: the two Tata Tiago BR06EB1116 listings still need one rejected by the admin.

## Place suggestions while typing (batch 19)
Pickup, drop and destination boxes (booking form, and Admin → Book for caller) suggest places after 2 letters.
- Our own list of well-known places answers at once (`server/data/places.js`: stations, airports, DMCH, SKMCH, chowks, universities, Laheriasarai, Lalbagh, Motijheel...). Coordinates come from OpenStreetMap where the place is mapped; unmapped ones (Tower Chowk, Lalbagh...) are suggested by name only. Add a place = one line.
- Our list comes from `GET /api/places` (90 requests/min per visitor). Then OpenStreetMap search via Photon (free, `photon.komoot.io`) straight from the browser (`client/src/services/mapSearch.js`): Photon refuses connections from Render, so the server cannot proxy it. CSP allows it; the privacy page mentions it. Pickup/drop map results: India only, within 80 km of the chosen city. Destination also offers the outstation towns.
- Picking a place with coordinates sets the map point: in-city distance and the fare estimate fill in automatically, and nearby-driver alerts work. Picking a known outstation town fills its road distance.
- Typing a full address by hand still works. Keyboard (up/down/enter/escape) and screen readers supported.

## Language choice everywhere (batch 20)
- First visit: a "Choose your language · अपनी भाषा चुनें" card at the top of the page (not a pop-up), हिंदी / English. Highlights Hindi when the phone is set to Hindi. After choosing, every page uses that language. (`components/LanguageChooser.jsx`)
- Saved on the account (`User.lang`, `PUT /api/auth/language`): log in on another phone and the app opens in your language; switching while logged in saves it; a choice made before login is saved at login. (`components/LanguageSync.jsx`)
- Account page has a Language setting; the header and More menu switch still work.
- Hindi filled in where it was missing (checked by rendering every rider, driver and guest page in Hindi and listing leftover English): home story and FAQ, booking form (outstation fields, hints, messages), trips and trip guide (now one language, not both), emergency contact, notifications prompt, login/register, account menu, contact, routes, map labels, driver dashboard (all messages and hints; old "English / हिंदी" text now shows one language via `pickLang`), car class/features, blog titles and summaries.
- Still English on purpose: blog article text (a note says so in Hindi), place and people names, e-mail addresses, examples like "Maruti Swift".
- Blog fully in Hindi: all 18 articles have Hindi text block by block (`client/src/data/blogBodyHi.js`), plus Hindi button labels and photo captions. A test checks every article has the same number of Hindi and English blocks. English stays the version Google indexes.
