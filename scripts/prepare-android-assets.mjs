import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";

await mkdir("assets", { recursive: true });

// Always use the approved, original AURIX brand assets from the repository.
const iconSource = await readFile("public/brand/aurix-icon.png");
const logoSource = await readFile("public/brand/aurix-logo.png");

// Android launcher icon: preserve the original AURIX mark and transparency.
await sharp(iconSource)
  .rotate()
  .resize(1024, 1024, { fit: "contain", background: { r: 8, g: 9, b: 12, alpha: 0 } })
  .png()
  .toFile("assets/icon.png");

// Native launch screen: show only the original AURIX wordmark on the dark brand
// background. No extra text, invented logo, or decorative substitute elements.
const splashSize = 2732;
const logo = await sharp(logoSource)
  .rotate()
  .resize(2200, 1500, { fit: "inside", withoutEnlargement: false })
  .png()
  .toBuffer();

await sharp({
  create: {
    width: splashSize,
    height: splashSize,
    channels: 4,
    background: { r: 8, g: 9, b: 12, alpha: 1 }
  }
})
  .composite([{ input: logo, gravity: "centre" }])
  .png()
  .toFile("assets/splash.png");
