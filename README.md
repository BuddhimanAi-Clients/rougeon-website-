# ROGUEON Website

Customer storefront for the ROGUEON store. Shoppers can browse and buy as a
guest or with an account.

Part of the ROGUEON system. The API, database and full documentation live in
the backend repository (`rougeon-backend-`, see its `README.md`, `docs/web.md`
and `docs/`). The other apps are the Admin panel (`rogueon-admin`) and the POS
(`rougeon-pos`).

## Stack

Next.js 16 (App Router) with React 19 and TypeScript, TanStack Query, Better
Auth client, React Hook Form + Zod, Sonner toasts, lucide-react icons, Oxlint.
Package manager: pnpm.

Shop pages (home, `/shop`, `/products/[slug]`) are rendered on the server with
their own title, description, canonical link, link-preview tags and
structured data, and refreshed every five minutes. The bag, checkout, payment,
orders, account and sign-in pages run in the browser and are marked `noindex`.

## Setup

```bash
cp .env.example .env      # NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SITE_URL
pnpm install
pnpm dev
```

The backend must be running, and this app's origin must be listed in the
backend's `CORS_ORIGINS`. Requests send cookies: the backend identifies guests
by an HTTP-only guest-session cookie, so the same browser keeps its cart and
can see its orders.

## Commands

```bash
pnpm dev        # dev server on http://localhost:5173
pnpm build      # production build (.next/)
pnpm start      # serve the build on port 5173
pnpm typecheck  # tsc --noEmit
pnpm lint       # oxlint
```

Deployed on Vercel as a Next.js project. Set `NEXT_PUBLIC_API_URL` and
`NEXT_PUBLIC_SITE_URL` there; `INTERNAL_API_URL` is optional.

`src/lib/tracking.ts` counts visits for Admin → Ad visits and feeds the Meta Pixel
(`NEXT_PUBLIC_META_PIXEL_ID`). The Pixel runs only on `NEXT_PUBLIC_SITE_URL` over
https, and never on account, sign-in, order or payment pages.

`/meta-catalog.csv` is the product list Meta reads for our ads; edit the products in
`src/app/meta-catalog.csv/route.ts`.

## Pages

| Path | Page |
|---|---|
| `/` | home: hero video, category tiles, new arrivals (8 newest, narrowed in place by category, with a "View all" link), campaign photos. While an offer runs, its banner with the products swiping past replaces the hero, with "Shop by discount" right below |
| `/sale`, `/new` | the home page under short links for our Instagram messages: `/sale` while an offer runs, `/new` after it. Visits are counted as campaigns `dm-winback-sale` and `dm-winback` (`CAMPAIGN_LINKS` in `lib/tracking.ts`) |
| `/shop` | catalogue with category filter, more products load while scrolling; cards show a dot per colour, and a tapped dot opens the product on that colour (`/products/[slug]?colour=`); `/shop?onSale=true` is the sale page, `&discount=50` narrows it to 50% off |
| `/products/:slug` | product page, photo gallery that follows the chosen colour |
| `/cart` | bag |
| `/checkout` | delivery details, Nepal Can Move delivery area, home delivery or branch collection, QR or cash on delivery |
| `/payment/:orderId` | QR, amount due, payment screenshot upload |
| `/orders`, `/orders/:orderId` | order history and detail (account, or the same guest browser) |
| `/account` | profile, membership tier and spend, saved addresses, wishlist |
| `/auth/sign-in`, `/auth/sign-up`, `/auth/reset-password` | accounts |

## SEO

- `src/app/sitemap.ts` → `/sitemap.xml`: home, shop, every category and active product (with its photo).
- `src/app/robots.ts` → `/robots.txt`: blocks bag, checkout, payment, orders, account and sign-in pages.
- Product pages carry `ProductGroup` structured data (one offer per size/colour with NPR price and stock) and breadcrumbs; the layout carries the store (`ClothingStore`) and site search.
- Unknown products return a real 404. Search results and unknown categories are `noindex`.

## Layout

```text
src/
├── app/               Next.js routes: page.tsx per URL, layout.tsx, robots.ts, sitemap.ts
├── views/             page components (client), one per page
├── components/        StoreLayout, StoreHeader, StoreFooter, ProductCard, ProductGallery, CategoryTiles, DeliveryAreaSelect, SaleBanner, SaleCountdown, Price, seo/JsonLd
├── hooks/             useCart, useDelivery (delivery areas and quotes), useSales (live sales, countdown, refresh when a sale starts or ends)
├── lib/               api.ts (browser fetch), server-api.ts (server-side catalogue fetch), router.tsx (navigation helpers), site.ts (site URL, store details), auth-client.ts
└── types/             catalog.ts, commerce.ts
public/media/          hero video and campaign photos
public/og/             link-preview images; while an offer is live `/share/offer` draws one from it (`lib/share-offer.ts`)
```

## Seasonal themes

An admin picks the theme in the admin panel. `layout.tsx` reads it on the server and sets `data-season` on `<html>`, so its colours are in the first paint (pages refresh within a minute); `SeasonalTheme` then follows the live setting. Christmas turns every page red: headings stay black and small text turns white, with white panels resetting their own colours in `seasonal.css`. A new white panel must be added to those lists. Preview any theme with `?theme=christmas`, and stop with `?theme=off`.

## Dropdowns

Use `components/Select.tsx` instead of `<select>`: it takes `<option>` children and the same `value`/`onChange`,
and opens a store-style list (a bottom sheet on phones) instead of the phone's built-in picker.
