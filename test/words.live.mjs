// The words must come out exactly as the first build had them. node test/words.live.mjs <folder with its sources> <id> ...
import fs from 'node:fs'; import { video, spoken } from '../lib/youtube.mjs';
const [dir, ...ids] = process.argv.slice(2);
await Promise.all(ids.map(async id => { const old = JSON.parse(fs.readFileSync(`${dir}/${id}.json`, 'utf8')), v = await video(id), s = await spoken(v); let same = 0, first = null; s.lines.forEach((l, i) => { const o = old.lines[i]; if (o && o.t === l.t && Math.abs(o.a - l.a) < .011 && Math.abs(o.b - l.b) < .011) same++; else first ??= [i, l, o] });
  console.log(id, v.title.slice(0, 40), '| heat', v.heat.length, 'loud', v.loud, 'next', v.next.length, 'previews', v.previews?.w, '| lines', s.lines.length, 'was', old.lines.length, 'same', same, first ? JSON.stringify(first).slice(0, 300) : '') }));
