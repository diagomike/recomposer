// A zip: what a .mcpb is, and how somebody takes their whole folder with them.
import { deflateRawSync } from 'node:zlib';

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 }), crc = b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 };
export function zip(files) {
  const out = [], list = []; let at = 0; const head = (size, set) => { const b = Buffer.alloc(size); set((n, v, o) => n === 2 ? b.writeUInt16LE(v, o) : b.writeUInt32LE(v, o)); return b };
  for (const [name, body] of files) {
    const n = Buffer.from(name), packed = deflateRawSync(body, { level: 9 }), sum = crc(body), same = (put, o) => { put(2, 20, o); put(2, 0x800, o + 2); put(2, 8, o + 4); put(2, 0, o + 6); put(2, 0x21, o + 8); put(4, sum, o + 10); put(4, packed.length, o + 14); put(4, body.length, o + 18); put(2, n.length, o + 22) };
    out.push(head(30, put => { put(4, 0x04034b50, 0); same(put, 4) }), n, packed); list.push(head(46, put => { put(4, 0x02014b50, 0); put(2, 20, 4); same(put, 6); put(4, at, 42) }), n); at += 30 + n.length + packed.length }
  const size = list.reduce((s, b) => s + b.length, 0); return Buffer.concat([...out, ...list, head(22, put => { put(4, 0x06054b50, 0); put(2, files.length, 8); put(2, files.length, 10); put(4, size, 12); put(4, at, 16) })]) }
