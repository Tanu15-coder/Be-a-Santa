import type { Entry, EntryStatus } from "../types/models";

// What the notify Lambda (amplify/functions/notify) writes when an entry changes status.
// It runs on the Entry table's DynamoDB stream, so every path that changes a status
// (giving, the Santa Fund payout, ordering, proof, admin review) notifies the same way.

/** The statuses worth telling people about. */
export const NOTIFY_STATUSES = ["Funded", "Ordered", "Delivered", "Flagged"] as const satisfies readonly EntryStatus[];
export type NotifyStatus = (typeof NOTIFY_STATUSES)[number];

export type Audience = "ngo" | "donor";

type EntryFacts = Pick<Entry, "id" | "item" | "kind" | "status" | "beneficiaryFirstName" | "ngoName">;

/** The status the entry has just moved to, if it is one we notify about. */
export function notifiableChange(before: Pick<Entry, "status"> | undefined, after: Pick<Entry, "status"> | undefined): NotifyStatus | null {
  if (!after || before?.status === after.status) return null;
  return (NOTIFY_STATUSES as readonly string[]).includes(after.status) ? (after.status as NotifyStatus) : null;
}

function label(entry: EntryFacts): string {
  return entry.kind === "Wish" && entry.beneficiaryFirstName ? `${entry.beneficiaryFirstName}'s ${entry.item}` : entry.item;
}

/** The sentence one person sees. */
export function notificationText(entry: EntryFacts, status: NotifyStatus, audience: Audience): string {
  const what = label(entry);
  if (audience === "ngo") {
    switch (status) {
      case "Funded":
        return `${what} is fully funded. Order it within 3 days and mark it ordered.`;
      case "Ordered":
        return `You marked ${what} as ordered. Upload the delivery photo once it arrives.`;
      case "Delivered":
        return `The delivery photo for ${what} is accepted. Thank you!`;
      case "Flagged":
        return `The delivery photo for ${what} needs an admin's review.`;
    }
  }
  switch (status) {
    case "Funded":
      return `${what} at ${entry.ngoName} is fully funded, thanks to you.`;
    case "Ordered":
      return `${entry.ngoName} has ordered ${what}.`;
    case "Delivered":
      return `${what} has been delivered. See the photo on My gifts.`;
    case "Flagged":
      return `The delivery photo for ${what} is being checked by an admin.`;
  }
}

/** A stable id, so a stream record delivered twice writes the same row instead of a second one. */
export function notificationId(entryId: string, status: NotifyStatus, userId: string): string {
  return `${entryId}#${status}#${userId}`;
}

export interface NotificationRow {
  id: string;
  userId: string;
  entryId: string;
  text: string;
}

/** Every row to write: one for the NGO's owner and one per distinct donor. */
export function buildNotifications(
  entry: EntryFacts,
  status: NotifyStatus,
  ngoOwner: string | undefined,
  donorIds: string[],
): NotificationRow[] {
  const rows: NotificationRow[] = [];
  const add = (userId: string, audience: Audience) =>
    rows.push({ id: notificationId(entry.id, status, userId), userId, entryId: entry.id, text: notificationText(entry, status, audience) });
  if (ngoOwner) add(ngoOwner, "ngo");
  for (const donor of new Set(donorIds)) if (donor !== ngoOwner) add(donor, "donor");
  return rows;
}
