# food-ordering

Online ordering for an agency that takes food orders for restaurants. Next.js and PostgreSQL.

## Screens

- `/` the website
- `/admin` restaurants, their logins, commission, cuisines, website content, staff
- `/orders` order desk: all orders, confirm, cancel, delivered, phone orders
- Customers choose delivery or collection. Collection has no delivery fee, minimum or address; each restaurant can switch it off
- `/partner` each restaurant's own menu, hours, orders and receipts
- Dishes can have sizes, extras and allergens; a restaurant can run a percentage offer
- Customers can ask for a later time today, order again, and review a delivered order (the agency can hide reviews)
- Sales reports for the agency (`/admin/reports`) and for each restaurant (`/partner/reports`)

## Run it on your computer

You need Node.js 22.23 or newer, pnpm and PostgreSQL.

1. Create an empty database, for example `createdb food`.
2. Copy `.env.example` to `.env` and fill it in.
3. `pnpm install`
4. `pnpm migrate` creates the tables.
5. `pnpm demo` adds dummy restaurants, menus and orders; `pnpm demo --remove` takes them away again.
6. `ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... pnpm first-admin` makes the first admin.
7. `pnpm dev`, then open http://localhost:3000

## Deploy with Docker

`docker-compose.yml` runs the website and its database. Point a domain at the `app` service on port 3000. Set `APP_URL` to the site's address. The database password and login secret are generated on the first start and kept in the `secrets` volume, so back that volume up together with `pgdata2` and `media2`.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10 characters or more) in the server's environment to create the first admin. They are ignored once an admin exists and can then be removed.

## Not built yet

Online payment, payment and commission accounting.

## Before going live

Delete the demo restaurants.
