# Be a Santa

A donation portal for India: an NGO posts one priced need, a donor funds it, and a photo proves it arrived.
Entry for Winter Hacks. We submit by 10:30 PM IST on Sunday 20 December 2026. Features freeze at 6:30 PM.

**Today is the core loop only:** sign-up, NGO approval, posting, feed, giving, release, Santa Fund payout, delivery proof. Not being
built: the 26th close, org certificates, the Textract bill check and the proof-overdue block.

Read the relevant part of these before building a feature:

- `docs/product.md`: what the product does and every product rule
- `docs/tech.md`: AWS services, data model, Lambda functions, scope and build order

## Stack

React 18, TypeScript and Vite. AWS Amplify Gen 2 (Cognito, AppSync through Amplify Data, DynamoDB, S3, Lambda)
in `ap-south-1`. Everything is TypeScript.

## Commands

```
npm install
npm run dev          # the site, at http://localhost:5173
npm test             # unit tests
npm run lint
npm run build        # type check and production build; must pass before a PR
npx ampx sandbox     # your own private copy of the backend; writes amplify_outputs.json
```

## Who owns what

| Person | Owns | Folders |
| --- | --- | --- |
| Tanu | Backend and AWS | `amplify/` |
| Man | Public and donor pages, Razorpay | `src/pages/public/`, `src/pages/donor/` |
| Arush | Sign-up, NGO and admin pages, app shell | `src/pages/auth/`, `src/pages/ngo/`, `src/pages/admin/` |
| Sarthak | Video, writeup, testing | `docs/` |

**Only edit files in your own folder unless told otherwise.** Never edit `amplify/` for a frontend task: ask Tanu in
`#backend`. Say so in Discord before adding or changing anything shared (`src/components/`, `src/layout/`,
`src/auth/`, `src/lib/`, `src/types/`, `src/index.css`).

## How the frontend fits together

- **Adding a page:** default-export an array of routes from `src/pages/<your folder>/routes.tsx`. `src/App.tsx` finds it
  by itself, so don't edit `App.tsx`. Wrap pages that need a login in `<RequireRole roles={["NGO"]}>`.
- **Paths the navigation links to:** `/`, `/wishes`, `/ngos`, `/leaderboard`, `/santa-fund`, `/me` (Man);
  `/login`, `/signup`, `/ngo`, `/admin` (Arush).
- **Data:** the auth, NGO and admin pages call `backend` from `src/lib/backend`, never Amplify directly. It uses
  AWS when `amplify_outputs.json` exists, and the sample data in `src/mocks/` when it doesn't.
- **Shared pieces:** check `src/components/ui.tsx` (Field, FilePicker, StatusPill, Ribbon, Notice) and the colour
  variables in `src/index.css` before writing new ones.

## Rules that are easy to get wrong

- **Money is whole paise**, as integers (₹1 = 100), and field names end in `Paise`. Use `formatRupees` and `parseRupees`.
- **Money and entry status change only in Lambda.** The browser never writes them.
- **Entry statuses, spelled exactly:** `Open`, `PartlyFunded`, `Funded`, `Ordered`, `Delivered`, `Closed`, `Flagged`,
  `Cancelled`.
- **Limits:** 3 open demands per NGO, ₹50,000 per demand, ₹5,000 per wish. Photos and bills 4 MB, videos 30 MB.
- **"Today"** comes from `FundState.simulatedToday` when it is set. Dates are in India time.
- **Beneficiaries** appear by first name, age group and story only. Use made-up names unless the NGO has agreed.
- **The schema is the contract.** Field names never change silently.

## Git

- Branch off the latest `main`, named by role and feature: `a/schema`, `b/wish-feed`, `c/ngo-register`.
- One feature per PR, merged every hour or two, squash merge. `main` must always deploy.
- Read the diff before every commit. Never commit secrets, demo passwords or `amplify_outputs.json`.
