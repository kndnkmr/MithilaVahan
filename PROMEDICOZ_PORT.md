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

## Not ported yet (most valuable first)
1. **Automatic reminders and nudges** (`journeyReminders`, `paymentFollowUp`, `appointmentReminder`, `reviewRequest`). For trips: remind rider and driver before a scheduled pickup, nudge a driver who has not started, ask for a rating after completion, nudge unconfirmed payments.
2. **Admin sign-up emails** (`signupAlerts.js`): email on each new driver, and a daily list of new riders.
3. **SEO prerender** (`client/scripts/prerender.mjs`, `seoText`, `StructuredData`): static HTML per page so Google sees blog and route pages without running JavaScript. MithilaVahan is a client-rendered SPA today.
4. **Client tests** and a build gate (`npm test` before build). MithilaVahan has server tests only.
5. **Account deletion with 90-day retention** (`accountCleanup.js`), a privacy promise.
6. **Admin tools**: Help-patient equivalent (book on behalf of a rider), user search/drill-down, Investigate, Tidy old.
7. **Email verification**, `HeaderLangSwitch`, `AnnouncementBanner` is done.
8. Not applicable: video calls, prescriptions, medical tools, family members.

## Lessons from Promedicoz to apply to new features
- Every state needs a next step, a way back, and someone nudged automatically if it stalls.
- Rules live in one list and are unit-tested without a database.
- Never store passwords or payment details in drafts. Never put rider/driver names on a lock-screen push.
- Notifications never throw into the request path. Background work is deduped with a `...SentAt` field.
- Render free tier sleeps; Promedicoz upgraded to Starter (~$7/month) once real users arrived.
