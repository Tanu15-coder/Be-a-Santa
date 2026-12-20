import { type ClientSchema, a, defineData } from "@aws-amplify/backend";
import { santaApi } from "../functions/santa-api/resource";

// The contract between frontend and backend, from the Build Spec ("Data schema").
// Money is whole paise. Day-only dates are YYYY-MM-DD strings in India time.
// Money fields and entry status are written only by the santa-api Lambda, which writes to
// DynamoDB directly (table names come from backend.ts), so no browser rule allows it.

const schema = a
  .schema({
    NgoType: a.enum(["Orphanage", "OldAgeHome", "SpeciallyAbled", "Shelter", "General"]),
    BeneficiaryGroup: a.enum(["Children", "Elderly", "SpeciallyAbled", "Homeless", "Other"]),
    NgoStatus: a.enum(["Pending", "Approved", "Rejected", "Suspended"]),
    EntryKind: a.enum(["Demand", "Wish"]),
    EntryStatus: a.enum(["Open", "PartlyFunded", "Funded", "Ordered", "Delivered", "Closed", "Flagged", "Cancelled"]),
    ItemKeyword: a.enum(["Blanket", "Jacket", "Sweater", "Shoes", "Book", "Toy", "Food", "Bag", "Other"]),
    ProofCheck: a.enum(["Match", "Mismatch", "Manual"]),
    DonationTarget: a.enum(["Entry", "SantaFund"]),
    DonationStatus: a.enum(["Created", "Paid", "Failed"]),
    LedgerType: a.enum(["In", "Payout"]),
    Role: a.enum(["Donor", "NGO", "Admin"]),

    UserProfile: a
      .model({
        id: a.id().required(), // the Cognito sub
        displayName: a.string().required(),
        email: a.email().required(),
        role: a.ref("Role").required(),
        isOrg: a.boolean().default(false),
        orgName: a.string(),
        orgType: a.string(),
        city: a.string(),
        owner: a.string(),
      })
      .authorization((allow) => [allow.owner().to(["create", "read", "update"]), allow.group("Admin").to(["read"])]),

    Ngo: a
      .model({
        owner: a.string(),
        name: a.string().required(),
        type: a.ref("NgoType").required(),
        city: a.string().required(),
        address: a.string().required(),
        regNumber: a.string().required(),
        darpanId: a.string(),
        // Private: the NGO itself and admins only. Public pages must not select it (see PUBLIC_NGO_FIELDS).
        pan: a.string().authorization((allow) => [allow.owner().to(["create", "read", "update"]), allow.group("Admin").to(["read"])]),
        contactPhone: a.string().required(),
        has80G: a.boolean().default(false),
        childrenCount: a.integer().default(0),
        elderlyCount: a.integer().default(0),
        otherCount: a.integer().default(0),
        about: a.string(),
        docKeys: a.string().array(),
        introMediaKeys: a.string().array(),
        // The owner can read these but never set them: Admin sets status, the Lambda keeps the counters.
        status: a
          .ref("NgoStatus")
          .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]), allow.owner().to(["read"]), allow.group("Admin")]),
        demandsCompleted: a
          .integer()
          .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]), allow.owner().to(["read"]), allow.group("Admin").to(["read"])]),
        demandsTotal: a
          .integer()
          .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]), allow.owner().to(["read"]), allow.group("Admin").to(["read"])]),
        // Textract's reading of docKeys compared with the typed details (JSON text, see src/lib/docCheck.ts).
        // Written only by santa-api. Private like pan, which it repeats.
        docCheck: a.string().authorization((allow) => [allow.owner().to(["read"]), allow.group("Admin").to(["read"])]),
      })
      .secondaryIndexes((index) => [index("status"), index("owner")])
      .authorization((allow) => [
        allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]),
        allow.owner().to(["create", "read", "update"]),
        allow.group("Admin").to(["read", "update"]),
      ]),

    Entry: a
      .model({
        ngoId: a.id().required(),
        ngoName: a.string().required(),
        ngoCity: a.string().required(),
        kind: a.ref("EntryKind").required(),
        item: a.string().required(),
        itemKeyword: a.ref("ItemKeyword").required(),
        quantity: a.integer().required(),
        unitPricePaise: a.integer().required(),
        amountAskedPaise: a.integer().required(),
        amountRaisedPaise: a.integer().required(),
        priceLink: a.string(),
        priceProofKey: a.string(),
        mrpPaise: a.integer().required(),
        beneficiaryFirstName: a.string(),
        ageGroup: a.string(),
        beneficiaryGroup: a.ref("BeneficiaryGroup"),
        story: a.string(),
        mediaKey: a.string(),
        personKey: a.string(),
        videoKey: a.string(),
        status: a.ref("EntryStatus").required(),
        fundedAt: a.string(),
        orderBy: a.string(),
        proofDue: a.string(),
        orderedAt: a.string(),
        proofKey: a.string(),
        proofLabels: a.string().array(),
        proofCheck: a.ref("ProofCheck"),
        deliveredAt: a.string(),
      })
      .secondaryIndexes((index) => [index("ngoId"), index("status")])
      // The generated createEntry would clash with the custom one below, which is the only way to create an entry.
      .disableOperations(["create", "delete"])
      // Admin can update (to clear a flag).
      .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]), allow.group("Admin").to(["read", "update"])]),

    Donation: a
      .model({
        donorId: a.string().required(),
        donorName: a.string(),
        target: a.ref("DonationTarget").required(),
        entryId: a.id(),
        entryLabel: a.string(),
        amountPaise: a.integer().required(),
        status: a.ref("DonationStatus").required(),
        razorpayOrderId: a.string(),
        razorpayPaymentId: a.string(),
      })
      .secondaryIndexes((index) => [index("donorId"), index("entryId")])
      .authorization((allow) => [allow.ownerDefinedIn("donorId").to(["read"]), allow.group("Admin").to(["read"])]),

    FundLedger: a
      .model({
        type: a.ref("LedgerType").required(),
        amountPaise: a.integer().required(),
        entryId: a.id(),
        donationId: a.id(),
        note: a.string(),
        day: a.string().required(),
      })
      .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"])]),

    FundState: a
      .model({
        id: a.id().required(), // always "main"
        balancePaise: a.integer().required(),
        lastPayoutDay: a.string(),
        simulatedToday: a.string(),
      })
      .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"])]),

    Notification: a
      .model({
        userId: a.string().required(),
        text: a.string().required(),
        entryId: a.id(),
        read: a.boolean().default(false),
      })
      .secondaryIndexes((index) => [index("userId")])
      .authorization((allow) => [allow.ownerDefinedIn("userId").to(["read", "update"])]),

    // Results of the custom operations below.
    DonateResult: a.customType({
      donationId: a.id().required(),
      entryId: a.id(),
      amountRaisedPaise: a.integer(),
      status: a.ref("EntryStatus"),
      fundBalancePaise: a.integer(),
    }),
    DocCheckResult: a.customType({
      ngoId: a.id().required(),
      docCheck: a.string().required(),
    }),
    PayoutLine: a.customType({
      entryId: a.id().required(),
      item: a.string().required(),
      ngoName: a.string().required(),
      amountPaise: a.integer().required(),
      score: a.float().required(),
    }),
    PayoutResult: a.customType({
      ran: a.boolean().required(),
      funded: a.ref("PayoutLine").required().array().required(),
      skipped: a.ref("PayoutLine").required().array().required(),
      balancePaise: a.integer().required(),
    }),
    NgoGift: a.customType({
      id: a.id().required(),
      entryId: a.id().required(),
      donorName: a.string().required(),
      donorRef: a.string(),
      amountPaise: a.integer().required(),
      givenOn: a.string().required(),
    }),
    LeaderboardRow: a.customType({
      rank: a.integer().required(),
      entryId: a.id().required(),
      ngoId: a.id().required(),
      ngoName: a.string().required(),
      ngoCity: a.string().required(),
      item: a.string().required(),
      remainingPaise: a.integer().required(),
      score: a.float().required(),
      neglect: a.float().required(),
      affordability: a.float().required(),
      waiting: a.float().required(),
    }),
    WishFeedRow: a.customType({
      rank: a.integer().required(),
      entryId: a.id().required(),
      ngoId: a.id().required(),
      ngoName: a.string().required(),
      ngoCity: a.string().required(),
      item: a.string().required(),
      itemKeyword: a.ref("ItemKeyword").required(),
      beneficiaryFirstName: a.string(),
      ageGroup: a.string(),
      beneficiaryGroup: a.ref("BeneficiaryGroup"),
      story: a.string(),
      mediaKey: a.string(),
      videoKey: a.string(),
      amountAskedPaise: a.integer().required(),
      amountRaisedPaise: a.integer().required(),
      remainingPaise: a.integer().required(),
      score: a.float().required(),
      remainingPoints: a.float().required(),
      waitingPoints: a.float().required(),
      storyPoints: a.float().required(),
    }),

    // Every rule lives in one Lambda (santa-api), routed by operation name.
    createEntry: a
      .mutation()
      .arguments({
        kind: a.ref("EntryKind").required(),
        item: a.string().required(),
        itemKeyword: a.ref("ItemKeyword").required(),
        quantity: a.integer().required(),
        unitPricePaise: a.integer().required(),
        priceLink: a.string(),
        priceProofKey: a.string(),
        mrpPaise: a.integer().required(),
        beneficiaryFirstName: a.string(),
        ageGroup: a.string(),
        beneficiaryGroup: a.ref("BeneficiaryGroup"),
        story: a.string(),
        mediaKey: a.string(),
        personKey: a.string(),
        videoKey: a.string(),
      })
      .returns(a.ref("Entry"))
      .authorization((allow) => [allow.group("NGO")])
      .handler(a.handler.function(santaApi)),
    donate: a
      .mutation()
      .arguments({ target: a.ref("DonationTarget").required(), entryId: a.id(), amountPaise: a.integer().required() })
      .returns(a.ref("DonateResult"))
      .authorization((allow) => [allow.group("Donor")])
      .handler(a.handler.function(santaApi)),
    markOrdered: a
      .mutation()
      .arguments({ entryId: a.id().required() })
      .returns(a.ref("Entry"))
      .authorization((allow) => [allow.group("NGO")])
      .handler(a.handler.function(santaApi)),
    submitProof: a
      .mutation()
      .arguments({ entryId: a.id().required(), proofKey: a.string().required() })
      .returns(a.ref("Entry"))
      .authorization((allow) => [allow.group("NGO")])
      .handler(a.handler.function(santaApi)),
    reviewProof: a
      .mutation()
      .arguments({ entryId: a.id().required(), approve: a.boolean().required() })
      .returns(a.ref("Entry"))
      .authorization((allow) => [allow.group("Admin")])
      .handler(a.handler.function(santaApi)),
    checkNgoDocuments: a
      .mutation()
      .arguments({ ngoId: a.id().required() })
      .returns(a.ref("DocCheckResult"))
      .authorization((allow) => [allow.group("Admin"), allow.group("NGO")])
      .handler(a.handler.function(santaApi)),
    runSantaFundPayout: a
      .mutation()
      .arguments({ force: a.boolean() })
      .returns(a.ref("PayoutResult"))
      .authorization((allow) => [allow.group("Admin")])
      .handler(a.handler.function(santaApi)),
    setDemoDate: a
      .mutation()
      .arguments({ date: a.string(), days: a.integer() })
      .returns(a.ref("FundState"))
      .authorization((allow) => [allow.group("Admin")])
      .handler(a.handler.function(santaApi)),
    // Who gave to the caller's own entries. Donation rows themselves stay readable only by the donor and admins.
    getMyNgoGifts: a
      .query()
      .returns(a.ref("NgoGift").required().array().required())
      .authorization((allow) => [allow.group("NGO")])
      .handler(a.handler.function(santaApi)),
    getNgoLeaderboard: a
      .query()
      .returns(a.ref("LeaderboardRow").required().array().required())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(santaApi)),
    getWishFeed: a
      .query()
      .arguments({ city: a.string(), ageGroup: a.string(), itemKeyword: a.ref("ItemKeyword") })
      .returns(a.ref("WishFeedRow").required().array().required())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(santaApi)),
  });

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",
    apiKeyAuthorizationMode: { expiresInDays: 30 },
  },
});
