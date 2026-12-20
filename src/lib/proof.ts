import type { ItemKeyword, ProofCheck } from "../types/models";

// Rekognition label match for delivery proof (Build Spec, submitProof). Tanu adjusts these lists
// to what Rekognition actually returns for a real blanket photo and an unrelated one.
export const PROOF_LABELS: Record<ItemKeyword, string[]> = {
  Blanket: ["Blanket", "Quilt", "Bedding", "Linen", "Fleece"],
  Jacket: ["Jacket", "Coat", "Clothing", "Apparel"],
  Sweater: ["Sweater", "Knitwear", "Clothing", "Apparel"],
  Shoes: ["Shoe", "Footwear", "Sneaker", "Boot"],
  Book: ["Book", "Publication"],
  Toy: ["Toy", "Doll", "Teddy Bear"],
  Food: ["Food", "Grain", "Produce", "Grocery"],
  Bag: ["Bag", "Backpack", "Handbag"],
  Other: [],
};

export const isVideoKey = (key: string) => /\.(mp4|mov|webm)$/i.test(key);

/** Match when any label is in the keyword's list (case-insensitive). Other and videos always go to an admin. */
export function proofCheck(itemKeyword: ItemKeyword, labels: string[], proofKey = ""): ProofCheck {
  if (itemKeyword === "Other" || isVideoKey(proofKey)) return "Manual";
  const wanted = new Set(PROOF_LABELS[itemKeyword].map((l) => l.toLowerCase()));
  return labels.some((l) => wanted.has(l.toLowerCase())) ? "Match" : "Mismatch";
}
