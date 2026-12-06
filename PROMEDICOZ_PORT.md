# Promedicoz to MithilaVahan: what is ported, what is left

Reference repo: `/Users/kbkwr/Documents/doctor-website`. Its own docs: `HOW_IT_WORKS.md` (sections "Keeping Patients Unstuck", "Backups & Restore", "Alerts", "SEO"), `SCALING.md`, `GROWTH_KIT.md`.

Same architecture in both: Vercel (React + Vite + Tailwind) > Render (Express) > MongoDB Atlas, with Cloudinary, Resend, Web Push and Socket.io.

## Ported
| Area | Promedicoz | MithilaVahan |
|---|---|---|
| Password reset (email link) + admin reset | authController, `generateResetLink` | Batch 1 |
| Session-expired banner, drafts, autosave | `drafts.js`, `useAutoDraft.js`, `profileAutosave.js` | Batch 1, 2 |
| Analytics, WhatsApp button | `Analytics.jsx`, `WhatsAppButton.jsx` | Batch 1 |
| Split-panel auth, For-drivers, How-it-works | `AuthLayout`, `ForDoctors`, `HowItWorks` | Batch 2 |
| Needs help screen (rules list) | `utils/needsHelp.js` | Batch 3 |
| Announcement banner | `announcementController` | Batch 3 |
| LoadingBlock, VerifiedBadge | components | Batch 3 |
| helmet, rate limit, mongo-sanitize, process guards, DB retry | `server.js` | Batch 4 |
| Token invalid after password change | `passwordChangedAt` | Batch 4 |
| healthWatch + uptime workflow | `utils/healthWatch.js`, `uptime.yml` | Batch 4 |
| Nightly encrypted backup + admin card + restore tool | `utils/backup.js` | Batch 4 (needs `BACKUP_KEY` on Render) |
| Prerendered per-page head, JSON-LD, generated sitemap | `scripts/prerender.mjs` | Batch 6 (registry-based, smaller) |
| Account deletion + 90-day anonymization | `accountCleanup.js` | Batch 8 (stricter: password, active-trip check, admin restore) |
| Reminders, payment/review nudges | `journeyReminders`, `paymentFollowUp`, `reviewRequest` | Batch 5 |
| Admin sign-up emails, stuck-trip emails | `signupAlerts.js` | Batch 5 |

## Not ported yet (most valuable first)
1. **More client tests** (a build gate exists now, with SEO tests only).
2. **Admin tools still missing**: user search and a per-user drill-down, an Investigate view for one trip, edit a driver's profile on their behalf. (Trip search, assign, cancel, tidy, test-data cleanup, book for caller and add vehicle are done, Batches 9 and 10.)
3. **Email verification**, `HeaderLangSwitch`.
4. Not applicable: video calls, prescriptions, medical tools, family members.

## Lessons from Promedicoz to apply to new features
- Every state needs a next step, a way back, and someone nudged automatically if it stalls.
- Rules live in one list and are unit-tested without a database.
- Never store passwords or payment details in drafts. Never put rider/driver names on a lock-screen push.
- Notifications never throw into the request path. Background work is deduped with a `...SentAt` field.
- Render free tier sleeps; Promedicoz upgraded to Starter (~$7/month) once real users arrived.
