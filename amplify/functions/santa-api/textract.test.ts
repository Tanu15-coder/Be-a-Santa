import { describe, expect, it } from "vitest";
import { readDocuments } from "./textract";

type Command = { input: { Document: { S3Object: { Bucket: string; Name: string } } } };

/** A stand-in for Textract: each key maps to its lines of text, or to an error. */
function fakeTextract(pages: Record<string, string[] | Error>) {
  const asked: string[] = [];
  const send = async (command: Command) => {
    const key = command.input.Document.S3Object.Name;
    asked.push(key);
    const page = pages[key];
    if (page instanceof Error) throw page;
    return { Blocks: [{ BlockType: "PAGE" }, ...page.map((Text) => ({ BlockType: "LINE", Text })), { BlockType: "WORD", Text: "ignored" }] };
  };
  return { client: { send } as never, asked };
}

describe("readDocuments", () => {
  it("joins the LINE blocks of every readable document", async () => {
    const { client, asked } = fakeTextract({ "ngo-docs/a.pdf": ["GULMOHAR TRUST", "PAN AAATG1234K"], "ngo-docs/b.jpg": ["Reg No 12"] });
    const out = await readDocuments(client, "bucket", ["ngo-docs/a.pdf", "ngo-docs/b.jpg"]);
    expect(out).toEqual({ text: "GULMOHAR TRUST\nPAN AAATG1234K\nReg No 12", read: 2, failed: 0 });
    expect(asked).toEqual(["ngo-docs/a.pdf", "ngo-docs/b.jpg"]);
  });

  it("counts a document Textract rejects, or a file type it can't read, as failed", async () => {
    const unsupported = Object.assign(new Error("multi-page"), { name: "UnsupportedDocumentException" });
    const { client, asked } = fakeTextract({ "ngo-docs/long.pdf": unsupported, "ngo-docs/ok.png": ["Hello"] });
    const out = await readDocuments(client, "bucket", ["ngo-docs/long.pdf", "ngo-docs/form.docx", "ngo-docs/ok.png"]);
    expect(out).toEqual({ text: "Hello", read: 1, failed: 2 });
    expect(asked).not.toContain("ngo-docs/form.docx");
  });
});
