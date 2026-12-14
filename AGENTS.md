<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## CAMPI'S PIZZA Project Rules

- **Architecture**: Next.js 16 (`src/`) is strictly **Frontend ONLY**. NEVER create `src/app/api/**`, `pages/api/**`, or Route Handlers in Next.js. All backend routes live in the Express server (`server/`).
- **Database**: MongoDB Atlas database `campis_pizza` connected via singleton `server/src/config/db.js` (`globalThis.__campisMongooseCache`). Never close connections per request.
- **Roles**: `user`, `vendor`, `admin` (legacy `"customer"` documents normalize to `"user"`). Public signup allows ONLY `user` or `vendor` — NEVER `admin`. Admin promotion must be done directly in MongoDB.
- **Stripe (NO WEBHOOKS)**: Vendor Premium uses one-time Stripe Checkout (`POST /api/stripe/create-checkout-session`) and idempotent server-side verification (`POST /api/stripe/verify-payment`). Never add webhook routes or trust frontend `premium` status. Customer orders do NOT use real Stripe charges.
- **Secrets & ImgBB**: Keep `STRIPE_SECRET_KEY`, `IMGBB_API_KEY`, `JWT_SECRET`, and `MONGODB_URI` strictly inside `server/.env`. Profile/pizza uploads go through Express `POST /api/upload/image`.
- **Next.js 16 Dynamic Params**: Resolve dynamic route `params` once via `await params` in Server Component wrappers (such as `src/app/product/[id]/page.jsx`) or `use(params)` once — never `use(use(params))`.
