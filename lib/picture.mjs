// A small picture for every edit, out of the previews YouTube shows above its own timeline, and which edges of a film are black.

import { ask } from './net.mjs';

// The brightness of a baseline JPEG, one number per pixel.
export function luma(b) {
  const u16 = i => b[i] << 8 | b[i + 1], quant = [], tables = []; let w, h, parts, restart = 0, p = 2;
  for (;;) {
    const kind = b[p + 1], end = p + 2 + u16(p + 2); let i = p + 4; p = end;
    if (kind === 0xDB) while (i < end) { const t = b[i++], q = quant[t & 15] = []; for (let k = 0; k < 64; k++, i += t >> 4 ? 2 : 1) q[k] = t >> 4 ? u16(i) : b[i] }
    else if (kind === 0xC4) while (i < end) { const map = tables[b[i++]] = new Map(), counts = b.subarray(i, i += 16); let code = 0; for (let n = 1; n <= 16; n++, code <<= 1) for (let k = 0; k < counts[n - 1]; k++) map.set(n << 16 | code++, b[i++]) }
    else if (kind === 0xC0) { h = u16(i + 1); w = u16(i + 3); parts = Array.from({ length: b[i + 5] }, (_, k) => ({ id: b[i + 6 + k*3], x: b[i + 7 + k*3] >> 4, y: b[i + 7 + k*3] & 15, q: b[i + 8 + k*3], dc: 0 })) }
    else if (kind === 0xDD) restart = u16(i);
    else if (kind === 0xDA) { for (let k = 0; k < b[i]; k++) { const part = parts.find(x => x.id === b[i + 1 + k*2]), t = b[i + 2 + k*2]; part.dcs = tables[t >> 4]; part.acs = tables[16 | t & 15] } break }
    else if (kind > 0xC0 && kind < 0xC4) throw new Error('not a baseline JPEG');
  }
  let bits = 0, left = 0; const bit = () => { if (!left) { bits = b[p++]; if (bits === 0xFF) { if (b[p] === 0) p++; else { p--; bits = 0 } } left = 8 } return bits >> --left & 1 };
  const symbol = map => { let code = 0; for (let n = 1; n <= 16; n++) { code = code << 1 | bit(); const s = map.get(n << 16 | code); if (s !== undefined) return s } throw new Error('broken JPEG') };
  const number = n => { let v = 0; for (let k = 0; k < n; k++) v = v << 1 | bit(); return n && v < 1 << n - 1 ? v - (1 << n) + 1 : v };
  const mx = Math.max(...parts.map(x => x.x)), my = Math.max(...parts.map(x => x.y)), across = Math.ceil(w/8/mx), down = Math.ceil(h/8/my), out = new Uint8Array(w*h), block = new Float32Array(64), half = new Float32Array(64);
  for (let unit = 0; unit < across*down; unit++) {
    if (restart && unit && unit % restart === 0) { left = 0; while (!(b[p] === 0xFF && b[p + 1] >= 0xD0 && b[p + 1] <= 0xD7)) p++; p += 2; for (const x of parts) x.dc = 0 }
    for (const part of parts) for (let y = 0; y < part.y; y++) for (let x = 0; x < part.x; x++) {
      const q = quant[part.q], first = part === parts[0]; block.fill(0); block[0] = (part.dc += number(symbol(part.dcs)))*q[0];
      for (let k = 1; k < 64; k++) { const s = symbol(part.acs), n = s & 15; if (!n) { if (s !== 0xF0) break; k += 15; continue } k += s >> 4; block[ZIGZAG[k]] = number(n)*q[k] }
      if (!first) continue; const left = (unit % across*mx + x)*8, top = (Math.floor(unit/across)*my + y)*8;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { let s = 0; for (let u = 0; u < 8; u++) s += block[r*8 + u]*COS[c*8 + u]; half[r*8 + c] = s }
      for (let c = 0; c < 8; c++) for (let r = 0; r < 8; r++) { if (top + r >= h || left + c >= w) continue; let s = 0; for (let u = 0; u < 8; u++) s += half[u*8 + c]*COS[r*8 + u]; out[(top + r)*w + left + c] = Math.max(0, Math.min(255, s/4 + 128)) }
    }
  }
  return { w, h, px: out };
}
const COS = Float32Array.from({ length: 64 }, (_, i) => Math.cos((2*(i >> 3) + 1)*(i & 7)*Math.PI/16)*(i & 7 ? 1 : Math.SQRT1_2));
const ZIGZAG = (() => { const out = []; for (let s = 0; s < 15; s++) for (let k = 0; k <= s; k++) { const r = s % 2 ? k : s - k, c = s - r; if (r < 8 && c < 8) out.push(r*8 + c) } return out })();

// The black strips of one picture as a part of its height and width: [top and bottom, sides]. Nothing when it is too dark to tell.
function dark({ w, h, px }) {
  const bright = (n, at) => { const v = []; for (let i = 0; i < n; i++) v.push(at(i)); return v.sort((a, b) => a - b)[Math.floor(n*.97)] };
  const rows = Array.from({ length: h }, (_, y) => bright(w >> 1, i => px[y*w + i*2])), cols = Array.from({ length: w }, (_, x) => bright(h >> 1, i => px[i*2*w + x])); if (Math.max(...rows) < 40) return null;
  const strip = list => Math.min(list.findIndex(x => x > 26), [...list].reverse().findIndex(x => x > 26));
  return [strip(rows)/h, strip(cols)/w];
}
const picture = async url => (await ask(url, { seconds: 8 })).body;
// Three pictures from inside the video. A strip counts when all of them have it. Nothing when YouTube did not send any.
export async function bars(id) {
  const seen = (await Promise.all([1, 2, 3].map(n => picture(`https://i.ytimg.com/vi/${id}/mq${n}.jpg`).then(luma).then(dark).catch(() => null)))).filter(Boolean); if (!seen.length) return null;
  return [0, 1].map(k => { const x = Math.min(...seen.map(s => s[k])); return x < .012 ? 0 : +x.toFixed(3) });
}

const sheets = new Map();
const size = b => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : k === 'VP8L' ? [(b.readUInt32LE(21) & 0x3FFF) + 1, (b.readUInt32LE(21) >> 14 & 0x3FFF) + 1] : [b.readUInt16LE(26) & 0x3FFF, b.readUInt16LE(28) & 0x3FFF] };
// The preview at this second, without its black strips, as an SVG that holds the sheet it is on.
export async function still(previews, second, [top, side] = [0, 0]) {
  const p = previews, i = Math.max(0, Math.min(p.n - 1, Math.floor(second/p.every))), per = p.cols*p.rows, url = p.url.replace('$M', Math.floor(i/per)), k = i % per;
  if (!sheets.has(url)) { if (sheets.size > 300) sheets.delete(sheets.keys().next().value); sheets.set(url, picture(url)) }
  let b; try { b = await sheets.get(url) } catch (e) { sheets.delete(url); throw e }
  const [w, h] = size(b), x = (k % p.cols + side)*p.w, y = (Math.floor(k/p.cols) + top)*p.h;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${(p.w*(1 - 2*side)).toFixed(1)} ${(p.h*(1 - 2*top)).toFixed(1)}" preserveAspectRatio="xMidYMid slice"><image width="${w}" height="${h}" href="data:image/webp;base64,${b.toString('base64')}"/></svg>`;
}
