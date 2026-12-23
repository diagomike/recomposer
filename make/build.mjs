// Makes what gets handed out: the file Claude Desktop installs with one click, and the website around it.
//   node make/build.mjs          into build/
import fs from 'node:fs'; import path from 'node:path'; import { deflateRawSync } from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { PROMPTS, TOOLS } from '../lib/tools.mjs';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(APP, 'build'), site = path.join(OUT, 'site'), here = f => path.join(APP, f);
const all = dir => fs.readdirSync(here(dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(`${dir}/${e.name}`) : [`${dir}/${e.name}`]).sort();

// ---------- a zip, which is all that a .mcpb is ----------
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 }), crc = b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 };
export function zip(files) {
  const out = [], list = []; let at = 0; const head = (size, set) => { const b = Buffer.alloc(size); set((n, v, o) => n === 2 ? b.writeUInt16LE(v, o) : b.writeUInt32LE(v, o)); return b };
  for (const [name, body] of files) {
    const n = Buffer.from(name), packed = deflateRawSync(body, { level: 9 }), sum = crc(body), same = (put, o) => { put(2, 20, o); put(2, 0x800, o + 2); put(2, 8, o + 4); put(2, 0, o + 6); put(2, 0x21, o + 8); put(4, sum, o + 10); put(4, packed.length, o + 14); put(4, body.length, o + 18); put(2, n.length, o + 22) };
    out.push(head(30, put => { put(4, 0x04034b50, 0); same(put, 4) }), n, packed); list.push(head(46, put => { put(4, 0x02014b50, 0); put(2, 20, 4); same(put, 6); put(4, at, 42) }), n); at += 30 + n.length + packed.length }
  const size = list.reduce((s, b) => s + b.length, 0); return Buffer.concat([...out, ...list, head(22, put => { put(4, 0x06054b50, 0); put(2, files.length, 8); put(2, files.length, 10); put(4, size, 12); put(4, at, 16) })]) }

const manifest = JSON.parse(fs.readFileSync(here('manifest.json'), 'utf8')); manifest.tools = TOOLS.map(t => ({ name: t.name, description: t.description })); manifest.prompts = PROMPTS.map(p => ({ name: p.name, description: p.description, arguments: p.arguments.map(a => a.name), text: p.text(Object.fromEntries(p.arguments.map(a => [a.name, '${arguments.' + a.name + '}']))) }));
const files = ['recomposer.mjs', 'package.json', 'icon.png', 'LICENSE', 'README.md', ...['lib', 'player', 'flow', 'library', 'sets', 'skills'].flatMap(all)];
fs.rmSync(site, { recursive: true, force: true }); fs.mkdirSync(path.join(site, 'sets'), { recursive: true });
fs.writeFileSync(path.join(site, 'recomposer.mcpb'), zip([['manifest.json', Buffer.from(JSON.stringify(manifest, null, 2))], ...files.map(f => [f, fs.readFileSync(here(f))])]));
// ---------- the website: its own files, the set format to read with, and the sets that come with the app ----------
for (const f of all('site')) { const to = path.join(site, f.slice(5)); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(here(f), to) }
for (const [from, to] of [['lib/set.mjs', 'set.mjs'], ['library/hill.js', 'hill.js'], ['icon.png', 'icon.png'], ...all('skills/recomposer').map(f => [f, path.basename(f)]), ...all('sets').map(f => [f, f])]) fs.copyFileSync(here(from), path.join(site, to));
fs.writeFileSync(path.join(site, 'sets/index.json'), JSON.stringify(all('sets').filter(f => f.endsWith('.txt')).map(f => path.basename(f, '.txt'))));
console.log(`build/site, ${fs.readdirSync(site).length} things, recomposer.mcpb ${Math.round(fs.statSync(path.join(site, 'recomposer.mcpb')).size/1024)} KB with ${files.length + 1} files`);
