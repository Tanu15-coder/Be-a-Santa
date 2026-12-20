# Be a Santa

Website + API + PostgreSQL database for donating to children's homes in India through a shared gift card, released ₹10,000 at a time by priority.

```
be-a-santa/
├── public/              ← the website (what visitors see)
│   ├── index.html         page structure and text
│   ├── style.css          colours, fonts, layout
│   └── app.js             website logic: calls the API, draws the queue, forms
├── src/
│   ├── server.js        ← the backend API (Express). Also serves public/
│   └── priority.js      ← the priority rules and the round allocator
├── migrations/          ← database changes, applied in number order
│   └── 001_init.sql       all tables
├── scripts/
│   ├── migrate.js         applies new migrations
│   └── new-migration.js   creates the next migration file
├── test/                ← tests for the priority rules
├── .env.example         ← copy to .env and fill in
└── .vscode/             ← "Run Be a Santa" debug config + suggested extensions
```

---

## 1. One-time setup

**Install**
- [Node.js 20+](https://nodejs.org) (LTS)
- [PostgreSQL 13+](https://www.postgresql.org/download/) — or skip installing and use a free hosted database from [Neon](https://neon.tech) or [Supabase](https://supabase.com); they give you a connection URL.
- [VS Code](https://code.visualstudio.com)

**Create the database** (only if you installed PostgreSQL locally). In a terminal:
```bash
psql -U postgres
CREATE USER santa WITH PASSWORD 'santa';
CREATE DATABASE be_a_santa OWNER santa;
\q
```

**Open the project**
1. Unzip, then in VS Code: *File → Open Folder…* → choose `be-a-santa`.
2. Accept the suggested extensions popup (PostgreSQL viewer, REST client).
3. Open the terminal: *View → Terminal* (Ctrl + `).

```bash
cp .env.example .env      # Windows PowerShell: copy .env.example .env
npm install
npm run migrate           # creates all tables
npm run dev               # starts everything
```

Open **http://localhost:4000**. `npm run dev` restarts the server by itself whenever you save a file in `src/`.

**Make yourself admin:** in `.env`, `ADMIN_EMAIL` is the email that becomes admin. On the website, click *Sign in → Create account* with that email. You'll see an **Admin** section to verify homes and release rounds.

**Try the whole flow locally:**
1. Create a second account (any other email), fill in *Register a home*.
2. Sign in as admin → *Verify* that home. It appears in the priority queue.
3. Donate until the card passes ₹10,000. With `DEV_FAKE_PAYMENTS=true` no real money is taken.
4. Admin → *Release round* (click twice to confirm). See *Gift rounds*.

---

## 2. Changing the website (frontend)

Edit files in `public/`, save, refresh the browser. No build step.

| I want to… | Edit |
|---|---|
| Change text, headings, sections | `public/index.html` |
| Change colours/fonts | `public/style.css` — top of the file: `--red`, `--gold`, `--pine` |
| Change donation amount buttons | `public/app.js` → `const AMTS = [...]` |
| Change how a home card or the queue looks | `public/app.js` → `renderHomes()` / `renderQueue()` |
| Add a field to the register form | `index.html` (the input) + `app.js` (`fields` in the register submit) + backend (section 3) + database (section 4) |

Debugging: press **F12** in the browser → *Console* shows website errors, *Network* shows every API call and its reply.

---

## 3. Changing the backend (API)

All endpoints are in `src/server.js`; the rules are in `src/priority.js`.

| I want to… | Edit |
|---|---|
| Change the ₹10,000 threshold | `.env` → `GIFT_THRESHOLD` (no code change) |
| Change priority weights (e.g. urgency counts more) | `src/priority.js` → the `parts` object. Mirror the change in `public/app.js` text if you describe it there |
| Change how a round's money is split | `src/priority.js` → `allocate()` |
| Add an endpoint | `src/server.js`, e.g. `app.get('/api/stats', wrap(async (req, res) => { ... }))` |
| Admin-only endpoint | add `auth('admin')` before `wrap(...)` |

After changing `priority.js`, run `npm test`, and add a test in `test/priority.test.js` for your new rule.

**Debugging the backend:** *Run and Debug* panel (Ctrl+Shift+D) → **Run Be a Santa** → click left of a line number in `server.js` to set a breakpoint. Stop `npm run dev` first so the ports don't clash.

---

## 4. Changing the database

**Never edit `001_init.sql` after it has run.** Every change is a new numbered file, so your laptop, a teammate's and the live server all end up identical.

```bash
npm run migration:new add_donor_phone
# → creates migrations/002_add_donor_phone.sql, open it and write the SQL:
#   ALTER TABLE donations ADD COLUMN donor_phone TEXT;
npm run migrate
```

`npm run migrate` only applies files it hasn't applied before (it keeps a list in the `schema_migrations` table). Each file runs in a transaction: if it fails, nothing from that file is applied.

**Example — adding "phone" to donations end to end:**
1. Migration: `ALTER TABLE donations ADD COLUMN donor_phone TEXT;` → `npm run migrate`
2. Backend `src/server.js`, in `POST /api/donations`: add `donor_phone` to the `INSERT` and `req.body.phone` to its values.
3. Website `public/index.html`: add `<input id="dPhone">`; `public/app.js`: add `phone: $('dPhone').value` to `body` in the donate handler.

**Looking at the data:** with the PostgreSQL extension in VS Code, add a connection using your `DATABASE_URL` and browse tables. Or: `psql "$DATABASE_URL"` then e.g. `SELECT name, status, last_round FROM organizations;`

**Tables:** `users`, `organizations`, `needs`, `media`, `gift_card` (one row: the balance), `donations`, `rounds`, `allocations` (which need each round paid).

---

## 5. Going live

1. **Payments:** create a [Razorpay](https://razorpay.com) account, put `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` in `.env`, add a webhook for `payment.captured` pointing to `https://YOUR-DOMAIN/api/payments/webhook`, put its secret in `RAZORPAY_WEBHOOK_SECRET`, and set `DEV_FAKE_PAYMENTS=false`. The card is only credited by that webhook after the payment is confirmed.
2. **Claude story scoring:** add `ANTHROPIC_API_KEY` (from console.anthropic.com). The *Ask Claude* admin button then works.
3. **Hosting:** Render, Railway or a small VPS run `npm start`; use a managed PostgreSQL (Neon/Supabase/Render). Run `npm run migrate` on every deploy.
4. **Uploads** are saved in `uploads/` on disk. Most hosts wipe that on redeploy, so move them to S3 / Cloudflare R2 before launch.
5. Verify each home's JJ Act / CCI registration before marking it verified, and ask homes not to post photos that identify children.
6. For 80G tax receipts, the receiving entity must be 80G-registered. Check with a CA.

## Priority rules (summary)

1. Homes with any unpaid **basic** need rank above homes with only **extras** left.
2. Inside each group, a 0–100 score: missed rounds (+10 each, up to 40; 0 if the home received last round), unpaid basic ₹ per child (up to 20), number of children (up to 10), urgency 1–5 (up to 15), photos/videos (up to 5), Claude's 0–10 hardship reading (up to 10).
3. A round pays **basic items across the whole queue first**, then extras with what's left.
