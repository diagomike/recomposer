// Do three small pictures find the same black strips that forty did?  node test/bars.live.mjs <a set with measured levels>
import fs from 'node:fs';
import { bars, luma } from '../lib/picture.mjs';
import { read } from '../lib/set.mjs';
const set = read(fs.readFileSync(process.argv[2], 'utf8')), ids = Object.keys(set.media); let good = 0;
await Promise.all(ids.map(async id => { const was = set.media[id].bars, now = await bars(id), same = !!now && was.every((x, i) => Math.abs(x - now[i]) < .03); good += same; if (!same) console.log(id, 'was', was, 'now', now) }));
console.log(`${good} of ${ids.length} the same.`);
