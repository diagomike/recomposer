// What YouTube does not hand over right now stands in line, and the app fetches it: one thing at a time, with a breath in between
// and a long one when YouTube wants a break. So forty songs can be given at once, and nobody has to ask twice.
import { folder, hosted } from './folder.mjs';
import { here } from './home.mjs';
import { bedded, keepHit, keepSong, snug } from './keep.mjs';
import { Offline, Rest, Trouble } from './net.mjs';
import { known, look, mark, standing } from './store.mjs';
import { found } from './youtube.mjs';

const NOTE = 'line.json', BREATH = 18000, AWAY = 600000, HOUR = 3600000, ROW = 4, same = (a, b) => a.do === b.do && a.link === b.link && a.snug === b.snug, alike = (a, b) => a.key || b.key ? a.key === b.key : a.title ? a.title === b.title : JSON.stringify(a) === JSON.stringify(b);
// On the website it is what they want there and no computer of theirs has fetched yet.
const wanted = m => { const { what, as, at, why, ...more } = m; return { ...more, do: as ?? 'look', link: what, ...(why ? { why } : {}) } };
export const line = () => { let l; if (hosted()) { const st = standing(); l = { wait: st.wants.map(wanted), bad: st.lost.map(wanted) } } else try { l = JSON.parse(folder().read(NOTE)) } catch { /* nobody waits */ } return { wait: [], bad: [], until: {}, rests: {}, ...l } };
// Talks need words, and so do some songs. While YouTube keeps those back, everything else goes on.
const wordy = x => x.words || x.do === 'look', at = (l, x) => Math.max(l.until.youtube ?? 0, wordy(x) ? l.until.words ?? 0 : 0);
export const next = l => l.wait.find(x => at(l, x) <= Date.now()) ?? [...l.wait].sort((a, b) => at(l, a) - at(l, b))[0] ?? null, when = (l, x = next(l)) => x && at(l, x) > Date.now() ? at(l, x) : 0;
const put = l => { folder().write(NOTE, JSON.stringify(l, null, 1)); return l };
// { do: 'song', link, feels … } as keepSong takes it, or { do: 'look', link, kind } to have the graph and the words of a talk here. With snug, the key of
// something that was saved on the website, only what is missing in it is added: a line that was marked by ear is fitted to its words, a song gets its version
// without the singer. It plays already, so nobody has to hear about it. With hits, the cuts somebody chose from words that YouTube holds back here, they are made
// as soon as the words come. A talk stands in line once, with all of them.
const want = ({ do: as, link, ...x }) => mark({ ...x, do: 'want', what: link, as });
export const join = things => { if (hosted()) { things.forEach(want); return line() } const l = line(); for (const x of things) { const y = l.wait.find(y => same(x, y)); if (!y) l.wait.push({ ...x }); else if (x.hits) y.hits = [...(y.hits ?? []).filter(h => !x.hits.some(o => alike(o, h))), ...x.hits] } l.bad = l.bad.filter(b => !things.some(x => same(x, b) && (!b.hits || x.hits?.some(o => alike(o, b.hits[0]))))); return put(l) };
const got = ({ link, snug }, why) => ({ do: 'got', what: link, ...(snug ? { snug } : {}), ...(why ? { why } : {}) });
// What somebody takes out of the line. The small things that belong to a saved cut are not shown, so they stay in it. What waited there is kept beside the line until
// something else is taken out, because it can be a thousand cuts somebody chose, too many for a page to hand back.
export const clear = what => { const l = line(), out = what === 'wait' ? coming(l) : l.bad; if (hosted()) out.forEach(x => mark(got(x))); else put({ ...l, [what]: l[what].filter(x => !out.includes(x)), ...(what === 'wait' ? { paused: false, gone: out } : {}) }); return out };
export const back = (things = []) => { if (hosted()) return join(things); const { gone = [], ...l } = line(); put(l); return join(gone) };
// Paused, it keeps everything it holds and leaves YouTube alone until they let it go on.
export const pause = on => { const l = line(); if (!hosted() && !!l.paused !== on) put({ ...l, paused: on }) };
// One that did not work, and they opened it themselves. From now on it stands in the library, where they mark it.
export const opened = link => { const l = line(), theirs = l.bad.filter(b => b.link === link); if (theirs.length) hosted() ? theirs.forEach(x => mark(got(x))) : put({ ...l, bad: l.bad.filter(b => b.link !== link) }) };
// What they wanted on the website goes into the line here, and the website hears that somebody has it.
export function meet() { const all = standing().wants; if (all.length) { const things = all.map(wanted); join(things.map(x => ({ ...x, wanted: true }))); for (const x of things) mark(got(x)) } return all.length }
export const name = x => x.title ?? x.name ?? x.link, coming = l => l.wait.filter(x => !x.snug);

// Something was saved without the words of its talk, or without the version without the singer. That comes by itself, and what did not work before has worked now.
export const finish = k => {
  const src = k.cuts ? k.cuts[0].src : k.src; if (!hosted()) { const l = line(), bad = l.bad.filter(({ hits: [h] = [], link }) => !h || !link.includes(src) || (h.key ? h.key !== k.key : h.title !== k.title)); if (bad.length < l.bad.length) put({ ...l, bad }); if (k.cuts && src[0] !== '@' && !known(src)) join([{ do: 'look', link: src, kind: 'talk', snug: k.key }]); return }
  if (k.cuts || !k.bed) mark({ do: 'want', what: src, as: k.cuts ? 'look' : 'song', ...(k.cuts ? { kind: 'talk' } : {}), snug: k.key }) };

const get = async x => { if (x.do === 'song') return x.snug ? bedded(x.snug) : keepSong(x); const v = await look(await found(x.link), { kind: x.kind }); if (x.snug) snug(x.snug, v); return cut(x, v) };
// One that does not fit the words does not take the others with it.
async function cut({ hits = [], do: as, link, kind }, v) { const lost = []; for (const h of hits) try { await keepHit({ ...h, link: v.id }) } catch (e) { if (!(e instanceof Trouble)) console.error(e); lost.push({ do: as, link, kind, title: h.title ?? h.key, hits: [h], why: e instanceof Trouble ? e.message : 'Something went wrong here.' }) } return lost }
// Every break that follows another one is twice as long, until a few things in a row came through. Only one app at a time works on it: the one that was opened last.
export function work({ breath = BREATH, away = AWAY, mine = here } = {}) {
  let busy = false;
  const step = async () => {
    const l = line(), x = next(l.paused ? { ...l, wait: l.wait.filter(x => x.snug) } : l); if (busy || !x || when(l, x) || !mine()) return; busy = true; let why = '', rest = null, lost = [];
    try { lost = await get(x) } catch (e) { if (e instanceof Rest || (e instanceof Offline && (x.tries ?? 0) < 4)) rest = e; else why = e instanceof Trouble ? e.message : 'Something went wrong here.'; if (!(e instanceof Trouble)) console.error(e) }
    const now = line(), i = now.wait.findIndex(y => same(x, y)), one = now.wait[i];
    if (rest instanceof Rest) { const w = rest.what; now.until[w] = Date.now() + Math.min(HOUR, away*2**(now.rests[w] ?? 0)); now.rests[w] = (now.rests[w] ?? 0) + 1; now.row = 0; if (w === 'words' && one) one.words = true }
    else if (rest) { now.until.youtube = Date.now() + away/5; if (one) one.tries = (x.tries ?? 0) + 1 }
    else { now.row = (now.row ?? 0) + 1; if (now.row >= ROW) now.rests.youtube = 0; if (wordy(x)) now.rests.words = 0; if (i >= 0) { const more = one.hits?.filter(h => !x.hits?.some(o => JSON.stringify(o) === JSON.stringify(h))); if (more?.length) one.hits = more; else now.wait.splice(i, 1) } if (Array.isArray(lost)) now.bad.push(...lost); if (why && !x.snug) { now.bad.push({ ...x, why }); if (x.wanted) mark(got(x, why)) } }
    put(now); busy = false;
  };
  const t = setInterval(() => void step(), breath); t.unref(); void step(); return () => clearInterval(t);
}
