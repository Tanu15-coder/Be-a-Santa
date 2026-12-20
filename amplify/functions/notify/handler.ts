import type { AttributeValue as LambdaAttributeValue, DynamoDBStreamEvent } from "aws-lambda";
import { DynamoDBClient, type AttributeValue } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import type { Entry } from "../../../src/types/models";
import { buildNotifications, notifiableChange } from "../../../src/lib/notify";

// DynamoDB Streams: one stream record per Entry write. When the status moves to Funded,
// Ordered, Delivered or Flagged, tell the NGO and everyone who gave to that entry.

const db = DynamoDBDocumentClient.from(new DynamoDBClient(), { marshallOptions: { removeUndefinedValues: true } });

const T = {
  ngo: process.env.NGO_TABLE!,
  donation: process.env.DONATION_TABLE!,
  notification: process.env.NOTIFICATION_TABLE!,
};

const read = (image?: Record<string, LambdaAttributeValue>) =>
  image ? (unmarshall(image as Record<string, AttributeValue>) as Entry) : undefined;

async function ngoOwner(ngoId: string): Promise<string | undefined> {
  const got = await db.send(new GetCommand({ TableName: T.ngo, Key: { id: ngoId }, ProjectionExpression: "#o", ExpressionAttributeNames: { "#o": "owner" } }));
  return got.Item?.owner as string | undefined;
}

/** The donors who paid towards this entry. Tables are small for the demo, so this is a filtered Scan. */
async function donorsOf(entryId: string): Promise<string[]> {
  const donors: string[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const page = await db.send(
      new ScanCommand({
        TableName: T.donation,
        FilterExpression: "entryId = :e AND #s = :paid",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":e": entryId, ":paid": "Paid" },
        ProjectionExpression: "donorId",
        ExclusiveStartKey: start,
      }),
    );
    for (const item of page.Items ?? []) if (item.donorId) donors.push(item.donorId as string);
    start = page.LastEvaluatedKey;
  } while (start);
  return donors;
}

export const handler = async (event: DynamoDBStreamEvent) => {
  let written = 0;
  for (const record of event.Records) {
    const before = read(record.dynamodb?.OldImage);
    const after = read(record.dynamodb?.NewImage);
    const status = notifiableChange(before, after);
    if (!after || !status) continue;

    const [owner, donors] = await Promise.all([ngoOwner(after.ngoId), donorsOf(after.id)]);
    const now = new Date().toISOString();
    for (const row of buildNotifications(after, status, owner, donors)) {
      // The id is stable, so a retried batch overwrites the same row.
      await db.send(
        new PutCommand({
          TableName: T.notification,
          Item: { ...row, read: false, __typename: "Notification", createdAt: now, updatedAt: now },
        }),
      );
      written++;
    }
  }
  console.log(`notify: ${event.Records.length} records, ${written} notifications`);
};
