import { DetectDocumentTextCommand, type TextractClient } from "@aws-sdk/client-textract";
import { textractCanRead } from "../../../src/lib/docCheck";

/** At most this many documents per check, to keep the call quick and cheap. */
export const MAX_DOCS = 5;

/**
 * Reads every line of text from the NGO's registration documents in S3.
 * A document Textract can't read (a multi-page PDF, a Word file) is counted as failed, not thrown.
 */
export async function readDocuments(textract: Pick<TextractClient, "send">, bucket: string, keys: string[]) {
  let read = 0;
  let failed = 0;
  const lines: string[] = [];
  for (const key of keys.slice(0, MAX_DOCS)) {
    if (!textractCanRead(key)) {
      failed++;
      continue;
    }
    try {
      const res = await textract.send(new DetectDocumentTextCommand({ Document: { S3Object: { Bucket: bucket, Name: key } } }));
      lines.push(...(res.Blocks ?? []).filter((b) => b.BlockType === "LINE" && b.Text).map((b) => b.Text!));
      read++;
    } catch (e) {
      console.warn(`Textract could not read ${key}`, e);
      failed++;
    }
  }
  return { text: lines.join("\n"), read, failed: failed + Math.max(0, keys.length - MAX_DOCS) };
}
