# Own backend and three panels (draft, waiting for approval)

## Why
The owner wants no Payload: our own admin, a CMS for every restaurant, a separate orders and
payments desk, and online payment. Live market: United Kingdom.

## Decided by the owner
- Everything is our own code; Payload is removed.
- Card money goes to the agency; it pays restaurants after keeping commission.
- Online payment and cash on delivery. Phone orders are cash on delivery.
- A restaurant's menu changes go live immediately.
- Panel design follows the owner's reference (team.plivix.tech), in our colours.

## Proposed
- Stack: Next.js, PostgreSQL, Drizzle for the database, a maintained library for logins
  (not hand written password handling), Stripe Checkout for cards, pictures on a server volume.
- Admin (/admin): restaurants and their logins, commission, website content, staff.
- Restaurant (/partner): profile, hours, categories, dishes, prices, pictures, sold out,
  confirmed orders, thermal receipt. Sees only its own data.
- Orders desk (/orders): all orders, confirm, cancel with refund, delivered, phone orders,
  payments, commission, amount owed to each restaurant, mark payout done.
- Card order is created only as paid once Stripe's signed webhook says so.
- UK: GBP stored in pence, Europe/London time, UK phone numbers and postcodes.
- The customer website keeps its current design.

## Order of work (branch v2; the live site stays on `foundation` until the switch)
1. Database, logins, roles.  2. Restaurant CMS.  3. Admin.  4. Website on the new data.
5. Orders desk.  6. Stripe and payouts.  7. Switch over.

## Approaches considered
- Keep Payload underneath with our own screens: quicker, recommended first, declined by the owner.
- Own backend (chosen): full control, more code for us to secure and maintain.

## Open
- Business Stripe account and test keys. Inside screens of the design reference.
- Existing demo data is not carried over.

## Update
- Online payment (Stripe) comes later. First version is cash on delivery; the order and money
  records leave room for card payments.

## Design reference (read from the sign-in page styles; inside screens seen: dashboard, list, form)
- Font Onest, radius .75rem (inputs 12px, 44px high), page #f4f3f9, white cards, text #1f1d29,
  muted #6b6880, border #e4e2ee, dark sidebar #2c2163 = primary, accent #ece8ff.
- Our colours (proposed): sidebar #17171c, primary #c81a26, page #f6f5f4, card #fff,
  text #1d1c21, muted #6d6a72, border #e6e3e1, accent #fdeced, success #13865a, warning #b8731d.

## Layout to follow
- Shell: full-height dark sidebar; content in a large rounded light panel inset from it.
- Sidebar: grouped links with icons; inside a section it collapses to an icon rail plus a
  second column of that section's pages.
- Top bar: collapse button, search (Ctrl K), notifications, a primary "+ New" button.
- Dashboard: one large dark summary card, small stat cards, a chart, a side card.
- List: breadcrumb, title with record count, tool buttons, primary "New" button, filter row,
  table in a rounded card, friendly empty state.
- Form: breadcrumb, title with "Not saved" chip, Discard and Save, tabs, two-column cards.
- Not copied: the assistant button and the HR/accounting modules.
