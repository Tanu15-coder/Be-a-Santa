import { copyFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ASSETS_DIR = path.resolve("docs/assets");
const RAW_DIR = path.join(ASSETS_DIR, "raw");
const GALLERY_FILES = [
  "donation_page.png",
  "leaderboard.png",
  "rekognition.png",
  "dashboard.png",
];
const TARGET_WIDTH = 1600;
const TARGET_HEIGHT = 900;

await mkdir(RAW_DIR, { recursive: true });

for (const name of GALLERY_FILES) {
  const outputPath = path.join(ASSETS_DIR, name);
  const rawPath = path.join(RAW_DIR, name);

  if (!existsSync(rawPath)) {
    if (!existsSync(outputPath)) {
      throw new Error(`Missing source screenshot: ${outputPath}`);
    }
    await copyFile(outputPath, rawPath);
    console.log(`Backed up original -> docs/assets/raw/${name}`);
  }

  await sharp(rawPath)
    .resize(TARGET_WIDTH, TARGET_HEIGHT, { fit: "cover", position: "top" })
    .png()
    .toFile(outputPath);

  const meta = await sharp(outputPath).metadata();
  console.log(`Normalized docs/assets/${name} -> ${meta.width}x${meta.height}`);
}
