// Generates the app icons (no dependencies): four rounded tiles in the language colours.
// Usage: node tools/make-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [14, 16, 19];
const TILES = [[214, 51, 108], [47, 158, 68], [28, 126, 214], [232, 89, 12]]; // ES IT FR PT

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const pad = size * 0.2, gap = size * 0.05, tile = (size - 2 * pad - gap) / 2, r = tile * 0.22;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let col = BG;
      for (let t = 0; t < 4; t++) {
        const tx = pad + (t % 2) * (tile + gap), ty = pad + Math.floor(t / 2) * (tile + gap);
        const px = x + 0.5, py = y + 0.5;
        if (px < tx || px > tx + tile || py < ty || py > ty + tile) continue;
        const cx = Math.min(Math.max(px, tx + r), tx + tile - r), cy = Math.min(Math.max(py, ty + r), ty + tile - r);
        if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) { col = TILES[t]; break; }
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}
const out = new URL('../app/icons/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('icon-192.png', out), png(192));
writeFileSync(new URL('icon-512.png', out), png(512));
writeFileSync(new URL('apple-touch-icon.png', out), png(180));
console.log('icons written');
