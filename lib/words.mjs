// YouTube's captions, turned into words with times and then into lines you can take in at once.
import { Trouble } from './net.mjs';
import { LONG } from './set.mjs';
const PAUSE = 1, LOOSE = new Set("a an the to of your my his her our their this i it's that's you're i'm i've he's she's we're they're is are was were and but or so if for with at in on from by as".split(' '));
export const plain = w => w.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, '').replace(/^'+|'+$/g, '');
const round = (x, n = 2) => { const k = 10**n, y = x*k, f = Math.floor(y); return (Math.abs(y - f - .5) < 1e-9 ? f + f % 2 : Math.round(y))/k };

// [start, text, end]. Automatic captions time every word, written ones time each line.
export function words(captions) {
  const out = [];
  for (const e of captions.events ?? []) {
    const segs = (e.segs ?? []).filter(s => (s.utf8 ?? '').trim()).map(s => ({ ...s, utf8: s.utf8.replace(/\[\s*__\s*\]/g, '…').replaceAll('>>', ' ') })), t0 = e.tStartMs ?? 0; if (!segs.length) continue;      // YouTube's bleep, and its mark for a new speaker
    const timed = segs.some(s => 'tOffsetMs' in s), end = t0 + (e.dDurationMs ?? 0), split = t => t.split(/\s+/).filter(Boolean);
    if (timed || segs.length > 1 || (split(segs[0].utf8).length === 1 && !segs[0].utf8.includes('['))) for (const s of segs) out.push([(t0 + (s.tOffsetMs ?? 0))/1000, split(s.utf8).join(' '), null]);
    else { const text = split(segs[0].utf8), n = text.reduce((s, w) => s + w.length + 1, 0); let at = t0; for (const w of text) { const d = (end - t0)*(w.length + 1)/n; out.push([at/1000, w, (at + d)/1000]); at += d } } }
  return mend(out.sort((a, b) => a[0] - b[0])) }

// Older automatic captions have no punctuation and hold back the last word before a pause until speech starts again: "it's not your ... fault".
// A loop would lose the word that matters, so put it back beside the word it follows.
function mend(ws) {
  const timed = ws.filter(w => w[2] === null); if (timed.length < ws.length*.8 || timed.filter(w => /[.,?]$/.test(w[1])).length > timed.length*.02) return ws;
  const was = ws.map(w => w[0]), at = [], loose = i => LOOSE.has(ws[i][1].toLowerCase()); for (let i = 1; i < ws.length; i++) if (was[i] - was[i - 1] > PAUSE && !(ws[i][1] + ws[i - 1][1]).includes('[')) at.push(i);
  if (at.filter(i => loose(i - 1)).length <= at.filter(loose).length) return ws;      // nobody stops on "to" or "your". Some old captions are timed well: leave them
  for (const i of at) if (!loose(i) || loose(i - 1)) ws[i][0] = round(was[i - 1] + .2 + .06*ws[i - 1][1].length, 3); return ws }

// Written captions have the right words, and one time for a whole line. The automatic ones time every word they hear. Where the
// two agree on three words in a row, the written words take the times that were heard. The words between are spread out evenly.
export function sharpen(ws, heard) {
  const h = heard.map(w => [plain(w[1]), w[0]]).filter(w => w[0]), W = ws.map(w => plain(w[1])), at = ws.map(() => null); let from = 0, last = -1;
  for (let i = 0; i < ws.length; i++) {
    if (!W[i]) continue; if (last >= 0 && i && at[i - 1] !== null && h[last + 1]?.[0] === W[i]) { at[i] = h[++last][1]; continue }
    while (from < h.length && h[from][1] < ws[i][0] - 4) from++; let best = -1;
    for (let k = Math.max(from, last + 1); k < h.length && h[k][1] < ws[i][0] + 4; k++) if (h[k][0] === W[i] && h[k + 1]?.[0] === W[i + 1] && h[k + 2]?.[0] === W[i + 2] && (best < 0 || Math.abs(h[k][1] - ws[i][0]) < Math.abs(h[best][1] - ws[i][0]))) best = k;
    if (best >= 0) at[i] = h[last = best][1];
  }
  if (at.filter(t => t !== null).length < ws.length*.5) return ws; const out = ws.map(([a, t], i) => [at[i] ?? a, t, null]);
  for (let i = 0; i < out.length; i++) {
    if (at[i] !== null) continue; let j = i; while (j < out.length && at[j] === null) j++; const a = i ? out[i - 1][0] : null, b = j < out.length ? out[j][0] : null;
    if (a !== null && b !== null && b > a) { const size = ws.slice(i - 1, j).map(w => w[1].length + 1), all = size.reduce((x, y) => x + y, 0); let sum = 0; for (let k = i; k < j; k++) { sum += size[k - i]; out[k][0] = round(a + Math.min(b - a, all*.09)*sum/all, 3) } }
    i = j;
  }
  for (let i = 1; i < out.length; i++) if (out[i][0] < out[i - 1][0]) out[i][0] = out[i - 1][0]; return out }

// A line ends at a pause, at the end of a sentence, or before it gets too long.
export function lines(ws) {
  const out = []; let cur = []; const size = () => cur.reduce((n, w) => n + w[1].length + 1, 0);
  const close = () => { if (cur.length) out.push({ a: round(cur[0][0]), b: round(cur.at(-1)[2]), t: cur.map(w => w[1]).join(' ').replace(/\s+([,.?!])/g, '$1'), w: cur.map(w => round(w[0])) }); cur = [] };
  ws.forEach((w, i) => { const next = ws[i + 1]?.[0] ?? w[0] + 1.2; w[2] ??= Math.min(next, w[0] + .28 + .075*w[1].length); if (cur.length && (w[1].startsWith('[') || cur.at(-1)[1].endsWith(']'))) close(); cur.push(w); const n = size(); if (next - w[2] > .6 || (/[.?!]["']?$/.test(w[1]) && n > 12) || (w[1].endsWith(',') && n > 42) || n > 64) close() });
  close(); return out }

// How much later the lines of a song come in this video than in another recording of it. A line whose first three words are heard
// is one vote, and enough of them have to name the same time. ws is what stream gives.
export function shift(rows, ws) {
  const where = new Map(), votes = [], mid = l => l.sort((x, y) => x - y)[l.length >> 1]; ws.forEach((w, i) => { const k = [w[0], ws[i + 1]?.[0], ws[i + 2]?.[0]].join(' '); if (!where.has(k)) where.set(k, []); where.get(k).push(w[1]) });
  rows.forEach((r, i) => { const w = r.t.split(/\s+/).map(plain).filter(Boolean).slice(0, 3); if (w.length === 3) for (const t of where.get(w.join(' ')) ?? []) if (Math.abs(t - r.a) < 100) votes.push([t - r.a, i]) }); let best = null;
  for (const [d] of votes) { const near = votes.filter(v => Math.abs(v[0] - d) < .8), n = new Set(near.map(v => v[1])).size; if (!best || n > best.n) best = { n, by: +mid(near.map(v => v[0])).toFixed(2) } }
  return best && best.n >= 5 && best.n >= new Set(votes.map(v => v[1])).size*.4 ? best : null }

// The same from times alone: how much later the lines of a come than those of b. Most of them have to agree.
export function lag(a, b) {
  const votes = a.flatMap((x, i) => b.map((y, j) => [x - y, i, j]).filter(v => Math.abs(v[0]) < 100)).sort((x, y) => x[0] - y[0]); let best = null, l = 0;
  votes.forEach((v, r) => { while (v[0] - votes[l][0] > .4) l++; const run = votes.slice(l, r + 1), n = Math.min(new Set(run.map(x => x[1])).size, new Set(run.map(x => x[2])).size); if (!best || n > best.n) best = { n, by: +run[run.length >> 1][0].toFixed(2) } });
  return best && best.n >= 8 && best.n >= Math.min(a.length, b.length)*.6 ? best : null }

// ---------- from words to a cut ----------
const flat = new WeakMap();
// Every word of a talk as [plain, start, end, as written]. A word ends where the next one begins, or where its line ends. [Music] and [Applause] are not words.
export function stream(lines) {
  if (!flat.has(lines)) flat.set(lines, lines.flatMap(l => { const ws = l.t.split(' '), w = l.w ?? []; return ws.map((x, k) => [plain(x), w[k] ?? l.a, k + 1 < ws.length && k + 1 < w.length ? w[k + 1] : l.b, x]) }).filter(x => x[0] && !/^\[.*\]$/.test(x[3])));
  return flat.get(lines) }
// The exact cut from the first words to the last ones, with the second it is about at. People and Claude write words down
// more reliably than times. till is about when a long one ends. Without it the last words are where they are said soonest after the first.
export function exact(lines, { from, to, at, till }) {
  const ws = stream(lines); if (!ws.length) throw new Trouble('This video has no words to cut by. Give the seconds instead.');
  const find = (text, near, far, after = 0) => {
    const want = String(text ?? '').split(/\s+/).map(plain).filter(Boolean); if (!want.length) throw new Trouble('Give the first words and the last words of each piece.'); let best = null;
    for (let k = 0; k + want.length <= ws.length; k++) { if (k + want.length <= after || ws[k][0] !== want[0] || want.some((w, i) => ws[k + i][0] !== w)) continue; const off = Math.abs(ws[k][1] - near); if (!best || off < best.off) best = { off, k, end: k + want.length - 1 } }
    if (!best || best.off > far) throw new Trouble(`Nobody says "${text}" ${after ? 'after that, ' : ''}around ${Math.round(near)} seconds. Read that part again and copy the words as they stand.`); return best };
  const first = find(from, +at || 0, 45).k, start = ws[first][1], last = till == null ? find(to, start + 6, LONG.talk, first) : find(to, +till, 45, first);
  return { a: +start.toFixed(2), b: +ws[last.end][2].toFixed(2) } }
// Two seconds that were pressed by ear, moved to the words that are meant: the nearest one, or where a sentence begins or ends when that is hardly further. Never into a word.
export function fit(lines, a, b) {
  const ws = stream(lines); if (!ws.length) return { a, b }; const stop = w => /[.?!]["'”’)]?$/.test(w[3]), opens = ws.map((w, i) => [w[1], !i || stop(ws[i - 1]) || w[1] - ws[i - 1][2] > .7]), shuts = ws.map((w, i) => [w[2], i === ws.length - 1 || stop(w) || ws[i + 1][1] - w[2] > .7]);
  const best = (list, t) => { let out = null; for (const [x, whole] of list) { const off = Math.abs(x - t) + (whole ? 0 : .5); if (Math.abs(x - t) < 3 && (!out || off < out.off)) out = { x, off } } return out?.x ?? t }, from = best(opens, a), to = best(shuts.filter(([x]) => x > from + .4), b); return { a: +from.toFixed(2), b: +to.toFixed(2) } }
// What is said between two times, as it stands. A short word that only touches the edge is not in it.
export const said = (lines, a, b) => stream(lines).filter(w => w[1] >= a - .05 && w[2] <= b + .05 && w[1] + w[2] > 2*a && w[1] + w[2] < 2*b).map(w => w[3]).join(' ');
// A line that nobody gave a title goes by its own first words. On the website the words of a talk are not there, so it needs a name that is saved with it.
const SMALL = /^(an?|and|are|as|at|be|because|but|by|for|from|ha[ds]|have|he|her|his|i|if|i'm|in|into|is|it|it's|its|my|no|not|of|on|or|our|she|so|than|that|that's|the|their|there|they|this|to|was|we|were|what|when|where|which|who|with|you|your)$/i;
export const first = (lines, a, b) => {
  const all = said(lines, a, b).replace(/^\S+[.?!]\s+(?=\S+\s\S+\s)/, '').split(' '), some = all.slice(0, 7), end = some.findLastIndex((w, i) => i > 1 && /[.?!]["”]?$/.test(w));      // best a whole sentence, without the last word of the one before
  if (end > 0) some.length = end + 1; else if (all.length > 7) { while (some.length > 3 && SMALL.test(some.at(-1).replace(/’/g, "'").replace(/[^\p{L}']/gu, ''))) some.pop(); some.push(some.pop().replace(/[,;:–—-]+$/, '')) }
  return some.join(' ').replace(/^./u, c => c.toUpperCase()) };
