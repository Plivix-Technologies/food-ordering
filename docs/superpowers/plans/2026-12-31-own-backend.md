# Own Backend and Panels Implementation Plan

> Executed natively in the building session (superpowers:executing-plans).

**Goal:** Replace Payload with our own code: website, restaurant CMS, admin, orders desk.
**Architecture:** One Next.js app. Drizzle on PostgreSQL; Better Auth for logins with two
instances (cookie prefixes `staff` and `partner`) so staff and restaurant sign-ins never replace
each other. Every write is a server action that checks the session itself.
**Spec:** docs/superpowers/specs/2026-12-31-own-backend-design.md

## Global Constraints
- Money is whole pence (integer), shown as GBP. Time zone Europe/London. UK phone and postcode.
- Cash on delivery only. No public sign-up. All text in English. Font in panels: Onest.
- A restaurant login can read and change only its own restaurant's rows.

## Review Focus
- A restaurant sends another restaurant's dish or category id: nothing changes.
- Price typed as "4.5", "£4.50", "-1", "abc": correct pence or a clear error.
- Upload that is not really a picture, or very large: refused.
- Phone or postcode written with spaces, +44 or lower case: accepted and normalised.
- Signing in to one panel while signed in to another: both stay signed in.

## Tasks
1. Foundation: `src/db/{schema,index}.ts`, `src/lib/{auth,money,order,hours}.ts` (tests in
   `money.test.ts`, `order.test.ts`), seed, website ported to `src/lib/data.ts`, Payload removed.
2. Restaurant CMS `/partner`: panel shell, sign in, home, orders and receipt, menu
   (categories, dishes, pictures, sold out), profile and hours.
3. Admin `/admin`: restaurants and their logins, commission, cuisines, website content, staff.
4. Orders desk `/orders`: all orders, status, phone order, commission, payouts.
5. Docker and switch over from `foundation`.
