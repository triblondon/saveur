/** Home screen icons and full-screen Apple launch images derived from the Saveur monogram. */

import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { background, startupImages } from "../src/lib/launch.ts";

await mkdir("public/launch", { recursive: true });
const icon = sharp("public/saveur.png");
for (const size of [32, 180, 192]) {
  await icon.clone().resize(size).toFile(`public/launch/icon-${size}.png`);
}

for (const { width, height, scale, url } of startupImages) {
  const mark = await icon.clone().resize(160 * scale).toBuffer();
  await sharp({ create: { width, height, channels: 3, background } })
    .composite([{ input: mark }])
    .removeAlpha()
    .png()
    .toFile(`public${url}`);
}
