# CAMPI'S PIZZA — Role-Based Pizza Marketplace

## Architecture Overview

- **Frontend**: Next.js 16.5 (App Router, React 19, Tailwind CSS v4) under `src/`. Strictly frontend-only (zero Next.js API routes). Supports Light & Dark mode (`localStorage` key `campis_theme`) with a modern reddish pizzeria UI.
- **Backend**: Express 5 REST API under `server/` running on port `5000` (`server/index.js`).
- **Database**: MongoDB (`campis_pizza`) managed via singleton Mongoose connection (`server/src/config/db.js`) using `globalThis.__campisMongooseCache` for serverless and persistent environments.

## MongoDB Collections (`campis_pizza`)

1. `users`:
   - `_id`, `name`, `email` (unique), `password` (bcrypt hash), `role` (`"user" | "vendor" | "admin"`, legacy `"customer"` normalized to `"user"`), `premium` / `isPremium` (boolean, default `false`), `image` (ImgBB URL), `phone`, `address`, `premiumActivatedAt`, `createdAt`, `updatedAt`.
2. `pizzas`:
   - `_id`, `name`, `description`, `price`, `category` (`Classic Pizzas`, `Vegetarian Pizzas`, `Meat Lovers`, `Specialty Gourmet`, `Sides & Appetizers`, `Beverages & Desserts`), `image`, `address`, `vendorId`, `vendorName`, `vendorEmail`, `status` (`"pending" | "approved" | "rejected"`), `rejectionReason`, `reviewedBy`, `reviewedAt`, `isAvailable`, `createdAt`, `updatedAt`.
3. `orders`:
   - `_id`, `customerId`, `customerName`, `customerEmail`, `vendorId`, `vendorIds`, `items` (server-verified `price`, `quantity`, `lineTotal`), `totalAmount` (computed strictly on Express from `pizzas.price`), `deliveryAddress`, `phone`, `notes`, `status` (`"pending" | "accepted" | "cancelled" | "completed"`), `paymentMode` (`"pay_on_delivery" | "demo"`), `paymentStatus` (`"unpaid" | "demo_paid"`), `isDemoPayment`, `createdAt`, `updatedAt`.
4. `payments`:
   - `_id`, `userId`, `email`, `sessionId` (unique), `paymentIntentId`, `priceId`, `amount`, `amountCents`, `currency`, `status` (`"paid"`), `purpose` (`"vendor_premium"`), `createdAt`, `verifiedAt`.

## Express API Endpoints

- **Auth**:
  - `POST /api/auth/register` — Public registration (`user` or `vendor` only)
  - `POST /api/auth/login` — Email/password JWT login
  - `GET /api/auth/me` — Authenticated profile
  - `PATCH /api/auth/profile` — Update own name, phone, address, image
- **Upload (ImgBB)**:
  - `POST /api/upload/image` — Multipart (`image` field, max 5 MB, MIME + magic-byte validation) -> ImgBB
- **Pizzas**:
  - `GET /api/pizzas` — Public `approved` pizzas (supports `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`)
  - `GET /api/pizzas/:id` — Approved pizza detail (owning vendor/admin can preview non-approved)
  - `GET /api/pizzas/vendor/mine` — Vendor's own pizzas
  - `POST /api/pizzas` — Create pizza (`vendor` requires `premium: true`, defaults `status: "pending"`)
  - `PATCH /api/pizzas/:id` — Edit own pizza (vendor edit resets `status: "pending"`)
  - `DELETE /api/pizzas/:id` — Delete own pizza
  - `GET /api/pizzas/admin/all` — Admin list all pizzas with filters
  - `PATCH /api/pizzas/:id/status` — Admin approve/reject pizza
- **Orders**:
  - `POST /api/orders` — Create order for `approved` pizzas (backend-calculated prices)
  - `GET /api/orders/mine` — Customer's own orders
  - `GET /api/orders/vendor` — Vendor's incoming orders
  - `PATCH /api/orders/:id/status` — Customer cancel (`pending`), Vendor accept/complete/cancel, Admin override
  - `POST /api/orders/:id/demo-pay` — Clearly labeled Demo Payment test action (no Stripe)
- **Stripe Vendor Premium (No Webhooks)**:
  - `GET /api/stripe/config` — Public safe price display info from `STRIPE_PRICE_ID`
  - `POST /api/stripe/create-checkout-session` — Vendor-only (`!premium`), creates one-time Checkout Session using `STRIPE_PRICE_ID`
  - `POST /api/stripe/verify-payment` — Vendor-only, idempotent server-side verification via Stripe API; sets `premium: true` & writes `payments`
- **Admin**:
  - `GET /api/admin/overview`, `GET /api/admin/users`, `GET /api/admin/users/:id`, `GET /api/admin/orders`, `GET /api/admin/payments`

## Environment Variables

- **Frontend (`.env.local` in project root)**:
  - `NEXT_PUBLIC_API_URL=http://localhost:5000`
- **Backend (`server/.env`)**:
  - `PORT=5000`
  - `CLIENT_URL=http://localhost:3000`
  - `MONGODB_URI=...`
  - `MONGODB_DB_NAME=campis_pizza`
  - `JWT_SECRET=...`
  - `JWT_EXPIRES_IN=7d`
  - `STRIPE_SECRET_KEY=sk_test_...`
  - `STRIPE_PRICE_ID=price_...` (One-time Stripe Price ID for Vendor Premium)
  - `IMGBB_API_KEY=...`

## Promoting a User to Admin in MongoDB

1. Register a regular account via `/login?mode=register`.
2. In MongoDB Compass or `mongosh` connected to database `campis_pizza`, run:
   ```js
   db.users.updateOne(
     { email: "your-admin-email@example.com" },
     { $set: { role: "admin", updatedAt: new Date() } }
   )
   ```
3. Log out and sign back in to refresh your role in the client session.
