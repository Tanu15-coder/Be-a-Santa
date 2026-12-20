import type { Entry, FundState, Ngo } from "../types/models";
import { addDays, todayIST } from "../lib/dates";

// Made-up sample data shaped like the planned schema. None of these organizations are real.
// Delete this folder once every page reads from Amplify.

const today = todayIST();
const ago = (days: number) => addDays(today, -days);

export const mockNgos: Ngo[] = [
  {
    id: "ngo-1", owner: "user-ngo", name: "Gulmohar Bal Ashram", type: "Orphanage", city: "Jaipur",
    regNumber: "SAMPLE-001", contactPhone: "0000000001", address: "14 Sample Marg, Jaipur, Rajasthan", about: "A home for 42 children, open since 2009.",
    childrenCount: 42, elderlyCount: 0, otherCount: 0, has80G: true,
    docKeys: ["ngo-docs/sample-registration.pdf"], introMediaKeys: [], status: "Approved",
    demandsCompleted: 1, demandsTotal: 4,
  },
  {
    id: "ngo-2", owner: "user-ngo-2", name: "Saanjh Old Age Home", type: "OldAgeHome", city: "Karauli",
    regNumber: "SAMPLE-002", contactPhone: "0000000002", address: "Sample Road, Karauli, Rajasthan", about: "Care and company for 27 older people with no family nearby.",
    childrenCount: 0, elderlyCount: 27, otherCount: 0, has80G: false,
    docKeys: ["ngo-docs/saanjh-registration.pdf"], introMediaKeys: [], status: "Pending",
    demandsCompleted: 0, demandsTotal: 0,
  },
  {
    id: "ngo-3", owner: "user-ngo-3", name: "Raahat Night Shelter", type: "Shelter", city: "Jaipur",
    regNumber: "SAMPLE-003", contactPhone: "0000000003", address: "Sample Circle, Jaipur, Rajasthan", about: "Beds and hot meals for people sleeping outside in winter.",
    childrenCount: 6, elderlyCount: 11, otherCount: 48, has80G: true,
    docKeys: ["ngo-docs/raahat-registration.pdf", "ngo-docs/raahat-80g.pdf"], introMediaKeys: [], status: "Approved",
    demandsCompleted: 2, demandsTotal: 3,
  },
];

export const mockEntries: Entry[] = [
  {
    id: "entry-1", ngoId: "ngo-1", ngoName: "Gulmohar Bal Ashram", ngoCity: "Jaipur", kind: "Demand", item: "Woollen blankets", itemKeyword: "Blanket", quantity: 42,
    unitPricePaise: 450_00, amountAskedPaise: 18_900_00, amountRaisedPaise: 7_400_00, mrpPaise: 599_00,
    priceLink: "https://example.com/woollen-blanket", status: "PartlyFunded", createdAt: ago(9),
  },
  {
    id: "entry-2", ngoId: "ngo-1", ngoName: "Gulmohar Bal Ashram", ngoCity: "Jaipur", kind: "Wish", item: "Science kit", itemKeyword: "Toy", quantity: 1,
    unitPricePaise: 1_200_00, amountAskedPaise: 1_200_00, amountRaisedPaise: 1_200_00, mrpPaise: 1_499_00,
    priceLink: "https://example.com/science-kit", beneficiaryFirstName: "Riya", ageGroup: "9 to 12",
    story: "Riya loves experiments and wants to make a volcano for her friends.",
    status: "Funded", createdAt: ago(6), fundedAt: ago(1), orderBy: addDays(today, 2), proofDue: addDays(today, 14),
  },
  {
    id: "entry-3", ngoId: "ngo-1", ngoName: "Gulmohar Bal Ashram", ngoCity: "Jaipur", kind: "Wish", item: "Winter jacket", itemKeyword: "Jacket", quantity: 1,
    unitPricePaise: 1_850_00, amountAskedPaise: 1_850_00, amountRaisedPaise: 1_850_00, mrpPaise: 2_199_00,
    priceLink: "https://example.com/jacket", beneficiaryFirstName: "Aman", ageGroup: "13 to 17",
    story: "Aman cycles to school before sunrise and has outgrown his old jacket.",
    status: "Ordered", orderedAt: ago(3), createdAt: ago(14), fundedAt: ago(5), orderBy: ago(2), proofDue: addDays(today, 10),
  },
  {
    id: "entry-4", ngoId: "ngo-1", ngoName: "Gulmohar Bal Ashram", ngoCity: "Jaipur", kind: "Demand", item: "School shoes", itemKeyword: "Shoes", quantity: 20,
    unitPricePaise: 620_00, amountAskedPaise: 12_400_00, amountRaisedPaise: 0, mrpPaise: 799_00,
    priceLink: "https://example.com/shoes", status: "Open", createdAt: ago(2),
  },
  {
    id: "entry-5", ngoId: "ngo-3", ngoName: "Raahat Night Shelter", ngoCity: "Jaipur", kind: "Demand", item: "Fleece blankets", itemKeyword: "Blanket", quantity: 30,
    unitPricePaise: 380_00, amountAskedPaise: 11_400_00, amountRaisedPaise: 11_400_00, mrpPaise: 450_00,
    priceLink: "https://example.com/fleece", status: "Flagged", createdAt: ago(28), fundedAt: ago(18),
    orderBy: ago(15), orderedAt: ago(16), proofDue: ago(3), proofKey: "proof/sample-mismatch.jpg",
    proofLabels: ["Chair", "Furniture", "Room"], proofCheck: "Mismatch",
  },
];

export const mockFund: FundState = { balancePaise: 15_000_00, lastPayoutDay: ago(1) };
