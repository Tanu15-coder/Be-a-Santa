<div align="center">

<img src="docs/assets/banner.png" alt="Be a Santa: need-ranked, proof-verified winter giving" width="100%" />

<br/>

![AWS Amplify](https://img.shields.io/badge/AWS_Amplify-Gen_2-FF9900?style=for-the-badge&logo=awsamplify&logoColor=white)
![Region](https://img.shields.io/badge/Region-ap--south--1_(Mumbai)-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white)
![Stack](https://img.shields.io/badge/React_+_TypeScript-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Event](https://img.shields.io/badge/AWS_Winter_Hacks-Team_NapSnap-brightgreen?style=for-the-badge)

**[Live App](#-live-demo) · [How It Works](#-how-it-works) · [Gallery](#-gallery) · [Architecture](#-architecture) · [Getting Started](#-getting-started)**

</div>

---

**Be a Santa** is a serverless, need-ranked winter giving platform built on **AWS Amplify Gen 2** for [AWS Winter Hacks (WeMakeDevs)](https://www.wemakedevs.org/aws/winter). Grassroots NGOs post priced winter needs with MRP proof, donors give directly or pool into the **Santa Fund**, a daily fairness algorithm allocates funds without partial payouts, and **Amazon Rekognition** verifies delivery photos before closing the loop.

> *Winter aid should go to the highest verified need, not the saddest story on social media.*

## 🔗 Live Demo

| | |
|:---|:---|
| 🌐 **Live App** | `[Paste AWS Amplify Hosting URL]` |
| 🎬 **Demo Video (< 3 min)** | `[Paste YouTube Public/Unlisted URL]` |

---

## 🎯 How It Works

| | Step | What happens |
|:---:|:---|:---|
| **1** | 🏠 **Verified NGOs** | Grassroots NGOs sign up, upload registration docs, and wait for Admin approval before posting. |
| **2** | 🏷️ **MRP-Priced Needs** | Approved NGOs post demands with quantity, unit price and a product link. Listings are capped at verified MRP. |
| **3** | 🎁 **Fair Santa Fund** | Donors give directly or pool into the Santa Fund. A daily run pays out **full amounts only**, ranked by need. |
| **4** | 📸 **AI Photo Proof** | NGOs upload delivery photos and Amazon Rekognition checks them before the entry is closed. |

---

## 📸 Gallery

| **Donation & Wish Feed** | **Explainable NGO Leaderboard** |
|:---:|:---:|
| <img src="docs/assets/donation_page.png" width="400" alt="Be a Santa Donation Page" /> | <img src="docs/assets/leaderboard.png" width="400" alt="NGO Priority Leaderboard" /> |
| *Direct giving & pooled Santa Fund contribution flow* | *`50N + 30A + 20W` score breakdown ("Why this rank")* |

| **Amazon Rekognition Proof Check** | **Donor Timeline & Admin Console** |
|:---:|:---:|
| <img src="docs/assets/rekognition.png" width="400" alt="Rekognition Proof Verification" /> | <img src="docs/assets/dashboard.png" width="400" alt="Donor and Admin Dashboard" /> |
| *Automated `DetectLabels` match & admin flag review* | *Live funding progress, deadlines & verified proof* |

---

## 🚀 Key Features

- ⚖️ **Explainable Fairness Scoring:** Open NGO demands are ranked out of 100 using `Score = 50N + 30A + 20W` (**Neglect**, **Affordability**, **Waiting**) so smaller, overlooked NGOs surface above viral campaigns.
- 🔒 **Server-Side Money Integrity:** Every amount is stored and computed in whole integer **paise** (`₹1 = 100 paise`). Statuses and balances mutate strictly inside AWS Lambda using DynamoDB atomic transactions, never from the browser.
- 🏷️ **MRP & Cap Enforcement:** Approved NGOs are capped at 3 open demands (`₹50,000` max per demand, `₹5,000` max per wish) and must attach a product link with `unitPrice <= MRP`.
- 🤖 **Automated Delivery Verification:** Uploaded proof photos go to Amazon S3 and trigger **Amazon Rekognition** (`DetectLabels`). Matching labels mark the entry `Delivered`; mismatches or videos are `Flagged` for human Admin review.
- ⏱️ **Built-In Demo Clock:** Admin controls (`+1 day`, `+3 days`, `+15 days`, `Reset`) allow live testing of waiting-time score boosts, order/proof deadlines, and idempotent daily Santa Fund payouts.

---

## ⚖️ The Priority Algorithm

```text
Score = 50·N  +  30·A  +  20·W
```

| Factor | Weight | Meaning |
|:---|:---:|:---|
| **N**: Neglect | `50` | Prioritizes underfunded grassroots NGOs |
| **A**: Affordability | `30` | Closes smaller urgent needs faster |
| **W**: Waiting time | `20` | Boosts open demands, capped at 30 days |

**Worked example (₹15,000 pool):** the engine funds **B (71.3)**, skips **A (56.7)** because it can't be paid in full, then funds **C (55.0)**. No partial payouts, and `₹9,000` stays in `FundState`.

---

## 🏗️ Architecture

The platform separates identity, GraphQL data access, atomic financial mutations, scheduled payouts, and computer vision into a fully serverless AWS stack in `ap-south-1` (Mumbai).

<img src="docs/assets/architecture.png" alt="Be a Santa serverless architecture on AWS" width="100%" />

### Giving & Verification Flow

```mermaid
flowchart LR
    A["🏠 Onboarding<br/>Cognito + Admin approval"] --> B["🏷️ Priced Posting<br/>createEntry"]
    B --> C["💸 Funding<br/>donate"]
    C --> D["📊 Daily Allocation<br/>runSantaFundPayout"]
    D --> E["📸 Proof & Closure<br/>submitProof + reviewProof"]
    C -. "fully funded" .-> E
```

1. **Onboarding (`Cognito` + `Admin Approvals`):** NGOs sign up under the `NGO` group, upload registration docs to S3 (`ngo-docs/`), and wait for Admin approval before posting.
2. **Priced Posting (`createEntry`):** Approved NGOs post a Demand or Wish with quantity, unit price, MRP, and product link; Lambda computes `amountAskedPaise = quantity * unitPricePaise`.
3. **Funding & Deadlines (`donate`):** Donors fund a specific entry or the pooled Santa Fund. Once fully funded, DynamoDB atomically flips status to `Funded` and locks `orderBy (+3 days)` and `proofDue (+15 days)`.
4. **Daily Allocation (`runSantaFundPayout`):** Triggered daily at `00:05 IST` via EventBridge (or manually by Admin), the engine scores open demands top-down, funds full amounts only, skips unaffordable ones, and records every movement in `FundLedger`.
5. **Proof & Closure (`submitProof` + `reviewProof`):** NGOs mark items `Ordered` and upload delivery proof to S3 (`proof/`). Rekognition checks labels against the item keyword (`Blanket`, `Jacket`, `Shoes`, `Food`, etc.), auto-delivering matches and routing mismatches to Admin review.

### Specifications

| Parameter | Specification | Notes |
| :--- | :--- | :--- |
| **NGO Demand Score** | `50N + 30A + 20W` | `N` = Neglect, `A` = Affordability, `W` = Waiting (capped at 30 days) |
| **Wish Feed Score** | `70R + 20W + 10S` | `R` = Remaining ratio, `W` = Waiting, `S` = Media bonus |
| **Payout Example** | `₹15,000` Pool → Funds **B** (`71.3`), skips **A** (`56.7`), funds **C** (`55.0`) | Leaves `₹9,000` in `FundState`; zero partial payouts |
| **Posting Limits** | Max `3` open demands / NGO | `₹50,000` max demand, `₹5,000` max wish, `unitPrice <= MRP` |
| **Fulfilment SLAs** | `orderBy: +3d`, `proofDue: +15d` | Computed in IST (`Asia/Kolkata`) via `FundState.simulatedToday` |
| **Upload Limits** | `4 MB` photos/PDFs, `30 MB` MP4 videos | Validated client-side (`checkFile`) before S3 upload |
| **Rekognition Threshold** | Up to `20` labels, `≥ 70%` confidence | `Other` keyword & `.mp4` videos always route to `Manual` review |

---

## 📊 Platform Modules

<details>
<summary><b>Click to expand all 8 modules</b></summary>

<br/>

| Module | Layer / Path | Function | AWS Services |
| :--- | :--- | :--- | :--- |
| **Role-Based Auth** | `amplify/auth/`, `amplify/auth/post-confirmation/` | Donor, NGO, and Admin sign-up (`custom:role`) with `postConfirmation` group assignment | Amazon Cognito, Lambda |
| **Data & Ledger** | `amplify/data/` | 7-model GraphQL schema (`Ngo`, `Entry`, `Donation`, `FundLedger`, `FundState`, `UserProfile`, `Notification`) | AWS AppSync, DynamoDB |
| **Atomic Donations** | `amplify/functions/santa-api/` | Server-side whole-paise transactions, full-funding release, and `+3d` / `+15d` deadlines | Lambda, DynamoDB `TransactWriteItems` |
| **Santa Fund Payout** | `amplify/functions/santa-api/` | Daily `00:05 IST` scheduled payout ranking open demands by `50N + 30A + 20W` | EventBridge, Lambda |
| **Proof Verification** | `amplify/functions/santa-api/` | Automated delivery photo inspection (`DetectLabels` ≥70% confidence) vs. item keyword | Amazon S3, Amazon Rekognition |
| **Donor & Public Web** | `src/pages/public/`, `src/pages/donor/` | Wish feed, NGO directory, explainable leaderboard ("Why this rank"), Santa Fund, and `/me` timeline | Amplify Hosting, React + Vite |
| **NGO & Admin Consoles** | `src/pages/ngo/`, `src/pages/admin/` | NGO registration, priced posting, approvals, flagged proof review, and Demo Clock | Amplify UI, S3 Storage |
| **Rule Unit Tests** | `src/lib/rules.test.ts`, `src/lib/scores.test.ts` | Automated verification for paise formatting, IST dates, posting caps, file limits, and scoring (19 tests) | Vitest |

> **Note:** `donate`, `runSantaFundPayout`, `submitProof` and the other GraphQL operations are all handled by a single Lambda, `amplify/functions/santa-api/`. The schema defines 7 models, but `amplify/backend.ts` currently grants `santa-api` access to 6 of the tables. `Notification` is not written to yet, and no DynamoDB Stream trigger is wired.

</details>

---

## 💻 Getting Started

### Prerequisites

- **Node.js `>= 20.20.0`** and **npm `>= 10.8.0`**
- **AWS CLI** configured via **IAM Identity Center** (`ap-south-1`)
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/Tanu15-coder/Be-a-Santa.git
cd Be-a-Santa
npm install
```

### 2. Deploy Your Personal Amplify Gen 2 Cloud Sandbox

```bash
npx ampx sandbox --profile <your-aws-sso-profile>
```

This provisions an isolated copy of Cognito, AppSync, DynamoDB, S3, and Lambda in `ap-south-1` and writes `amplify_outputs.json` locally.

### 3. Run the Frontend Locally

```bash
npm run dev
```

### 4. Run Automated Rule Tests

```bash
npm test
```

**Expected output:**

```text
 ✓ src/lib/rules.test.ts   (money formatting, IST deadlines, posting caps, file validation)
 ✓ src/lib/scores.test.ts   (priority scoring)
 Test Files  2 passed (2)
      Tests  19 passed (19)
```

---

## 🔍 Engineering Notes & Troubleshooting

<details>
<summary><b>Click to expand common issues</b></summary>

<br/>

| Issue | Likely Cause | Fix |
| :--- | :--- | :--- |
| **Banner shows "Sample data. Nothing here is saved to AWS yet."** | `amplify_outputs.json` is missing or `src/lib/backend/index.ts` is still pointed at `mockBackend` | Run `npx ampx sandbox` and switch the backend export to the live Amplify client |
| **Multi-table transaction fails in Lambda** | Amplify Data client does not expose raw DynamoDB `TransactWriteItems` | Pass DynamoDB table names as env vars in `amplify/backend.ts` and grant explicit IAM read/write policies |
| **EventBridge fires at the wrong hour** | EventBridge cron schedules evaluate in UTC, not IST | Use `35 18 * * ? *` (UTC) for `00:05 IST` |
| **Unexpected KMS charges in IAM Identity Center** | Multi-Region instance defaults to paid customer-managed KMS keys | Select **Single-Region instance** (`ap-south-1`) to use free AWS-owned encryption |
| **`vite` is not recognized on Windows** | Dependencies not installed or virtual drive `.bin` shim issue | Run `npm install` in the repo root, or run `npx vite` |

</details>

---

## 🤖 AI Tools Used

In accordance with **AWS Winter Hacks** submission guidelines, our team used:

- **Claude Code:** Scaffolding TypeScript schemas, Amplify Gen 2 functions, frontend pages, and unit tests.
- **Google Gemini:** Architecture auditing, submission documentation, README generation, and demo video scripting.

---

## 🔗 Resources

- [AWS Amplify Gen 2 Documentation](https://docs.amplify.aws/)
- [Amazon Rekognition DetectLabels API](https://docs.aws.amazon.com/rekognition/latest/APIReference/API_DetectLabels.html)
- [AWS Winter Hacks (WeMakeDevs)](https://www.wemakedevs.org/aws/winter)

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">

**Built with ❤️ by Team NapSnap: Tanu Shree, Maan, Arush & Sarthak**

</div>