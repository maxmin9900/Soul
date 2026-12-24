#!/usr/bin/env node
/**
 * Puts the Tesseract runtime next to the app so document scanning never
 * reaches out to a CDN.
 *
 * Two reasons this matters more than convenience: the images being read are
 * photographs of people's national ID cards, so nothing about them should
 * leave the machine; and the deployment sits behind networking we do not
 * control, where a CDN fetch is a coin toss.
 *
 * The runtime files come from node_modules at build time rather than being
 * committed — they are 7MB of someone else's build output. Only the Persian
 * language data, which is not on npm, lives in the repository.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "ocr");
mkdirSync(out, { recursive: true });

const files = [
  ["node_modules/tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"],
  ["node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm", "tesseract-core-simd-lstm.wasm"],
  ["node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
  ["node_modules/tesseract.js-core/tesseract-core-lstm.wasm", "tesseract-core-lstm.wasm"],
];

let copied = 0;
for (const [from, to] of files) {
  const src = join(root, from);
  if (!existsSync(src)) {
    console.warn(`[ocr] missing ${from} — document scanning will fall back to the checks that need no model.`);
    continue;
  }
  copyFileSync(src, join(out, to));
  copied++;
}

if (!existsSync(join(out, "fas.traineddata.gz"))) {
  console.warn("[ocr] fas.traineddata.gz is missing from public/ocr — scanning will be skipped.");
}

console.log(`[ocr] ${copied}/${files.length} runtime files in public/ocr`);
