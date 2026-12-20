# Be a Santa: Technical Blueprint

Dec 19, 2026 · @Himanshu

## Summary

Be a Santa runs fully serverless on AWS in Mumbai (ap-south-1), built in TypeScript with Amplify Gen 2, and must be submitted before **midnight IST on Sunday 20 December 2026**. The team aims to submit by 10 PM that day.

This document is the HOW for the approved [Be a Santa: Product Blueprint](https://claude.ai/artifact/AVinAVLz7Ax5Lp4GK9JUkp). Product rules come from that blueprint; this one decides how to build them in the time left.

**Hackathon facts that shape the design** ([Winter Hacks page](https://www.wemakedevs.org/aws/winter), [rules](https://www.wemakedevs.org/aws/winter/rules)):

- Submission = a public repository, a YouTube demo video under 3 minutes, and a short writeup. Judges see only the video; a feature that is only in the writeup does not count.
- The video must show AWS in use, not just name it.
- All judged code is written during the event (17 to 20 December), and the repository history must match those dates.
- Judging: idea and impact, built on AWS, design and usability, execution (“Does it work?”), and the demo video.
- AI tools are allowed and must be listed in the writeup.

**Settled choices:** TypeScript everywhere (React frontend, TypeScript Lambda functions), DynamoDB, Amplify Gen 2, Razorpay test mode for payments, Rekognition and Textract as a flag-only proof assist, one shared AWS account with a login per teammate, uploads capped at 4 MB for photos and bills and 30 MB for videos.

## Architecture and AWS services

Every service below backs a feature in the product blueprint; nothing is there only to add an AWS logo. Amplify Gen 2 defines login, data, storage and functions in TypeScript inside the repository, and one command deploys them.

*Diagram: Money moves only inside Lambda; the browser never writes it (Be a Santa on AWS · how the parts connect)*

The browser talks to Cognito, AppSync, S3 and Razorpay; anything that changes money goes through Lambda, which EventBridge also runs on a schedule.

| Service | What it does for Be a Santa | Why this one |
| --- | --- | --- |
| Amplify Hosting | Serves the React site, rebuilds it on every push to GitHub, gives each teammate a preview branch | Deploys from the repo with no server setup; includes a CDN |
| Amazon Cognito | Sign-up and login; groups Donor, OrgDonor, NGO, Admin decide what each user can do | Login and roles without writing auth code |
| AWS AppSync (Amplify Data) | The API the site calls: reads and simple writes go straight to DynamoDB with per-role rules | Created by Amplify Data from one schema file |
| AWS Lambda | All money logic and checks: donate, confirm payment, release, Santa Fund payout, deadline check, 26th close, proof check | Runs only when called; money rules stay on the server |
| Amazon DynamoDB | Stores users, NGOs, entries, donations, the Santa Fund ledger, notifications | Pay per request, conditional transactions stop double-funding; DynamoDB Streams trigger notifications after each change |
| Amazon S3 | Stores registration documents, bills, intro media, delivery proof | Upload straight from the browser with per-role folders |
| Amazon EventBridge Scheduler | Runs the daily payout, the daily deadline check and the 26th close | Amplify scheduled functions use it; the admin demo buttons call the same Lambdas |
| Amazon Rekognition | Reads labels from a delivery photo (“Blanket”, “Shoe”) and flags a mismatch with the quoted item | Turns the blueprint’s proof rule into an automatic first check |
| Amazon Textract | Reads the total and line items from an uploaded bill and flags a price far from the stated MRP | Same, for price proof; stretch goal |
| Amazon CloudWatch | Logs from every Lambda for debugging | Built in |
| Razorpay (outside AWS) | Test-mode checkout with UPI and cards; a Lambda creates the order and verifies the payment signature | Real Indian checkout look without real money |

**Left out on purpose:** EC2, ECS and RDS (servers or a database to manage, with no gain at our size), API Gateway (AppSync already gives an API), SES email (in-app notifications are enough for the demo), Bedrock and SageMaker (no feature needs a trained or generative model).

## Data model

Six DynamoDB tables, one per Amplify Data model, hold everything; all money is stored as whole paise (₹1 = 100) so sums never round. Demands and wishes share one Entry table because they follow the same lifecycle.

| Table | Key fields | Indexes | Who can write |
| --- | --- | --- | --- |
| UserProfile | id (Cognito user id), role, name, email, orgName, orgType, santaPartner | by role | Owner (own profile); Lambda sets the badge |
| Ngo | id, ownerId, name, type (orphanage, old-age home, shelter, general), city, beneficiaryCounts, has80G, docKeys, introMediaKeys, status (Pending, Approved, Suspended), proofOverdue, demandsCompleted, demandsTotal | by status, by city | NGO owner for profile fields; Admin for status; Lambda for counters |
| Entry | id, ngoId, kind (Demand, Wish), item, quantity, unitPricePaise, amountAskedPaise, amountRaisedPaise, priceLink, mrpPaise, billKey, beneficiaryFirstName, ageGroup, story, mediaKey, status, createdAt, fundedAt, orderBy, proofDue, proofKey, proofLabels, proofCheck | by ngoId, by kind and status | NGO creates through the createEntry Lambda (limits checked); only Lambda changes money fields and status |
| Donation | id, donorId, target (Entry, SantaFund), entryId, amountPaise, razorpayOrderId, razorpayPaymentId, status (Created, Paid, Failed), movedToFund, createdAt | by donorId, by entryId | Lambda only; donor reads own |
| FundLedger | id, type (In, Payout, CarryOver, MovedIn, Cancelled), amountPaise, entryId, donationId, month, createdAt; plus one FundState row holding balancePaise, lastPayoutDate, simulatedToday | by month | Lambda only; public reads |
| Notification | id, userId, text, entryId, read, createdAt | by userId | Lambda only; user reads and marks read |

**Entry status** moves Open → PartlyFunded → Funded → Ordered → Delivered → Closed, with Flagged as a side state and Cancelled for withdrawn entries, as in the product blueprint.

**Limits checked on the server:** at most 3 open demands per NGO, ₹50,000 per demand, ₹5,000 per wish, and no new entries while the NGO is Suspended or proofOverdue.

## Money logic

Every change to money runs in a Lambda inside one DynamoDB transaction with conditions, so two donors paying at once can never push an entry past its target and a payout can never spend money the fund does not hold.

**Lambda functions (custom Amplify Data mutations unless marked scheduled):**

| Function | Trigger | What it does |
| --- | --- | --- |
| createEntry | NGO submits a demand or wish | Checks NGO is Approved and not proofOverdue, at most 3 open demands, caps of ₹50,000 and ₹5,000; saves the entry as Open |
| startDonation | Donor clicks Give | Checks the amount is at least ₹1 and no more than what remains; creates a Razorpay test order; saves a Created donation |
| confirmDonation | Razorpay checkout returns | Verifies the payment signature with the secret key, then in one transaction: donation Paid, entry amountRaised up (condition: stays within amountAsked) or fund balance up, status to PartlyFunded or Funded, ledger row |
| runSantaFundPayout | Scheduled daily at 00:05 IST; admin button | Scores open demands, funds them top-down while money lasts (below) |
| checkDeadlines | Scheduled daily at 00:10 IST; admin button | Funded entry past orderBy without Ordered, or past proofDue without proof: entry Flagged, NGO proofOverdue, admin queue item |
| runMonthlyClose | Scheduled on the 26th at 23:30 IST; admin button | Records the fund leftover as CarryOver; notifies donors of unfinished wishes with Keep or Move to Santa Fund |
| moveGiftToFund | Donor picks Move on the 26th notice | Moves that donation’s amount from the wish to the fund in one transaction |
| submitProof | NGO uploads a delivery photo | Rekognition check (see Files and proof), sets Delivered or Flagged |
| getWishFeed, getNgoLeaderboard | Feed and leaderboard pages | Compute scores on read; with tens of entries this takes milliseconds |

**Notifications run separately.** A notify Lambda is triggered by DynamoDB Streams on the Entry and Donation tables. Whenever a status changes (Funded, Ordered, Delivered, Flagged), it writes in-app notifications for the NGO and every donor of that entry. The money functions above never send notifications themselves, so a donation never waits on them, and a failed notification is retried without touching the payment.

**Release on full funding.** When confirmDonation or the payout fills an entry, the same transaction sets status Funded, fundedAt = today, orderBy = today + 3 days and proofDue = today + 15 days, and the notify function then tells the NGO and every donor. In the prototype “release” is a ledger record; in production the money would move to the NGO’s account with Razorpay Route.

**NGO demand score** (out of 100), as agreed in the product blueprint:

```latex
\text{Score} = 50\,N + 30\,A + 20\,W
```

N = 1 − completed ÷ total demands of that NGO this season; A = 1 − remaining ÷ largest remaining among open demands; W = min(days open ÷ 30, 1).

**Daily payout.** Read FundState balance; list open demands of Approved NGOs that are not proofOverdue; sort by score, highest first; for each demand whose remaining amount fits the balance, run one transaction (balance down with condition balance ≥ amount, entry Funded, Payout ledger row); skip the rest. lastPayoutDate makes a second run on the same day do nothing.

**Wish feed score:** 70 R + 20 W + 10 S, where R = 1 − remaining ÷ largest remaining among open wishes, W as above and S = 1 when the wish has a photo or video. It only orders the feed.

**Demo clock.** All functions read “today” from FundState.simulatedToday when set. Admin buttons: Advance one day, Jump to the 26th, Run payout now, Run deadline check, Run monthly close. This lets the video show a whole month in two minutes.

**Tuning the weights.** A seed script creates 2 to 3 months of sample NGOs, entries and donations and replays the daily payout, reporting demands completed, NGOs reached and the longest wait. For the hackathon it doubles as demo data; real tuning happens after.

## Files, proof checks, security and cost

### Files

The browser uploads straight to S3 through Amplify Storage, into one folder per purpose: `ngo-docs/`, `bills/`, `wish-media/`, `proof/`. Limits: photos and bills up to 4 MB (JPG, PNG, WebP; bills also PDF), videos up to 30 MB (MP4). The site checks size and type before upload, and submitProof checks the stored size again and rejects anything over the limit. Registration documents are readable only by the NGO owner and admins; wish media and delivery proof are public.

### Proof checks (flag only, an admin always decides)

- **Price proof:** online items show the product link and MRP to the admin; offline items show the bill. With time, Textract AnalyzeExpense reads the bill total, and a price more than 10% off the stated MRP is flagged for review.
- **Delivery proof:** when the NGO uploads a photo, submitProof sends it to Rekognition DetectLabels and compares the labels with the entry’s item keyword chosen from a fixed list (Blanket, Jacket, Sweater, Shoes, Book, Toy, Food, Bag, Other). A match marks the entry Delivered; no match marks it Flagged for an admin. Videos skip the automatic check and go to the admin queue.
- The admin sees the labels Rekognition found next to the photo, which makes the AWS use visible in the demo video.

### Security

- Cognito groups set every permission; Amplify Data rules allow each role only its own records, and money fields and statuses can be written only by Lambda.
- The Razorpay secret key lives in Amplify secrets (AWS Systems Manager Parameter Store), never in the browser. Payments count only after the Lambda verifies Razorpay’s signature, and a payment id can be used once.
- Admins are added to the Admin group by hand in the Cognito console; nobody can choose Admin at sign-up. NGOs start as Pending and cannot post until approved.
- Beneficiaries appear by first name, age group and story only; gifts go to the NGO’s address.
- Amplify creates least-privilege IAM roles per function; teammates use their own IAM Identity Center logins, not the root account.

### Scaling and limits

The design scales because no part of it is a server we size, and it is optimized because we pay only when someone uses it.

**Why it scales**

- **Nothing fixed to outgrow.** Lambda starts more copies as requests arrive (about 1,000 at once by default per region), DynamoDB on-demand adjusts its read and write capacity by itself, and Cognito, AppSync and S3 are managed by AWS. A spike from 100 to 100,000 donors needs no change from us.
- **Heavy files skip the backend.** Photos and videos go from the browser straight to S3, so a 30 MB upload never occupies a Lambda.
- **The site is static files** on Amplify’s CDN, so page loads never reach our code.
- **Correct under load.** Conditional DynamoDB transactions stop two donors paying in the same second from overfunding a wish, and stop a payout from spending money twice; each scheduled job is safe to run twice.

**Why it is optimized**

- **Cost:** pay-per-use services cost close to ₹0 when idle; no always-on EC2 or RDS server bills by the hour.
- **Speed:** Mumbai region close to Indian users, CDN for the site, and DynamoDB reads by key with an index for each screen (by NGO, by donor, by status), each in a few milliseconds.

**Known limits at real scale, and the fix for each**

| Shortcut in the prototype | Fine up to | Fix at real scale |
| --- | --- | --- |
| Feed and leaderboard scores computed on every read | Hundreds of open entries | If time allows Sunday: store each score on the entry, recompute all open entries after each funding event and in the daily job, and read the list already sorted from an index |
| One FundState row takes every Santa Fund donation | About 1,000 writes a second on one DynamoDB item | Not built: split the balance into several counters; kept as one row because the payout’s overspend check depends on it |
| Notifications sent from DynamoDB Streams | Small donor counts per entry | Built for Sunday: a notify Lambda reads DynamoDB Streams on Entry and Donation, so a donation never waits on notifications and none is lost if it fails; email through SES plugs into the same function later |
| Daily payout loops through demands one by one | Thousands of open demands | Process in batches with AWS Step Functions |

None of these is built for Sunday; they go in the writeup to show where the design would change as it grows.

### Cost

At demo traffic the whole system should cost a few dollars at most, well inside one account’s $100 credit: Lambda, DynamoDB, AppSync, Cognito and S3 charge per use, Rekognition is about a tenth of a US cent per image and Textract about one US cent per page. Set an AWS Budgets alert at $20 so nothing surprises us.

## Scope for Sunday

The demo must show one loop end to end on the live site: an NGO posts a priced wish, a donor funds it, the money is released, and a delivery photo comes back checked by Rekognition. Everything else is ranked below that and built only in the order listed.

**Must work (in build order):**

1. Sign-up and login with roles: donor (with an “I’m an organization” option), NGO, admin.
2. NGO registration with documents, and the admin approval queue.
3. NGO dashboard: post up to 3 demands and wishes with price proof (link and MRP, or bill upload).
4. Wish feed ordered by score; NGO directory and profile pages; public NGO leaderboard.
5. Give any amount to a wish, a demand or the Santa Fund, through a simulated Pay button first.
6. Release on full funding, with the 3-day order and 15-day proof deadlines shown.
7. Santa Fund daily payout with the 50 / 30 / 20 score, plus the admin demo-clock buttons.
8. Delivery photo upload with the Rekognition check; donor dashboard with status timeline and proof.

**If time allows (in this order):**

1. Razorpay test checkout in place of the simulated button.
2. Organization receipt, certificate and Santa Partner badge.
3. The 26th close with Keep or Move to Santa Fund.
4. Proof overdue tag and posting block.
5. Textract bill check.
6. Feed and directory filters, video uploads, email.

**Demo video and writeup only:** third-party requesters, Hindi, volunteer pickup, company campaign pages, price-change and cancellation flows, payouts to NGO bank accounts through Razorpay Route.

## Team split and timeline

Three builders work in parallel from one GitHub repository, joined by the data schema, which Builder A finishes first so the two frontend builders can code against it. Names are for the team to fill in.

| Role | Owns | Builder |
| --- | --- | --- |
| A: Backend and AWS | Amplify setup, shared AWS account and logins, data schema and access rules, all Lambda functions, schedules, Rekognition and Textract, seed script | One of the two teammates who have used AWS |
| B: Donor side | Home, wish feed, NGO directory and profiles, leaderboards, Santa Fund page, Give flow (Razorpay later), donor dashboard, organization certificate | The teammate who knows Razorpay |
| C: NGO and admin side | NGO registration, posting forms with uploads, NGO dashboard and proof upload, admin approval and review queues, demo-clock buttons | Third builder |
| Himanshu (alongside one role) | Real NGO data and consent, sample entries, writeup and AI-tools list, video script; the editor teammate cuts the video | Himanshu |

**Timeline (IST):**

1. **Saturday 10:30 PM to 2 AM:** create the public GitHub repo and the shared AWS account logins; A deploys the Amplify sandbox with Cognito and the schema by about 11:30 PM; B and C build page layouts and navigation against it.
2. **Sunday 8 AM to 1 PM:** must-work items 1 to 6, deployed to the live Amplify URL as they land.
3. **Sunday 1 PM to 4 PM:** Santa Fund payout, demo clock, Rekognition proof check, donor dashboard; first full run of the loop on the live site.
4. **Sunday 4 PM to 6 PM:** fix bugs, load seed and real NGO data, then if-time items in order. **Feature freeze at 6 PM.**
5. **Sunday 6 PM to 8:30 PM:** record the demo on the live site, including the AWS console (Amplify, DynamoDB rows, Rekognition labels, EventBridge schedule).
6. **Sunday 8:30 PM to 10 PM:** edit the video, upload to YouTube (unlisted), write the README and writeup, submit. Midnight is the hard stop.

Each builder commits under their own GitHub account from the start, so the history shows the work happened during the event.
