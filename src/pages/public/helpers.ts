import type { WishFeedRow } from "../../lib/backend";
import type { Entry, ItemKeyword } from "../../types/models";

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

export const ITEM_TONE: Record<ItemKeyword, string> = {
  Blanket: "tone-mint",
  Jacket: "tone-marigold",
  Sweater: "tone-pink",
  Shoes: "tone-mint",
  Book: "tone-pink",
  Toy: "tone-mint",
  Food: "tone-pink",
  Bag: "tone-marigold",
  Other: "tone-pink",
};

export const entryPath = (e: { id: string; kind: Entry["kind"] }) => (e.kind === "Wish" ? `/wishes/${e.id}` : `/needs/${e.id}`);

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export function needName(e: Pick<Entry, "kind" | "item" | "quantity" | "beneficiaryFirstName">): string {
  if (e.kind === "Wish") return `${e.beneficiaryFirstName ?? "A child"}'s ${lowerFirst(e.item)}`;
  return e.quantity > 1 ? `${e.quantity} ${lowerFirst(e.item)}` : e.item;
}

export type WishLike = Pick<
  WishFeedRow,
  "ngoName" | "ngoCity" | "item" | "itemKeyword" | "beneficiaryFirstName" | "ageGroup" | "story" | "mediaKey" | "videoKey" | "amountAskedPaise" | "amountRaisedPaise"
> & { id: string };

/** Demo wishes that show the Story tag without a video file, so the feature can be seen. */
const DEMO_STORIES = ["seed-entry-9", "seed-entry-13"];

export const hasStory = (w: { id: string; videoKey?: string }) => Boolean(w.videoKey) || DEMO_STORIES.includes(w.id);

export const rowToWish = (r: WishFeedRow): WishLike => ({ ...r, id: r.entryId });

export function peopleLine(n: { childrenCount: number; elderlyCount: number; otherCount: number }): string {
  const parts = [
    n.childrenCount && `${n.childrenCount} children`,
    n.elderlyCount && `${n.elderlyCount} elderly`,
    n.otherCount && `${n.otherCount} others`,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "No numbers shared yet";
}

export const isDelivered = (e: Pick<Entry, "status">) => e.status === "Delivered" || e.status === "Closed";
