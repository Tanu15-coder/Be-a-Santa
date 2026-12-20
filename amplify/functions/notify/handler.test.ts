import { marshall } from "@aws-sdk/util-dynamodb";
import type { DynamoDBStreamEvent } from "aws-lambda";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sent: { name: string; input: Record<string, unknown> }[] = [];

vi.mock("@aws-sdk/lib-dynamodb", async (original) => {
  const real = await original<typeof import("@aws-sdk/lib-dynamodb")>();
  const send = async (command: { constructor: { name: string }; input: Record<string, unknown> }) => {
    sent.push({ name: command.constructor.name, input: command.input });
    if (command.constructor.name === "GetCommand") return { Item: { owner: "ngo-owner" } };
    if (command.constructor.name === "ScanCommand") return { Items: [{ donorId: "d1" }, { donorId: "d2" }, { donorId: "d1" }] };
    return {};
  };
  return { ...real, DynamoDBDocumentClient: { from: () => ({ send }) } };
});

process.env.NOTIFICATION_TABLE = "Notification";
const { handler } = await import("./handler");

const entry = { id: "e1", ngoId: "n1", ngoName: "Gulmohar", item: "Jacket", kind: "Wish", beneficiaryFirstName: "Riya" };
const record = (oldStatus: string | null, newStatus: string) =>
  ({
    eventName: oldStatus ? "MODIFY" : "INSERT",
    dynamodb: {
      ...(oldStatus && { OldImage: marshall({ ...entry, status: oldStatus }) }),
      NewImage: marshall({ ...entry, status: newStatus }),
    },
  }) as unknown as DynamoDBStreamEvent["Records"][number];

describe("notify handler", () => {
  beforeEach(() => {
    sent.length = 0;
  });

  it("writes a notification for the NGO and each donor when an entry becomes Funded", async () => {
    await handler({ Records: [record("PartlyFunded", "Funded")] });
    const puts = sent.filter((c) => c.name === "PutCommand").map((c) => c.input.Item as Record<string, unknown>);
    expect(puts.map((p) => p.userId)).toEqual(["ngo-owner", "d1", "d2"]);
    expect(puts.every((p) => p.__typename === "Notification" && p.read === false)).toBe(true);
    expect(sent.find((c) => c.name === "PutCommand")?.input.TableName).toBe("Notification");
  });

  it("does nothing when the status didn't reach a notified one", async () => {
    await handler({ Records: [record("Open", "PartlyFunded"), record("Funded", "Funded")] });
    expect(sent).toEqual([]);
  });
});
