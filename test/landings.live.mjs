// How close do the graph and the words come to landings that were measured by listening?
//   node test/landings.live.mjs <a set with measured landings> [cache folder]
import fs from 'node:fs';
import { video } from '../lib/youtube.mjs';
import { landings, places } from '../lib/hits.mjs';
import { sung } from '../lib/sung.mjs';

const [file, cache = '.cache'] = process.argv.slice(2), songs = []; fs.mkdirSync(cache, { recursive: true });
for (const row of fs.readFileSync(file, 'utf8').split('\n')) {
  let m;
  if (m = row.match(/^song (\S+) (\S{11}) (.+) \| (.+)/)) songs.push({ key: m[1], id: m[2], by: m[3].trim(), title: m[4].trim(), known: [] });
  else if (m = row.match(/^(?:land|only) ([\d.]+)-/)) songs.at(-1).known.push(+m[1]);
}
const keep = async (name, get) => { const f = `${cache}/${name}.json`; if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')); const x = await get(); fs.writeFileSync(f, JSON.stringify(x)); return x };
const off = [];
await Promise.all(songs.filter(s => s.key[0] !== '+').map(async s => {
  const v = await keep('v-' + s.id, () => video(s.id)), w = await keep('s2-' + s.id, () => sung(v, s)), found = landings(v, w), best = Math.min(...s.known.flatMap(k => found.map(f => Math.abs(f.a - k))));
  off.push(best); console.log(s.key.padEnd(12), (w ? `${w.again.length} parts, track ${Math.round(w.dur)} of ${v.dur}` : 'no words').padEnd(26), 'known', s.known.join(' ').padEnd(14), 'found', found.map(f => `${f.a}-${f.b}${f.sure ? '' : '?'}`).join('  ').padEnd(56), 'off', best.toFixed(1));
}));
off.sort((a, b) => a - b); console.log(`${off.length} songs. Within half a second: ${off.filter(x => x <= .5).length}, two seconds: ${off.filter(x => x <= 2).length}, five: ${off.filter(x => x <= 5).length}. Middle: ${off[off.length >> 1].toFixed(2)} s`);
