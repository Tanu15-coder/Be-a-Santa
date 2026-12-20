# Be a Santa: Product Blueprint

Dec 19, 2026 · @Himanshu

## Summary

Be a Santa is a donation portal for India, starting in Jaipur and Karauli (Rajasthan), that lets anyone fund a specific, verified need of an NGO, an orphanage or one person in their care, and see proof that the gift arrived. It is our Winter Hacks entry, built by 3 people in 4 days, with a Christmas theme: “Be a Santa for someone”.

**Purpose:** make giving accessible, organized and trustworthy, so help reaches people who genuinely need it, especially in winter.

**Fee and language:** the platform takes a 0% fee, so every rupee goes to the need. The prototype is in English; Hindi is a future version.

**Problems it solves**

- **Donors don’t trust where money goes.** Every rupee is tied to a priced item with a quote up front and photo or video proof after delivery.
- **Small donors feel their gift is too small.** ₹500 can complete one child’s wish instead of disappearing into a big NGO’s account.
- **Popular NGOs get most of the money.** The Santa Fund sends undirected money to the NGOs whose needs are least met.
- **Needs are vague.** NGOs post at most 3 concrete, priced demands at a time, so donors see exactly what is missing.
- **Companies need proof for CSR.** Organization donors get a receipt, a certificate and a Santa Partner badge, backed by delivery proof.

**Scope boundary:** this document defines what the product is and does. How it is built (architecture, technology, AWS) belongs to the system design phase.

## Users and their needs

The portal has four user types. Everyone signs up; there are no guest donations.

| User | Who they are | What they need from us | Sign-up |
| --- | --- | --- | --- |
| Individual donor | Anyone in India who wants to give, often ₹500 to ₹5,000 | Find a need that moves them, give any amount, see proof it arrived | Name and email |
| Organization donor | Companies, colleges, offices, groups giving together | Give larger amounts, get a receipt, a certificate and a Santa Partner badge for CSR and goodwill | Organization name, contact person, email, type |
| NGO or orphanage | Registered organizations caring for children, elderly or homeless people | Post priced demands and individual wishes, receive funds, show proof, build credibility | Details, registration documents, beneficiary counts by group, intro photos or video, 80G status if any; admin approval required |
| Admin | Our team (all four members) | Approve NGOs, review flagged proof, run the monthly cycle, handle disputes | Internal |

**Beneficiaries** (the children or people in an NGO’s care) do not have accounts. Their NGO posts on their behalf, with consent, showing first name, age group and story only. Gifts always go to the NGO’s address, never a beneficiary’s home.

**Third-party requesters** (someone posting for a person with no NGO) are a future version, shown only in the demo video.

## Ways to ask and ways to give

Needs come in two kinds of entries, and money comes in three ways.

**Entries (posted by approved NGOs only)**

| Entry | What it is | Example | Limits |
| --- | --- | --- | --- |
| NGO demand | A need for the whole organization, one item per demand | 60 blankets for all residents | Max 3 open demands per NGO; max ₹50,000 per demand |
| Individual wish | One beneficiary’s specific need or aspiration | Riya, 11, wants a science kit because she loves experiments | Max ₹5,000 per wish; photo or video optional (earns a Story badge) |

**Three ways to give**

1. **Fulfil a wish (Be a Santa):** the donor picks an individual wish and gives the full amount or part of it.
2. **Give to an NGO:** the donor picks an NGO and one of its open demands, and gives any amount toward it.
3. **Give to the Santa Fund:** the donor gives without choosing. The fund pays out daily down the NGO leaderboard, and on the 26th carries any leftover into next month.

All three accept any amount. A donation is always tied to an entry or to the Santa Fund, never to an NGO in general.

## Rules: proof, limits and timing

Every rupee is tied to a priced item, released on a fixed schedule, and closed with matching proof.

**Price proof, before any money is given**

- Every demand and wish names one item, its quantity and its unit price. Amount asked = quantity × unit price.
- Online item: the product link and its MRP.
- Offline item: the MRP and a bill or quotation from the shop.
- Admins can reject an entry whose price or link does not check out.

**When money is released to the NGO**

| Money source | Released to the NGO when | NGO must order within | Delivery proof due |
| --- | --- | --- | --- |
| Gifts to an individual wish | The day the wish is fully funded | 3 days | 15 days after release |
| Gifts to an NGO demand | The day the demand is fully funded | 3 days | 15 days after release |
| Santa Fund | The day the daily payout completes the demand | 3 days | 15 days after release |

The NGO buys every item itself, for both kinds of entry.

**Delivery proof**

- A photo or video of the delivered item, within the size limits we set.
- It must show the same product that was quoted. A mismatch is flagged for admin review.
- The donor is notified and can see the proof on their dashboard.

**Missing or mismatched proof**

- The NGO cannot post new demands or wishes until an admin reviews the case.
- A public “Proof overdue” tag shows on its profile until it is resolved.

**Unfinished wishes**

- A wish not fully funded by the next 26th stays open. Each of its donors is notified and chooses to keep their money on that wish or move it to the Santa Fund.
- Donors who don’t answer keep their gift on the wish. There are no refunds to a donor’s bank account.

**Price changes and cancellations**

- If an item costs more when the NGO orders it, the NGO covers the difference or submits a new quote for admin approval. It cannot change the item without approval.
- If an NGO cancels an entry, or is suspended, money already given to that entry moves to the Santa Fund and its donors are notified.

**Entry status, in order:** Open → Partly funded → Fully funded → Ordered → Delivered (proof uploaded) → Closed. Flagged is a side state when proof is missing or mismatched.

## Leaderboards and the Santa Fund

There are two public leaderboards: the NGO leaderboard decides where Santa Fund money goes, and the wish leaderboard decides the order of the wish feed.

### NGO leaderboard

Every open NGO demand gets a score out of 100. The least-served NGOs come first, cheaper demands break near-ties, and waiting time stops anything from being stuck forever.

```latex
\text{Score} = 50 \cdot N + 30 \cdot A + 20 \cdot W
```

| Factor | Weight | Meaning | Value from 0 to 1 |
| --- | --- | --- | --- |
| Neglect (N) | 50 | How little of the NGO’s list is done | 1 − share of the NGO’s demands this season that are completed |
| Affordability (A) | 30 | How cheap the demand is to finish | 1 − amount remaining ÷ largest amount remaining among open demands |
| Waiting (W) | 20 | How long the demand has been open | Days open ÷ 30, capped at 1 |

**Why these weights:** they follow the Analytic Hierarchy Process (AHP), a standard method for weighting criteria from pairwise judgements. Neglect matters about 2× as much as affordability, and affordability about 1.5× as much as waiting, which gives roughly 55 / 27 / 18, rounded to 50 / 30 / 20. The waiting factor is the classic “aging” fix that stops small jobs from starving big ones. Weights will be tuned on 2 to 3 months of sample data, checking demands completed, NGOs reached and the longest wait.

**Santa Fund allocation**

1. **Daily payout:** once a day, rank all open NGO demands by score.
2. From the top, fully fund one demand at a time. Skip any demand the fund can’t cover and try the next, so as many NGOs as possible get at least one demand done. Because every demand is checked, any demand the fund can afford gets funded, the cheapest included.
3. A funded demand is released to its NGO that day. The fund never part-pays a demand.
4. **26th close:** whatever is left (₹50, ₹500 or ₹5,000) is too small for any open demand. It is recorded as the month’s leftover and carried into the next month’s Santa Fund.
5. Skipped demands keep rising through their waiting score. The ₹50,000 cap per demand limits how long a large demand can be skipped; tuning on sample data checks this.

**Worked example: the fund holds ₹15,000**

| Demand | NGO progress | Needs | Waited | Score | Result |
| --- | --- | --- | --- | --- | --- |
| B: pillows | 0 of 2 done | ₹4,000 | 2 days | 71 | Funded, ₹11,000 left |
| A: blankets | 0 of 3 done | ₹12,000 | 10 days | 57 | Skipped, too large |
| C: shoes | 2 of 3 done | ₹2,000 | 20 days | 55 | Funded, ₹9,000 waits for the next payout or carries over on the 26th |

### Wish leaderboard

The wish feed shows wishes closest to completion first, measured by amount still remaining, with a waiting boost so new and large wishes are not buried. Starting weights, to tune on sample data:

```latex
\text{Wish score} = 70 \cdot (1 - \text{remaining} \div 5000) + 20 \cdot W + 10 \cdot \text{Story}
```

W is days open ÷ 30, capped at 1, as above. Story is 1 when the wish has a photo or video, otherwise 0. The wish leaderboard only orders the feed; it never moves money.

### NGO categories

NGOs are tagged by type (orphanage, old-age home, homeless shelter, general NGO) so donors can filter. The Santa Fund ranks all of them together on the same score.

## Features by user

**Everyone**

- Sign up and log in; choose a role at sign-up.
- Public pages: home, wish feed, NGO directory, both leaderboards, Santa Fund page showing the current balance and last month’s allocation.
- Notifications for every status change that concerns them.

**Individual donor**

- Wish feed with filters (age group, item type, amount remaining, city, Story badge).
- NGO directory with filters (type, city, 80G eligible) and NGO profile pages with open demands and past proof.
- Give any amount to a wish, to an NGO demand, or to the Santa Fund.
- Dashboard: every donation, its live status, and the delivery proof once uploaded.
- 26th-of-month choice for unfinished wishes: keep on the wish or move to the Santa Fund.

**Organization donor**

- Everything an individual donor has.
- Receipt for every donation, a downloadable certificate, and a public Santa Partner badge.
- Public organization page totalling what the organization has given and the proof behind it.

**NGO or orphanage**

- Registration form with documents, beneficiary counts by group, intro media and 80G status; waits for admin approval.
- Post up to 3 demands and any number of wishes, each with price proof.
- See funding progress, released money, and order and proof deadlines.
- Upload delivery proof (photo or video) per entry.

**Admin**

- Approval queue for NGO registrations.
- Review queue for entries with doubtful prices and for flagged or overdue proof.
- Review the daily Santa Fund payouts and publish the monthly report, including the leftover carried over on the 26th.
- Suspend an NGO’s posting rights or lift the Proof overdue tag.

## User journeys

**1. Individual donor fulfils a wish (the core demo story)**

1. Priya, a student with ₹800 to spare, opens the site and taps “Be a Santa”.
2. She browses the wish feed and opens Riya’s wish: a ₹1,200 science kit, ₹600 already given, with a short video.
3. She signs up with her email and gives ₹600. The wish becomes Fully funded.
4. The same day, the money is released to Riya’s orphanage. Within 3 days they order the kit; Priya sees “Ordered”.
5. The kit arrives. The orphanage uploads a photo of Riya with it. Priya gets a notification and sees the photo on her dashboard.

**2. Donor gives to a chosen NGO**

1. A donor opens the NGO directory and filters by Karauli and orphanages.
2. On an NGO’s profile, they see 3 open demands with prices, quotes and progress bars, plus past delivery proof.
3. They give ₹2,000 toward “60 blankets”.
4. When the demand is fully funded it is released the same day; the NGO orders within 3 days and uploads proof within 15. The donor is notified at each step.

**3. Donor gives to the Santa Fund**

1. A donor who doesn’t want to choose gives ₹5,000 to the Santa Fund.
2. The fund pays out daily down the NGO leaderboard, and any leftover on the 26th carries into next month. The donor is told which demands the fund completed that month.
3. They receive the proof as each of those demands is delivered.

**4. Organization donor**

1. A company’s CSR lead signs up as an organization.
2. They give ₹50,000 to the Santa Fund and fulfil 10 wishes on behalf of their staff.
3. They download receipts and a certificate, get the Santa Partner badge, and share their public organization page.

**5. NGO onboarding and posting**

1. An orphanage registers with documents, beneficiary counts, photos and 80G status.
2. An admin reviews and approves it, and the NGO’s profile goes live.
3. It posts up to 3 demands and several wishes, each with item, quantity, unit price and a link or bill.
4. As entries are funded, it orders within 3 days and uploads proof within 15 days.
5. If proof is late or mismatched, it is blocked from posting and tagged Proof overdue until an admin clears it.

**6. Unfinished wish on the 26th**

1. A wish is at ₹3,000 of ₹5,000 when the 26th arrives.
2. Each of its donors gets a notification with two choices: keep their gift on the wish, or move it to the Santa Fund.
3. Donors who don’t answer keep their gift on the wish.

**7. Admin monthly cycle**

1. Before the 26th, admins clear the approval and review queues.
2. On the 26th, they record the leftover carried over and publish the month’s Santa Fund report on the Santa Fund page.
3. Through the month, they review flagged proof and lift or keep Proof overdue tags.

## What makes it different

Most donation sites ask donors to trust an organization with a lump sum. Be a Santa makes every rupee traceable to one item and one photo.

|  | Typical donation portal | Be a Santa |
| --- | --- | --- |
| What you fund | The organization in general | One priced item, for an NGO or one person |
| Price | Not shown | Quoted up front with a link or bill |
| Proof | Annual report, if any | Photo or video of that item, within 15 days |
| Small gifts | Feel too small to matter | ₹500 can complete a child’s wish |
| Undirected money | Goes to the most visible NGOs | Goes to the least-served NGOs by a public score |
| Accountability | Rarely enforced | Late or mismatched proof blocks posting and shows publicly |

**Useful:** donors find a concrete need in minutes; NGOs get specific items funded without fundraising campaigns.

**Impactful:** in winter, gifts move fast (wishes are released the day they are funded), and the Santa Fund steers money to NGOs that would otherwise be missed.

**Memorable for judges:** the Christmas “Be a Santa” story, a real child’s wish closing with a real photo, and a fair, explainable allocation formula.

## 4-day scope

The prototype must show one full loop working end to end: an NGO posts a priced wish, a donor funds it, proof comes back. Everything else is ranked below that.

**Build (must work in the demo)**

1. Sign-up and login for individual donors, organization donors, NGOs and admins.
2. NGO registration form and admin approval queue.
3. NGO dashboard: post demands (max 3) and wishes with price proof; upload delivery proof.
4. Wish feed and NGO directory with filters; NGO profile pages.
5. Give to a wish, an NGO demand or the Santa Fund, including partial amounts.
6. Release on full funding, with the 3-day order and 15-day proof deadlines shown.
7. NGO leaderboard with the 50 / 30 / 20 score, daily Santa Fund payout and the 26th carry-over (admin can trigger them by hand for the demo).
8. Wish leaderboard ordering the feed.
9. Donor dashboard with status timeline and proof.
10. Organization receipt, certificate and Santa Partner badge.

**Simplify for the demo**

- Payments: a test or sandbox payment, not real money.
- Dates: an admin button to simulate “today is the 26th” and passing deadlines.
- Notifications: shown in-app; email only if time allows.
- Data: seeded with a few real NGOs from Jaipur or Karauli where Himanshu gets consent, plus sample entries.

**Future version (demo video and pitch only)**

- Third-party requesters posting for people with no NGO, with their own verification.
- More cities and languages (Hindi first).
- Volunteer pickup and drop-off of physical items.
- Company campaign pages where employees give under the company’s name.
- Automatic matching of delivery proof to the quoted product.

## Glossary

| Term | Meaning |
| --- | --- |
| Demand | A need for a whole NGO: one item, quantity and unit price. Max 3 open per NGO, max ₹50,000 each |
| Wish | One beneficiary’s need, posted by their NGO. Max ₹5,000 |
| Santa Fund | Money given without choosing a recipient; paid out daily by the NGO leaderboard |
| Price proof | Product link and MRP (online) or MRP and bill or quotation (offline), given before funding |
| Delivery proof | Photo or video of the delivered item, matching the quote, due within 15 days of release |
| Release | Funds handed to the NGO once an entry is fully funded |
| The 26th | Monthly close: Santa Fund leftover carries over; donors to unfinished wishes choose to keep or move their gift |
| Proof overdue | Public tag on an NGO with missing or mismatched proof; blocks new posts until an admin clears it |
| Story badge | Shown on wishes that include a photo or video |
| Santa Partner | Badge for organization donors |

## Handover to system design

Every product rule in this document is agreed. System design decides how to build it and settles these details:

- File size limits for photos and videos.
- How price links and bills are checked, and how delivery proof is matched to the quote.
- How payments, the daily Santa Fund payout and the 26th close are run.
- How the scoring weights are tuned on sample data before the demo.
