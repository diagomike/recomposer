// Where everything stands in an edit. An edit and a song go in, times come out. The page and the file maker both use this, so what
// you see in the app is what is in the video. Nothing in here touches a page or a file.
//
// The rule behind all of it: the song opens up on exactly the frame where the piece marked with * begins.

export const BREATH = .35;      // nothing at all, right before the song opens up, when somebody spoke until then
export const FADE = .9;         // the music goes out over this at the end
// A phone in 1080 by 1920. TikTok lays its own writing over the top 130, the bottom 380 and the right edge, so nothing important stands there.
export const PHONE = { w: 1080, h: 1920 }, SHAPES = { square: { w: 1080, h: 1000, top: 480 }, wide: { w: 1080, h: 608, top: 660 }, full: { w: 1080, h: 1920, top: 0 } };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a)/(b - a), 0, 1); return x*x*(3 - 2*x) }, r3 = x => Math.round(x*1000)/1000;
export const runsOn = (a, b) => !!a && !!b && a.src === b.src && Math.abs(b.a - a.b) < .06;      // no cut between them, only another part of the same shot

// on says which landing of the song it is, and by how much it was moved by ear in this one edit.
export function lay(edit, song, { land: n = 0, by = 0 } = {}) {
  const known = song ? song.lands[n] ?? song.lands[0] : null, place = known && { ...known, a: known.a + by, bed: known.bed == null ? null : known.bed + by }, beat = song?.beat ? 60/song.beat : 0, pieces = []; let t = 0, land = null;
  edit.cuts.forEach((c, i) => {
    let len = c.b - c.a; if (c.hit) land = t;
    // Once the song is open, a picture changes on its beat, or on the half of it when it is a short one. A shot that runs on has no change in it.
    if (beat && land !== null && edit.cuts[i + 1] && !runsOn(c, edit.cuts[i + 1])) { const g = len > beat*.75 ? beat : beat/2, from = t - land; let to = Math.round((from + len)/g)*g; if (to - from < g*.5) to = (Math.floor(from/g + 1e-6) + 1)*g; len = to - from }
    pieces.push({ i, src: c.src, a: c.a, b: r3(c.a + len), at: r3(t), to: r3(t + len), hit: !!c.hit, own: c.own, x: c.x, y: c.y, z: c.z, on: runsOn(edit.cuts[i - 1], c) }); t += len });
  const len = r3(t), l = { len, land: r3(land ?? 0), pieces, music: [], breath: false }; if (!place) return l;
  // Until it opens up, the song itself leads there. When somebody speaks before that, a version without the singer lies under the words.
  const spoken = pieces.some(p => p.own === 'loud' && p.at < l.land - .05), bed = spoken && song.bed, room = bed ? place.bed ?? place.a : place.a; l.breath = spoken;
  const run = { kind: bed ? 'bed' : 'song', src: bed || song.src, a: r3(Math.max(0, room - l.land)), at: r3(Math.max(0, l.land - room)), to: bed ? r3(l.land - .05) : len };
  if (!bed) l.music.push(run); else { if (l.land > 1) l.music.push(run); l.music.push({ kind: 'song', src: song.src, a: place.a, at: l.land, to: len }) }
  return l }

// How loud the music is at a moment, in decibels, and how far it is faded, from 0 to 1. Words are at -20, the music 11 under them, by itself at -15.
export const WORDS = -20, UNDER = -29;
export function music(l, t) {
  const said = l.pieces.reduce((m, p) => p.own === 'loud' ? Math.max(m, smooth(t, p.at - .5, p.at + .1)*(1 - smooth(t, p.to - .1, p.to + .6))) : m, 0), open = t >= l.land - .02, first = l.music[0]?.at ?? 0;
  const want = open ? -15 - 9*said*(t > l.land + 1 ? 1 : 0) : -17 - 14*said, hush = l.breath && !open ? 1 - smooth(t, l.land - BREATH - .3, l.land - BREATH) : 1;
  return { db: want, k: hush*(first > 0 ? smooth(t, first, first + 1.5) : 1)*(1 - smooth(t, l.len - FADE, l.len)) } }
// The same for what a piece says itself.
export function heard(l, p, t) { const next = l.pieces[p.i + 1], k = (p.on && l.pieces[p.i - 1]?.own === p.own ? 1 : smooth(t, p.at, p.at + .05))*(next?.on && next.own === p.own ? 1 : 1 - smooth(t, p.to - .08, p.to)); return { db: p.own === 'loud' ? WORDS : UNDER, k: p.own && t >= p.at && t < p.to ? k : 0 } }

// The words that are heard, a few at a time, each one from the moment it is said. words(src) gives [[word, from, to], ...] in seconds of the video.
export function captions(l, words) {
  const out = []; for (const p of l.pieces) { if (p.own !== 'loud') continue;
    for (const [w, a, b] of words(p.src) ?? []) { if (a < p.a - .08 || a > p.b - .08 || /^[\[♪]/.test(w)) continue; const at = r3(Math.max(p.at, p.at + a - p.a)), to = Math.min(p.to, p.at + b - p.a), c = out.at(-1), full = !c || c.p !== p && !p.on || at - c.to > .5 || c.words.length >= 4 || c.size + w.length > 17 || /[.,?!;:]["'”’]?$/.test(c.words.at(-1).t);
      if (full) out.push({ p, at, to, size: w.length, words: [{ t: w, at }] }); else { c.words.push({ t: w, at }); c.size += w.length + 1; c.to = to; c.p = p } } }
  // They stay until the next ones come, or a moment longer than they are said, and never over the landing.
  return out.map((c, i) => ({ at: c.at, to: r3(Math.min(out[i + 1]?.at ?? Infinity, c.to + .7, c.at < l.land ? l.land : l.len)), words: c.words })) }

// How a picture is made larger and moved so that it fills its box. bars are its black edges, as parts of its height and width.
// x and y say which point of it stands in the middle, in percent, and z how much closer it is. The edges are measured on small pictures and are not the
// same on both sides. So a little of the picture always stays outside, more of it when there are edges, and it is never pushed right up to them.
export function fill({ w, h, bars = [0, 0] }, box, { x = 50, y = 50, z = 1 } = {}) {
  const spare = bars.some(b => b > 0) ? .035 : .012, W = w*(1 - 2*(bars[1] ?? 0)), H = h*(1 - 2*(bars[0] ?? 0)), k = Math.max(box.w/W, box.h/H)*z*(1 + spare), move = (p, size, side) => { const most = Math.max(0, size*k - side*(1 + spare))/2; return clamp((.5 - p/100)*size*k, -most, most) };
  return { k, dx: move(x, W, box.w), dy: move(y, H, box.h) } }

// Inside a shot that runs on, the picture glides to where the next piece looks, so that it can follow somebody. Where the song opens up it jumps there.
const plain = { x: 50, y: 50, z: 1 };
export function glide(l, p) { const was = p.on && !p.hit && l.pieces[p.i - 1]; return was && Object.keys(plain).some(k => (p[k] ?? plain[k]) !== (was[k] ?? plain[k])) ? { was, len: r3(Math.min(.8, p.to - p.at)) } : null }
export function view(l, p, t, of) { const b = of(p), g = glide(l, p), s = g ? smooth(t, p.at, p.at + g.len) : 1; if (s >= 1) return b; const a = of(g.was); return { k: a.k + (b.k - a.k)*s, dx: a.dx + (b.dx - a.dx)*s, dy: a.dy + (b.dy - a.dy)*s } }

// A line of text: *these words* are in colour.
export const parts = text => String(text ?? '').split(/(\*[^*]+\*)/).filter(Boolean).map(t => /^\*[^*]+\*$/.test(t) ? { t: t.slice(1, -1), strong: true } : { t });
export const bare = text => String(text ?? '').replace(/\*([^*]+)\*/g, '$1');
