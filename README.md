# ROGUEON Website

Customer storefront for the ROGUEON store. Shoppers can browse and buy as a
guest or with an account.

Part of the ROGUEON system. The API, database and full documentation live in
the backend repository (`rougeon-backend-`, see its `README.md`, `docs/web.md`
and `docs/`). The other apps are the Admin panel (`rogueon-admin`) and the POS
(`rougeon-pos`).

## Stack

React 19, TypeScript, Vite, React Router, TanStack Query, Better Auth client,
React Hook Form + Zod, Sonner toasts, lucide-react icons, Oxlint. Package
manager: pnpm.

## Setup

```bash
cp .env.example .env      # VITE_API_URL=http://localhost:3000
pnpm install
pnpm dev
```

The backend must be running, and this app's origin must be listed in the
backend's `CORS_ORIGINS`. Requests send cookies: the backend identifies guests
by an HTTP-only guest-session cookie, so the same browser keeps its cart and
can see its orders.

## Commands

```bash
pnpm dev        # dev server
pnpm build      # type-check and build to dist/
pnpm lint       # oxlint
pnpm preview    # serve the build
```

Deployed on Vercel; `vercel.json` rewrites every path to `index.html`.

## Pages

| Path | Page |
|---|---|
| `/` | home: hero video, category tiles, campaign photos |
| `/shop` | catalogue with category filter |
| `/products/:slug` | product page, photo gallery that follows the chosen colour |
| `/cart` | bag |
| `/checkout` | delivery details, Nepal Can Move delivery area, home delivery or branch collection, QR or cash on delivery |
| `/payment/:orderId` | QR, amount due, payment screenshot upload |
| `/orders`, `/orders/:orderId` | order history and detail (account, or the same guest browser) |
| `/account` | profile, membership tier and spend, saved addresses, wishlist |
| `/auth/sign-in`, `/auth/sign-up`, `/auth/reset-password` | accounts |

## Layout

```text
src/
├── App.tsx            routes
├── components/        StoreLayout, StoreHeader, StoreFooter, ProductCard, ProductGallery, CategoryTiles, DeliveryAreaSelect
├── hooks/             useCart, useDelivery (delivery areas and quotes), usePageTitle
├── pages/             one file per page
├── lib/               api.ts (fetch wrapper), auth-client.ts
├── types/             catalog.ts, commerce.ts
└── assets/            hero video and campaign photos
public/og/             link-preview images
```
