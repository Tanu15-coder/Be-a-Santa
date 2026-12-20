import type { Entry, FundState, Ngo } from "../types/models";
import { addDays } from "./dates";

// Demo data for scripts/seed.ts (Tanu) and for tests. Every name here is made up; swap in a real
// NGO only with its consent. Dates are relative to `today`, so the scores stay the same whatever
// day the seed is loaded. Replace the `owner` values with real Cognito user ids when loading.
//
// The open demands are the Product Blueprint example: B (pillows) scores 71.3, A (blankets) 56.7,
// C (shoes) 55.0, and a ₹15,000 payout funds B and C, skips A, and leaves ₹9,000.

export interface SeedLedgerRow {
  type: "In" | "Payout";
  amountPaise: number;
  note: string;
  day: string;
}

export interface SeedData {
  ngos: Ngo[];
  entries: Entry[];
  fund: FundState;
  ledger: SeedLedgerRow[];
}

/** 10 AM India time on a day `days` before today, as an ISO timestamp. */
const at = (today: string, daysAgo: number) => `${addDays(today, -daysAgo)}T04:30:00.000Z`;

type NgoSeed = Pick<Ngo, "id" | "name" | "type" | "city" | "about" | "childrenCount" | "elderlyCount" | "otherCount" | "has80G" | "status" | "demandsCompleted" | "demandsTotal">;

function ngo(n: NgoSeed, i: number): Ngo {
  return {
    owner: `seed-owner-${i + 1}`,
    address: `${i + 1} Sample Marg, ${n.city}, Rajasthan`,
    regNumber: `SAMPLE-${String(i + 1).padStart(3, "0")}`,
    contactPhone: `000000000${i + 1}`,
    docKeys: [`ngo-docs/${n.id}-registration.pdf`],
    introMediaKeys: [],
    ...n,
  };
}

export function buildSeed(today: string): SeedData {
  const ngos = (
    [
      { id: "ngo-gulmohar", name: "Gulmohar Bal Ashram", type: "Orphanage", city: "Jaipur", about: "A home for 42 children, open since 2009.", childrenCount: 42, elderlyCount: 0, otherCount: 0, has80G: true, status: "Approved", demandsCompleted: 0, demandsTotal: 2 },
      { id: "ngo-saanjh", name: "Saanjh Old Age Home", type: "OldAgeHome", city: "Karauli", about: "Care and company for 27 older people with no family nearby.", childrenCount: 0, elderlyCount: 27, otherCount: 0, has80G: false, status: "Approved", demandsCompleted: 0, demandsTotal: 3 },
      { id: "ngo-raahat", name: "Raahat Night Shelter", type: "Shelter", city: "Jaipur", about: "Beds and hot meals for people sleeping outside in winter.", childrenCount: 6, elderlyCount: 11, otherCount: 48, has80G: true, status: "Approved", demandsCompleted: 2, demandsTotal: 3 },
      { id: "ngo-ujala", name: "Ujala Seva Samiti", type: "General", city: "Karauli", about: "Evening classes and winter kits for children of brick-kiln workers.", childrenCount: 35, elderlyCount: 0, otherCount: 12, has80G: false, status: "Approved", demandsCompleted: 0, demandsTotal: 0 },
      { id: "ngo-sitara", name: "Sitara Children's Home", type: "Orphanage", city: "Karauli", about: "A small home for 18 girls, registered this year.", childrenCount: 18, elderlyCount: 0, otherCount: 0, has80G: false, status: "Pending", demandsCompleted: 0, demandsTotal: 0 },
    ] satisfies NgoSeed[]
  ).map(ngo);
  const byId = new Map(ngos.map((n) => [n.id, n]));

  let next = 0;
  const entry = (
    ngoId: string,
    e: Pick<Entry, "kind" | "item" | "itemKeyword" | "quantity" | "unitPricePaise" | "amountRaisedPaise" | "status"> &
      Partial<Entry> & { daysAgo: number },
  ): Entry => {
    const { daysAgo, ...rest } = e;
    const owner = byId.get(ngoId)!;
    next += 1;
    return {
      id: `seed-entry-${next}`,
      ngoId,
      ngoName: owner.name,
      ngoCity: owner.city,
      amountAskedPaise: e.quantity * e.unitPricePaise,
      mrpPaise: Math.round((e.unitPricePaise * 1.2) / 100) * 100,
      priceLink: `https://example.com/${e.item.toLowerCase().replace(/[^a-z]+/g, "-")}`,
      createdAt: at(today, daysAgo),
      ...rest,
    };
  };
  const day = (daysAgo: number) => addDays(today, -daysAgo);
  const funded = (daysAgo: number) => ({ fundedAt: day(daysAgo), orderBy: day(daysAgo - 3), proofDue: day(daysAgo - 15) });

  const entries: Entry[] = [
    // The three open demands from the Blueprint example.
    entry("ngo-gulmohar", { kind: "Demand", item: "Pillows", itemKeyword: "Other", quantity: 20, unitPricePaise: 200_00, amountRaisedPaise: 0, status: "Open", daysAgo: 2 }),
    entry("ngo-saanjh", { kind: "Demand", item: "Woollen blankets", itemKeyword: "Blanket", quantity: 30, unitPricePaise: 400_00, amountRaisedPaise: 0, status: "Open", daysAgo: 10 }),
    entry("ngo-raahat", { kind: "Demand", item: "Winter shoes", itemKeyword: "Shoes", quantity: 5, unitPricePaise: 400_00, amountRaisedPaise: 0, status: "Open", daysAgo: 20 }),

    // Earlier demands behind each NGO's counters.
    entry("ngo-gulmohar", { kind: "Demand", item: "School sweaters", itemKeyword: "Sweater", quantity: 42, unitPricePaise: 350_00, amountRaisedPaise: 14_700_00, status: "Funded", daysAgo: 12, ...funded(1) }),
    entry("ngo-saanjh", { kind: "Demand", item: "Warm shawls", itemKeyword: "Sweater", quantity: 27, unitPricePaise: 300_00, amountRaisedPaise: 8_100_00, status: "Ordered", daysAgo: 16, ...funded(4), orderedAt: day(2) }),
    entry("ngo-saanjh", { kind: "Demand", item: "Monthly ration kits", itemKeyword: "Food", quantity: 27, unitPricePaise: 500_00, amountRaisedPaise: 13_500_00, status: "Funded", daysAgo: 8, ...funded(0) }),
    entry("ngo-raahat", { kind: "Demand", item: "Fleece blankets", itemKeyword: "Blanket", quantity: 30, unitPricePaise: 380_00, amountRaisedPaise: 11_400_00, status: "Delivered", daysAgo: 40, ...funded(30), orderedAt: day(28), proofKey: "proof/seed-fleece-blankets.jpg", proofLabels: ["Blanket", "Bedding", "Indoors"], proofCheck: "Match", deliveredAt: day(24) }),
    entry("ngo-raahat", { kind: "Demand", item: "Thermal jackets", itemKeyword: "Jacket", quantity: 20, unitPricePaise: 900_00, amountRaisedPaise: 18_000_00, status: "Closed", daysAgo: 35, ...funded(25), orderedAt: day(23), proofKey: "proof/seed-thermal-jackets.jpg", proofLabels: ["Jacket", "Coat", "Clothing"], proofCheck: "Match", deliveredAt: day(18) }),

    // Wishes at different funding levels, half with a photo or video.
    entry("ngo-gulmohar", { kind: "Wish", item: "Science kit", itemKeyword: "Toy", quantity: 1, unitPricePaise: 1_200_00, amountRaisedPaise: 600_00, status: "PartlyFunded", daysAgo: 6, beneficiaryFirstName: "Riya", ageGroup: "9 to 12", beneficiaryGroup: "Children", story: "Riya loves experiments and wants to build a volcano for her friends.", mediaKey: "wish-media/seed-riya.jpg" }),
    entry("ngo-gulmohar", { kind: "Wish", item: "Winter jacket", itemKeyword: "Jacket", quantity: 1, unitPricePaise: 1_850_00, amountRaisedPaise: 0, status: "Open", daysAgo: 3, beneficiaryFirstName: "Aman", ageGroup: "13 to 17", beneficiaryGroup: "SpeciallyAbled", story: "Aman is blind and walks to his school before sunrise. He has outgrown his old jacket.", mediaKey: "wish-media/seed-aman.jpg" }),
    entry("ngo-saanjh", { kind: "Wish", item: "Reading glasses and large-print Ramayan", itemKeyword: "Book", quantity: 1, unitPricePaise: 950_00, amountRaisedPaise: 0, status: "Open", daysAgo: 14, beneficiaryFirstName: "Kamla", ageGroup: "60 and over", beneficiaryGroup: "Elderly", story: "Kamla used to read to her grandchildren and wants to read again.", mediaKey: "wish-media/seed-kamla.jpg", videoKey: "wish-media/seed-kamla.mp4" }),
    entry("ngo-saanjh", { kind: "Wish", item: "Knee-length woollen socks", itemKeyword: "Other", quantity: 2, unitPricePaise: 250_00, amountRaisedPaise: 250_00, status: "PartlyFunded", daysAgo: 1, beneficiaryFirstName: "Mohan", ageGroup: "60 and over", beneficiaryGroup: "Elderly", story: "Mohan's feet get very cold at night.", mediaKey: "wish-media/seed-mohan.jpg" }),
    entry("ngo-raahat", { kind: "Wish", item: "School bag with books", itemKeyword: "Bag", quantity: 1, unitPricePaise: 1_600_00, amountRaisedPaise: 1_200_00, status: "PartlyFunded", daysAgo: 9, beneficiaryFirstName: "Sahil", ageGroup: "5 to 8", beneficiaryGroup: "Homeless", story: "Sahil starts school in January and carries his notebooks in a plastic bag.", mediaKey: "wish-media/seed-sahil.jpg" }),
    entry("ngo-ujala", { kind: "Wish", item: "Football and shoes", itemKeyword: "Shoes", quantity: 1, unitPricePaise: 2_400_00, amountRaisedPaise: 0, status: "Open", daysAgo: 21, beneficiaryFirstName: "Deepak", ageGroup: "13 to 17", beneficiaryGroup: "Children", story: "Deepak plays barefoot on the kiln ground and dreams of the district team.", mediaKey: "wish-media/seed-deepak.jpg" }),
    entry("ngo-ujala", { kind: "Wish", item: "Hand-knitted sweater", itemKeyword: "Sweater", quantity: 1, unitPricePaise: 700_00, amountRaisedPaise: 700_00, status: "Funded", daysAgo: 5, beneficiaryFirstName: "Pooja", ageGroup: "5 to 8", beneficiaryGroup: "Children", story: "Pooja wants a pink sweater for the morning walk to class.", mediaKey: "wish-media/seed-pooja.jpg", ...funded(1) }),
    entry("ngo-ujala", { kind: "Wish", item: "Drawing set", itemKeyword: "Toy", quantity: 1, unitPricePaise: 800_00, amountRaisedPaise: 800_00, status: "Delivered", daysAgo: 20, beneficiaryFirstName: "Neha", ageGroup: "9 to 12", beneficiaryGroup: "Children", story: "Neha draws on old newspaper and wants real colours.", mediaKey: "wish-media/seed-neha.jpg", ...funded(15), orderedAt: day(14), proofKey: "proof/seed-neha.jpg", proofLabels: ["Toy", "Art", "Child"], proofCheck: "Match", deliveredAt: day(10) }),
  ];

  const ledger: SeedLedgerRow[] = [
    { type: "In", amountPaise: 5_000_00, note: "Santa Fund gift", day: day(6) },
    { type: "In", amountPaise: 7_000_00, note: "Santa Fund gift", day: day(4) },
    { type: "In", amountPaise: 3_000_00, note: "Santa Fund gift", day: day(1) },
  ];

  return { ngos, entries, fund: { balancePaise: 15_000_00, lastPayoutDay: day(1) }, ledger };
}
