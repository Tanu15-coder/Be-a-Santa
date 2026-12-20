import { useLoad } from "../../components/useLoad";
import { backend, type WishFeedRow } from "../../lib/backend";
import { currentDay, todayIST } from "../../lib/dates";
import type { Entry, ItemKeyword } from "../../types/models";

// Helpers shared by the public pages and My gifts.

export const ITEM_ICON: Record<ItemKeyword, string> = {
  Blanket: "🛏️",
  Jacket: "🧥",
  Sweater: "🧶",
  Shoes: "👟",
  Book: "📚",
  Toy: "🧸",
  Food: "🍲",
  Bag: "🎒",
  Other: "🎁",
};

export const ITEM_LABEL: Record<ItemKeyword, string> = {
  Blanket: "Blankets",
  Jacket: "Jackets",
  Sweater: "Sweaters",
  Shoes: "Shoes",
  Book: "Books",
  Toy: "Toys and kits",
  Food: "Food",
  Bag: "Bags",
  Other: "Other",
};

/** Item illustrations from the Figma design, in public/items/, and the card colour behind each. */
export const ITEM_ART: Record<ItemKeyword, { src: string; tone: "berry" | "pine" | "gold" }> = {
  Blanket: { src: "/items/blanket.png", tone: "gold" },
  Jacket: { src: "/items/jacket.png", tone: "pine" },
  Sweater: { src: "/items/sweater.png", tone: "gold" },
  Shoes: { src: "/items/shoes.png", tone: "pine" },
  Book: { src: "/items/book.png", tone: "gold" },
  Toy: { src: "/items/kit.png", tone: "pine" },
  Food: { src: "/items/sack.png", tone: "gold" },
  Bag: { src: "/items/bag.png", tone: "gold" },
  Other: { src: "/items/blanket.png", tone: "gold" },
};

/** The day the app treats as today: the admin's demo date when set. */
export function useToday(): string {
  const { data } = useLoad(() => backend.getFundState());
  return data ? currentDay(data) : todayIST();
}

/** Where an entry's own page is. */
export const entryPath = (e: { id: string; kind: Entry["kind"] }) => (e.kind === "Wish" ? `/wishes/${e.id}` : `/needs/${e.id}`);

/** "Riya, 9 to 12" for a wish, "20 Pillows" for a demand. */
export function entryTitle(e: Pick<Entry, "kind" | "item" | "quantity" | "beneficiaryFirstName" | "ageGroup">): string {
  if (e.kind === "Wish") return `${e.beneficiaryFirstName ?? "A child"}${e.ageGroup ? `, ${e.ageGroup}` : ""}`;
  return `${e.quantity > 1 ? `${e.quantity} ` : ""}${e.item}`;
}

export type WishLike = Pick<
  WishFeedRow,
  "ngoName" | "ngoCity" | "item" | "itemKeyword" | "beneficiaryFirstName" | "ageGroup" | "story" | "mediaKey" | "videoKey" | "amountAskedPaise" | "amountRaisedPaise"
> & { id: string };

export const rowToWish = (r: WishFeedRow): WishLike => ({ ...r, id: r.entryId });

/** Small "people cared for" line: "42 children, 11 elderly, 48 others". */
export function peopleLine(n: { childrenCount: number; elderlyCount: number; otherCount: number }): string {
  const parts = [
    n.childrenCount && `${n.childrenCount} children`,
    n.elderlyCount && `${n.elderlyCount} elderly`,
    n.otherCount && `${n.otherCount} others`,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "No numbers shared yet";
}
