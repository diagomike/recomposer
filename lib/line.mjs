// What YouTube does not hand over right now stands in line, and the app fetches it: one thing at a time, with a breath in between
// and a long one when YouTube wants a break. So forty songs can be given at once, and nobody has to ask twice.
import fs from 'node:fs';
import path from 'node:path';
import { here, HOME } from './home.mjs';
import { keepSong } from './keep.mjs';
import { Offline, Rest, Trouble } from './net.mjs';
import { look } from './store.mjs';
import { found } from './youtube.mjs';

const NOTE = path.join(HOME, 'line.json'), BREATH = 18000, AWAY = 600000, HOUR = 3600000, ROW = 4, same = (a, b) => a.do === b.do && a.link === b.link;
export const line = () => { let l; try { l = JSON.parse(fs.readFileSync(NOTE, 'utf8')) } catch { /* nobody waits */ } return { wait: [], bad: [], until: {}, rests: {}, ...l } };
// Talks need words, and so do some songs. While YouTube keeps those back, everything else goes on.
const wordy = x => x.words || x.do === 'look', at = (l, x) => Math.max(l.until.youtube ?? 0, wordy(x) ? l.until.words ?? 0 : 0);
export const next = l => l.wait.find(x => at(l, x) <= Date.now()) ?? [...l.wait].sort((a, b) => at(l, a) - at(l, b))[0] ?? null, when = (l, x = next(l)) => x && at(l, x) > Date.now() ? at(l, x) : 0;
const put = l => { fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(NOTE + '.new', JSON.stringify(l, null, 1)); fs.renameSync(NOTE + '.new', NOTE); return l };
// { do: 'song', link, feels … } as keepSong takes it, or { do: 'look', link, kind } to have the graph and the words of a talk here.
export const join = things => { const l = line(); for (const x of things) if (!l.wait.some(y => same(x, y))) l.wait.push(x); l.bad = l.bad.filter(b => !things.some(x => same(x, b))); return put(l) };
export const clear = what => { const l = line(), out = l[what] ?? []; put({ ...l, [what]: [] }); return out };
export const name = x => x.title ?? x.name ?? x.link;

const get = async x => x.do === 'song' ? keepSong(x) : look(await found(x.link), { kind: x.kind });
// Every break that follows another one is twice as long, until a few things in a row came through. Only one app at a time works on it: the one that was opened last.
export function work({ breath = BREATH, away = AWAY, mine = here } = {}) {
  let busy = false;
  const step = async () => {
    const l = line(), x = next(l); if (busy || !x || when(l, x) || !mine()) return; busy = true; let why = '', rest = null;
    try { await get(x) } catch (e) { if (e instanceof Rest || (e instanceof Offline && (x.tries ?? 0) < 4)) rest = e; else why = e instanceof Trouble ? e.message : 'Something went wrong here.'; if (!(e instanceof Trouble)) console.error(e) }
    const now = line(), i = now.wait.findIndex(y => same(x, y)), one = now.wait[i];
    if (rest instanceof Rest) { const w = rest.what; now.until[w] = Date.now() + Math.min(HOUR, away*2**(now.rests[w] ?? 0)); now.rests[w] = (now.rests[w] ?? 0) + 1; now.row = 0; if (w === 'words' && one) one.words = true }
    else if (rest) { now.until.youtube = Date.now() + away/5; if (one) one.tries = (x.tries ?? 0) + 1 }
    else { now.row = (now.row ?? 0) + 1; if (now.row >= ROW) now.rests.youtube = 0; if (wordy(x)) now.rests.words = 0; if (i >= 0) now.wait.splice(i, 1); if (why) now.bad.push({ ...x, why }) }
    put(now); busy = false;
  };
  const t = setInterval(() => void step(), breath); t.unref(); void step(); return () => clearInterval(t);
}
