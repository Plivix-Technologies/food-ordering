# food-ordering

Online ordering for an agency that takes food orders for restaurants. Next.js, Payload CMS and PostgreSQL.

## Run it on your computer

You need Node.js 22.23 or newer, pnpm and PostgreSQL.

1. Create an empty database, for example `createdb food`.
2. Copy `.env.example` to `.env` and fill in the database address and a long random secret.
3. `pnpm install`
4. `pnpm migrate` creates the tables.
5. `pnpm seed` adds three demo restaurants (optional).
6. `pnpm dev`, then open http://localhost:3000

The admin panel is at http://localhost:3000/admin. The first account created there becomes the admin, so create it before anyone else can reach the site.

## What is managed from the admin panel

Restaurants, menu categories, menu items with prices and pictures, cuisines, home page text and banner, staff accounts.

## Not built yet

Checkout and saving orders, agency order screen and call orders, restaurant screen with receipt printing, commission reports, dish sizes and extras.

## Before going live

Delete the demo restaurants. Uploaded pictures are stored in the `media/` folder, so the server needs a disk that is kept between deployments (or cloud storage, to be added).

## Deploy with Docker

`docker-compose.yml` runs the website and its database. Point a domain at the `app` service on port 3000. The database password and Payload secret are generated on the first start and kept in the `secrets` volume, so back that volume up together with `pgdata` and `media`.

Open `/admin` right after the first deploy and create the admin account: until then, whoever gets there first can create it.

## Order desk

Staff (admin or order agent) open `/agency` to confirm, cancel and close orders and to enter phone orders.

## Restaurant screen

Create a user with the role Restaurant and pick its restaurant. It signs in at `/partner`, sees only its own confirmed orders and prints thermal receipts.
