// YouTube's captions, turned into words with times and then into lines you can take in at once.
const PAUSE = 1, LOOSE = new Set("a an the to of your my his her our their this i it's that's you're i'm i've he's she's we're they're is are was were and but or so if for with at in on from by as".split(' '));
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

// A line ends at a pause, at the end of a sentence, or before it gets too long.
export function lines(ws) {
  const out = []; let cur = []; const size = () => cur.reduce((n, w) => n + w[1].length + 1, 0);
  const close = () => { if (cur.length) out.push({ a: round(cur[0][0]), b: round(cur.at(-1)[2]), t: cur.map(w => w[1]).join(' ').replace(/\s+([,.?!])/g, '$1'), w: cur.map(w => round(w[0])) }); cur = [] };
  ws.forEach((w, i) => { const next = ws[i + 1]?.[0] ?? w[0] + 1.2; w[2] ??= Math.min(next, w[0] + .28 + .075*w[1].length); if (cur.length && (w[1].startsWith('[') || cur.at(-1)[1].endsWith(']'))) close(); cur.push(w); const n = size(); if (next - w[2] > .6 || (/[.?!]["']?$/.test(w[1]) && n > 12) || (w[1].endsWith(',') && n > 42) || n > 64) close() });
  close(); return out }
