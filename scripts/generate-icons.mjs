#!/usr/bin/env node
/**
 * Generates the PWA icons (192 / 512 / maskable-512) in public/icons/.
 *
 * Pure-Node PNG encoder (zlib + a tiny CRC32 table) so regenerating icons
 * after a rebrand needs no image tooling: edit the palette or the letters
 * below, run `node scripts/generate-icons.mjs`, commit the PNGs.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/* Brand palette — keep in sync with src/app/globals.css */
const LAVENDER = [194, 147, 241];
const INK = [45, 35, 64];
const MINT = [168, 230, 207];
const WHITE = [255, 255, 255];

/**
 * The mark is a stylized QR tile: a white rounded square holding a
 * deterministic QR-like module pattern (finder squares in three corners,
 * a mint center module), on the lavender brand field.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

/** Deterministic module pattern so every regeneration draws the same "code". */
function moduleOn(x, y) {
  let hash = (x * 374761393 + y * 668265263) >>> 0;
  hash = (hash ^ (hash >>> 13)) >>> 0;
  hash = (hash * 1274126177) >>> 0;
  return ((hash ^ (hash >>> 16)) >>> 0) % 100 < 42;
}

function inFinder(x, y, modules) {
  const near = (fx, fy) =>
    x >= fx - 1 && x < fx + 8 && y >= fy - 1 && y < fy + 8;
  return (
    near(0, 0) ||
    near(modules - 7, 0) ||
    near(0, modules - 7)
  );
}

function finderOn(x, y, modules) {
  // Returns true/false inside a finder square, null outside all three.
  const local = (fx, fy) => {
    const lx = x - fx;
    const ly = y - fy;
    if (lx < 0 || ly < 0 || lx >= 7 || ly >= 7) return null;
    const border = lx === 0 || lx === 6 || ly === 0 || ly === 6;
    const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
    return border || core;
  };

  return (
    local(0, 0) ??
    local(modules - 7, 0) ??
    local(0, modules - 7)
  );
}

function isInRoundedRect(x, y, left, top, right, bottom, radius) {
  if (x < left || x > right || y < top || y > bottom) return false;

  const cornerX = x < left + radius ? left + radius : x > right - radius ? right - radius : null;
  const cornerY = y < top + radius ? top + radius : y > bottom - radius ? bottom - radius : null;

  if (cornerX === null || cornerY === null) return true;

  const dx = x - cornerX;
  const dy = y - cornerY;
  return dx * dx + dy * dy <= radius * radius;
}

/** Renders the QR tile mark on a lavender field. `scale` shrinks the tile (maskable safe zone). */
function render(size, scale) {
  const pixels = Buffer.alloc(size * size * 3);

  const setPixel = (x, y, [r, g, b]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const offset = (y * size + x) * 3;
    pixels[offset] = r;
    pixels[offset + 1] = g;
    pixels[offset + 2] = b;
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Gentle diagonal wash from lavender toward a deeper lavender.
      const t = (x + y) / (2 * size);
      setPixel(x, y, [
        Math.round(LAVENDER[0] + (161 - LAVENDER[0]) * t),
        Math.round(LAVENDER[1] + (120 - LAVENDER[1]) * t),
        Math.round(LAVENDER[2] + (232 - LAVENDER[2]) * t),
      ]);
    }
  }

  // White rounded tile, centered, holding the code.
  const tileSize = Math.round(size * 0.62 * scale);
  const tileLeft = Math.round((size - tileSize) / 2);
  const tileTop = tileLeft;
  const tileRight = tileLeft + tileSize;
  const tileBottom = tileTop + tileSize;
  const tileRadius = Math.round(tileSize * 0.18);

  for (let y = tileTop; y <= tileBottom; y += 1) {
    for (let x = tileLeft; x <= tileRight; x += 1) {
      if (isInRoundedRect(x, y, tileLeft, tileTop, tileRight, tileBottom, tileRadius)) {
        setPixel(x, y, WHITE);
      }
    }
  }

  // QR modules inside the tile, with a quiet zone around the pattern.
  const modules = 21;
  const padding = Math.round(tileSize * 0.11);
  const codeSize = tileSize - padding * 2;
  const codeLeft = tileLeft + padding;
  const codeTop = tileTop + padding;
  const moduleSize = codeSize / modules;

  for (let my = 0; my < modules; my += 1) {
    for (let mx = 0; mx < modules; mx += 1) {
      const isCenter =
        mx >= 9 && mx <= 11 && my >= 9 && my <= 11;
      const finder = finderOn(mx, my, modules);
      const on =
        isCenter ||
        (finder ?? (inFinder(mx, my, modules) ? false : moduleOn(mx, my)));
      if (!on) continue;
      const color = isCenter ? MINT : INK;

      const x0 = Math.floor(codeLeft + mx * moduleSize);
      const x1 = Math.floor(codeLeft + (mx + 1) * moduleSize);
      const y0 = Math.floor(codeTop + my * moduleSize);
      const y1 = Math.floor(codeTop + (my + 1) * moduleSize);

      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          setPixel(x, y, color);
        }
      }
    }
  }

  return pixels;
}

function encodePng(size, rgb) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: truecolor RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 3;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgb.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

const outputs = [
  { file: "icon-192.png", size: 192, scale: 1 },
  { file: "icon-512.png", size: 512, scale: 1 },
  { file: "icon-maskable-512.png", size: 512, scale: 0.68 },
];

for (const { file, size, scale } of outputs) {
  const png = encodePng(size, render(size, scale));
  fs.writeFileSync(path.join(outDir, file), png);
  console.log(`Wrote public/icons/${file} (${png.length} bytes)`);
}
