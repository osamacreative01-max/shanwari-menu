# Ember & Oak: restaurant menu and online ordering (sample)

A sample website for a UK restaurant: an animated menu site, online ordering
(delivery and collection) and a dashboard the restaurant uses to edit the menu
and run orders.

Built with Next.js 16, React 19, Tailwind CSS 4 and Zustand.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. The dashboard is at `/admin` (sample PIN `1234`).

## What's in the sample

- **Website**: hero slider with moving dishes and garnish, menu with filters for
  dietary needs and allergens, dish pop-up with sizes and extras, basket.
- **Checkout**: UK postcode check against delivery zones, minimum order,
  delivery fee, time slots, promo codes, tips, VAT shown, allergy note,
  consent boxes.
- **Order tracking**: updates live when the kitchen moves the order on.
- **Dashboard**: live orders with sound alerts, menu editor (photos, prices,
  VAT, 14 allergens, options, sold-out switch), opening hours, delivery zones,
  website text, promo codes, reports.

## Sample limits

Data is stored in the browser (localStorage), so each browser has its own copy
and payments are not taken. The live version moves the data to Supabase and
takes payments through Stripe.

Photos are stand-ins from Unsplash and will be replaced with the restaurant's own.
