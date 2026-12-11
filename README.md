# Watan Grill: menu et commande en ligne (Amiens)

Website for Watan Grill, Amiens (France, French, €): an animated menu site, online ordering
(delivery and collection) and a dashboard where the restaurant changes prices,
photos and dishes itself and runs incoming orders.

Built with Next.js 16, React 19, Tailwind CSS 4 and Zustand. Data is stored in
Supabase when it is connected, or in a local file during development.

## Run it on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. The dashboard is at `/admin`. The local password is
`1234`. Changes are saved in `.data/db.json`, and uploaded photos in `public/uploads`.

## Put it live (Vercel + Supabase, both free to start)

1. **Supabase**: create a project at https://supabase.com. Open **SQL Editor**,
   paste everything in `supabase/schema.sql` and press **Run**. This creates the
   tables and the `dishes` photo bucket.
2. In Supabase open **Project Settings → API** and copy the **Project URL** and
   the **secret** key (or the legacy **service_role** key). Keep it secret.
3. **Vercel**: import this GitHub repo. Before you deploy, add these under
   **Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | the Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | the service_role key |
   | `ADMIN_PASSWORD` | the password the restaurant signs in with |
   | `SESSION_SECRET` | any long random text (32+ characters) |

4. Deploy. If you add or change variables later, redeploy for them to apply.

Without the Supabase variables the live site still shows the sample menu, but
the dashboard can't save anything and shows a red warning.

## What the restaurant can do in the dashboard

- **Live orders**: new orders appear within 5 seconds, with a sound alert.
  Accept, reject or move them on, and the customer's tracking page updates.
- **Menu**: add, edit or delete dishes; change prices; upload photos; set the
  14 allergens, dietary tags and options (sizes, extras); mark a dish sold out;
  add categories.
- **Hours and delivery**: opening hours, delivery zones by French postcode (80000, 80080, 80090), fees,
  minimum orders, pause new orders.
- **Website text**, **promo codes** and **reports**.

Every change goes live on the website as soon as it is saved.

## How orders stay safe

The server works out every order's price again from the live menu, so a
customer can't change a price in the browser. Promo codes are checked on the
server and never sent to the browser.

## Still to add before real trading

- Card payments with Stripe. Checkout has a placeholder where Stripe goes.
- Order confirmation emails or texts.
- The restaurant's own photos. The current ones are stand-ins from Unsplash.
