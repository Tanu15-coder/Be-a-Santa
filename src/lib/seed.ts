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

  // MRPs and links are real Flipkart listings checked on 20 December 2026; photos are free
  // Pexels photos of the item (no faces), in public/seed-photos/ under the same key as in S3.
  const fk = (path: string) => `https://www.flipkart.com${path}`;
  const photo = (name: string) => `wish-media/seed-${name}.jpg`;

  const entries: Entry[] = [
    // The three open demands from the Blueprint example. Their prices stay as in the Blueprint (the
    // scores and payout tests use them); each is within the MRP of the linked listing.
    entry("ngo-gulmohar", { kind: "Demand", item: "Pillows", itemKeyword: "Other", quantity: 20, unitPricePaise: 200_00, mrpPaise: 999_00, priceLink: fk("/stuffiva-polyester-fibre-sleeping-pillow-pack-2-stripes/p/itm4f2171967bf11"), mediaKey: photo("pillows"), amountRaisedPaise: 0, status: "Open", daysAgo: 2 }),
    entry("ngo-saanjh", { kind: "Demand", item: "Woollen blankets", itemKeyword: "Blanket", quantity: 30, unitPricePaise: 400_00, mrpPaise: 699_00, priceLink: fk("/chandravati-solid-single-woollen-blanket-heavy-winter/p/itmf79175e9615cf"), mediaKey: photo("woollen-blankets"), amountRaisedPaise: 0, status: "Open", daysAgo: 10 }),
    entry("ngo-raahat", { kind: "Demand", item: "Winter shoes", itemKeyword: "Shoes", quantity: 5, unitPricePaise: 400_00, mrpPaise: 999_00, priceLink: fk("/velgo-trending-super-soft-comfortable-latest-premium-mocassin-men/p/itm16a25a13463ed"), mediaKey: photo("winter-shoes"), amountRaisedPaise: 0, status: "Open", daysAgo: 20 }),

    // Earlier demands behind each NGO's counters.
    entry("ngo-gulmohar", { kind: "Demand", item: "School sweaters", itemKeyword: "Sweater", quantity: 42, unitPricePaise: 478_00, mrpPaise: 599_00, priceLink: fk("/gupta-hosiery-solid-v-neck-casual-boys-girls-dark-blue-sweater/p/itm0633510e8fef7"), mediaKey: photo("school-sweaters"), amountRaisedPaise: 20_076_00, status: "Funded", daysAgo: 12, ...funded(1) }),
    entry("ngo-saanjh", { kind: "Demand", item: "Warm shawls", itemKeyword: "Sweater", quantity: 27, unitPricePaise: 312_00, mrpPaise: 888_00, priceLink: fk("/weavewise-wool-self-design-men-women-shawl/p/itm90af17cd71d8b"), mediaKey: photo("warm-shawls"), amountRaisedPaise: 8_424_00, status: "Ordered", daysAgo: 16, ...funded(4), orderedAt: day(2) }),
    entry("ngo-saanjh", { kind: "Demand", item: "Wheat atta, 5 kg bags", itemKeyword: "Food", quantity: 27, unitPricePaise: 276_00, mrpPaise: 399_00, priceLink: fk("/biolife-mp-sharbati-whole-wheat-chakki-atta-5-kg-soft-roti/p/itmff38850bcbb37"), mediaKey: photo("wheat-atta"), amountRaisedPaise: 7_452_00, status: "Funded", daysAgo: 8, ...funded(0) }),
    entry("ngo-raahat", { kind: "Demand", item: "Fleece blankets", itemKeyword: "Blanket", quantity: 30, unitPricePaise: 187_00, mrpPaise: 699_00, priceLink: fk("/huemic-solid-single-fleece-blanket-heavy-winter/p/itmbf24d5b058a3e"), mediaKey: photo("fleece-blankets"), amountRaisedPaise: 5_610_00, status: "Delivered", daysAgo: 40, ...funded(30), orderedAt: day(28), proofKey: "proof/seed-fleece-blankets.jpg", proofLabels: ["Blanket", "Bedding", "Indoors"], proofCheck: "Match", deliveredAt: day(24) }),
    entry("ngo-raahat", { kind: "Demand", item: "Thermal jackets", itemKeyword: "Jacket", quantity: 20, unitPricePaise: 652_00, mrpPaise: 2_499_00, priceLink: fk("/stonehaven-full-sleeve-solid-men-jacket/p/itm936a26475a28e"), mediaKey: photo("thermal-jackets"), amountRaisedPaise: 13_040_00, status: "Closed", daysAgo: 35, ...funded(25), orderedAt: day(23), proofKey: "proof/seed-thermal-jackets.jpg", proofLabels: ["Jacket", "Coat", "Clothing"], proofCheck: "Match", deliveredAt: day(18) }),

    // Wishes at different funding levels, each with a photo of the item.
    entry("ngo-gulmohar", { kind: "Wish", item: "Science kit", itemKeyword: "Toy", quantity: 1, unitPricePaise: 695_00, mrpPaise: 999_00, priceLink: fk("/pw-science-kit-school-project-girls-boys-age-8-15-years-old/p/itm7f65dffe68473"), amountRaisedPaise: 600_00, status: "PartlyFunded", daysAgo: 6, beneficiaryFirstName: "Riya", ageGroup: "9 to 12", beneficiaryGroup: "Children", story: "Riya loves experiments and wants to build a volcano for her friends.", mediaKey: "wish-media/seed-riya.jpg" }),
    entry("ngo-gulmohar", { kind: "Wish", item: "Winter jacket", itemKeyword: "Jacket", quantity: 1, unitPricePaise: 1_169_00, mrpPaise: 2_599_00, priceLink: fk("/allen-solly-full-sleeve-solid-boys-jacket/p/itmf5707d53fc043"), amountRaisedPaise: 0, status: "Open", daysAgo: 3, beneficiaryFirstName: "Aman", ageGroup: "13 to 17", beneficiaryGroup: "SpeciallyAbled", story: "Aman is blind and walks to his school before sunrise. He has outgrown his old jacket.", mediaKey: "wish-media/seed-aman.jpg" }),
    // Book ₹349 (MRP ₹967) plus reading glasses ₹232 (MRP ₹399, flipkart.com/garth-full-rim-2-50-rectangle-reading-glasses/p/itm3986a32654b1a).
    entry("ngo-saanjh", { kind: "Wish", item: "Reading glasses and large-print Ramcharitmanas", itemKeyword: "Book", quantity: 1, unitPricePaise: 581_00, mrpPaise: 1_366_00, priceLink: fk("/shri-ramcharitmanas-ramayan-hindi-book-rupesh-tulsidas-krit-sampurn-8-kand-bhasha-tika-bold-bambai-type-print/p/itmd1b363ec164a5"), amountRaisedPaise: 0, status: "Open", daysAgo: 14, beneficiaryFirstName: "Kamla", ageGroup: "60 and over", beneficiaryGroup: "Elderly", story: "Kamla used to read to her grandchildren and wants to read again.", mediaKey: "wish-media/seed-kamla.jpg", videoKey: "wish-media/seed-kamla.mp4" }),
    entry("ngo-saanjh", { kind: "Wish", item: "Knee-length woollen socks", itemKeyword: "Other", quantity: 2, unitPricePaise: 385_00, mrpPaise: 999_00, priceLink: fk("/kcsocks-handmade-woolen-socks-men-solid-calf-length/p/itm00fd26d10112d"), amountRaisedPaise: 250_00, status: "PartlyFunded", daysAgo: 1, beneficiaryFirstName: "Mohan", ageGroup: "60 and over", beneficiaryGroup: "Elderly", story: "Mohan's feet get very cold at night.", mediaKey: "wish-media/seed-mohan.jpg" }),
    entry("ngo-raahat", { kind: "Wish", item: "School bag", itemKeyword: "Bag", quantity: 1, unitPricePaise: 334_00, mrpPaise: 1_249_00, priceLink: fk("/mutsun-kids-school-cartoon-backpack-lightweight-durable-comfortable-daily-use-bag-30-l/p/itmc351d422d26c8"), amountRaisedPaise: 200_00, status: "PartlyFunded", daysAgo: 9, beneficiaryFirstName: "Sahil", ageGroup: "5 to 8", beneficiaryGroup: "Homeless", story: "Sahil starts school in January and carries his notebooks in a plastic bag.", mediaKey: "wish-media/seed-sahil.jpg" }),
    // Football ₹339 (MRP ₹739) plus running shoes ₹519 (MRP ₹1,499, flipkart.com/asian-boys-lace-running-shoes/p/itm53d5d2f56881c).
    entry("ngo-ujala", { kind: "Wish", item: "Football and shoes", itemKeyword: "Shoes", quantity: 1, unitPricePaise: 858_00, mrpPaise: 2_238_00, priceLink: fk("/nivia-storm-football-size-5/p/itmf9ghrrzqmcshu"), amountRaisedPaise: 0, status: "Open", daysAgo: 21, beneficiaryFirstName: "Deepak", ageGroup: "13 to 17", beneficiaryGroup: "Children", story: "Deepak plays barefoot on the kiln ground and dreams of the district team.", mediaKey: "wish-media/seed-deepak.jpg" }),
    entry("ngo-ujala", { kind: "Wish", item: "Pink woollen sweater", itemKeyword: "Sweater", quantity: 1, unitPricePaise: 550_00, mrpPaise: 989_00, priceLink: fk("/lovoi-self-design-high-neck-casual-boys-girls-pink-red-sweater/p/itm248af6dcc1545"), amountRaisedPaise: 550_00, status: "Funded", daysAgo: 5, beneficiaryFirstName: "Pooja", ageGroup: "5 to 8", beneficiaryGroup: "Children", story: "Pooja wants a pink sweater for the morning walk to class.", mediaKey: "wish-media/seed-pooja.jpg", ...funded(1) }),
    entry("ngo-ujala", { kind: "Wish", item: "Drawing set", itemKeyword: "Toy", quantity: 1, unitPricePaise: 277_00, mrpPaise: 999_00, priceLink: fk("/andrixa-colouring-pencils-set-crayon-oil-pastel-colours/p/itm68f4b48e961ea"), amountRaisedPaise: 277_00, status: "Delivered", daysAgo: 20, beneficiaryFirstName: "Neha", ageGroup: "9 to 12", beneficiaryGroup: "Children", story: "Neha draws on old newspaper and wants real colours.", mediaKey: "wish-media/seed-neha.jpg", ...funded(15), orderedAt: day(14), proofKey: "proof/seed-neha.jpg", proofLabels: ["Toy", "Art", "Child"], proofCheck: "Match", deliveredAt: day(10) }),
  ];

  const ledger: SeedLedgerRow[] = [
    { type: "In", amountPaise: 5_000_00, note: "Santa Fund gift", day: day(6) },
    { type: "In", amountPaise: 7_000_00, note: "Santa Fund gift", day: day(4) },
    { type: "In", amountPaise: 3_000_00, note: "Santa Fund gift", day: day(1) },
  ];

  return { ngos, entries, fund: { balancePaise: 15_000_00, lastPayoutDay: day(1) }, ledger };
}
