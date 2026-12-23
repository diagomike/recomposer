// When each line of a song is sung. YouTube's own captions first, then lrclib.net, a free library of timed lyrics that is asked
// with the artist and the title and nothing else. Only the times are kept. The words of a song are never saved or shown.
import { parts } from './hits.mjs';
import { ask, Rest } from './net.mjs';
import { lag, plain, shift, stream } from './words.mjs';
import { spoken } from './youtube.mjs';

const clean = t => t.replace(/\s*[([|].*$/, '').replace(/\s+(ft|feat)\b.*$/i, '').replace(/["“”]/g, '').replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '').replace(/^['‘](.+)['’]$/, '$1');
// "Avicii - The Nights (Official Video)" by "AviciiOfficialVEVO" is The Nights by Avicii. "twenty one pilots: Stressed Out [OFFICIAL VIDEO]" is one too,
// but "Mission: Impossible" is one title. What only says that it is a video is left out, and when the channel stands in the title, that is who sings it.
const NOISE = /^((new|official|lyrics?|music|audio|video|hd|4k|visuali[sz]er)\s*)+$|\b(music|lyrics?|official) (video|audio)$|\bwith lyrics$/i, flat = t => plain(t).replace(/[^\p{L}\p{N}]/gu, '');
export function named(v) {
  // The Audio Library writes the maker last, or after what the piece is good for: "Lights – Sappheiros (No Copyright Music)", "Calm Music (Free to Use) | Scott Buckley - First Snow".
  const free = /^Audio Library\b/.test(v.by) && (v.title.match(/\)\s*\|\s*(?<by>.+?)\s[-–—]\s(?<title>.+)$/) ?? v.title.match(/^(?<title>.+?)\s[-–—]\s(?<by>[^(]+)/))?.groups; if (free) return { by: clean(free.by), title: clean(free.title) };
  // Some films put the title in quotes: One Maker x Another Maker "SHOES" Official Music Video.
  const said = !/\s[-–—|]\s/.test(v.title) && v.title.match(/^([^"“”]+?)[\s:]*["“]([^"“”]+)["”]/); if (said) return { by: clean(said[1]), title: clean(said[2]) };
  const channel = v.by.replace(/\s*-\s*Topic$|VEVO$|Official(Channel|VEVO)?$/i, '').trim(), first = v.title.split(/:\s/)[0], label = plain(first) === plain(channel) || /[([](official|music|lyric|audio|video)/i.test(v.title);
  const cut = /\s[-–—]\s/.test(v.title) ? /\s[-–—]\s/ : /\s[|:]\s/.test(v.title) || !label ? /\s[|:]\s/ : /:\s/, good = v.title.split(cut).filter((p, i) => !i || !NOISE.test(clean(p) || p.trim())), me = flat(channel), mine = p => { const x = me && p.split(/\s*\|+\s*/).map(clean).find(x => flat(x) === me); return x && x === x.toUpperCase() && x.split(' ').length === channel.split(' ').length ? channel : x }, at = good.findIndex(mine), by = clean(good[0]).match(/^(.+?)\s+by\s+(.+)$/i);
  const n = by && me && flat(by[2]) === me ? { by: by[2], title: by[1] } : good.length < 2 ? { by: channel, title: clean(good[0]) } : at > 0 ? { by: mine(good[at]), title: clean(good[0]) } : { by: at ? clean(good[0]) : mine(good[0]), title: clean(good.slice(1).join(' - ')) };
  return v.sung?.turned ? { by: n.title, title: n.by } : n;      // some write the song first and the singer after it
}

// Every recording of the song whose lines somebody has timed. It is asked for once, for the film and for the version without the singer.
const asked = new Map();
function records(by, title) {
  const who = by.split(/,| & | and | x | ft/i)[0], k = `${who}\n${title}`; if (asked.has(k)) return asked.get(k); if (asked.size > 40) asked.delete(asked.keys().next().value);
  const got = ask('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: title, artist_name: who }), { headers: { 'User-Agent': 'recomposer' }, seconds: 12 }).then(r => JSON.parse(r.body.toString()).filter(x => x.syncedLyrics && x.duration)
    .map(x => { const rows = x.syncedLyrics.split('\n').map(l => l.match(/^\[(\d+):([\d.]+)\]\s*(.*)/)).filter(Boolean).map(m => ({ a: m[1]*60 + +m[2], t: m[3] })); return { dur: x.duration, rows: rows.map((l, i) => ({ a: l.a, b: Math.min(rows[i + 1]?.a ?? l.a + 4, l.a + 6), t: l.t })) } }));
  asked.set(k, got); got.catch(() => asked.delete(k)); return got }
const closest = (all, dur) => [...all].sort((a, b) => Math.abs(a.dur - dur) - Math.abs(b.dur - dur));
// A film that is longer than the record is often entered with the times of the record, copied as they are. Somebody who timed the film itself found
// the same lines later, by not more than the film is longer. When both are there, that one is right.
export function filmed(all, dur) {
  const same = all.filter(x => Math.abs(x.dur - dur) < 1.6), shorter = all.filter(x => x.dur < dur - 4 && x.rows.length > 5); if (same.length < 2 || !shorter.length) return all;
  const later = x => shorter.slice(0, 6).some(o => { const d = shift(o.rows, heads(x.rows)); return d && d.by > .8 && d.by < x.dur - o.dur + 3 }), first = same.filter(later); return first.length ? [...first, ...all.filter(x => !first.includes(x))] : all }
// How much longer a film is than the record its times were copied from, or 0. Such times fit when the film only ends later. When it begins with a story
// they are off by all of it, and only what YouTube hears can say which it is.
export const lent = (x, all) => Math.max(0, ...all.filter(o => o.dur < x.dur - 4 && o.rows.length > 5 && copied(o.rows, x.rows)).map(o => x.dur - o.dur));
// The ones that are closest in length to the video, every length once
async function library(by, title, dur) {
  for (const t of new Set([title, ...title.split('/').map(x => x.trim())].filter(Boolean))) { const seen = new Set(), all = closest(await records(by, t), dur), found = filmed(all, dur).filter(x => { const d = Math.round(x.dur/2); return !seen.has(d) && seen.add(d) }).slice(0, 4); if (found.length) return found.map(x => ({ ...x, lent: Math.abs(x.dur - dur) < 1.6 ? lent(x, all) : 0 })) } return [] }

// Two people who time the same song never hit exactly the same tenth on nearly every line. Where they do, one copied from the other and perhaps mended a few.
const copied = (a, b) => { const near = (x, y) => x.filter(r => y.some(o => Math.abs(o.a - r.a) < .15)).length/x.length; return Math.abs(a.length - b.length) < 3 && near(a, b) > .85 && near(b, a) > .85 };
const heads = rows => rows.flatMap(r => [...r.t.split(/\s+/).map(plain).filter(Boolean).slice(0, 3).map(w => [w, r.a]), ['|', r.a]]);
// How many seconds the film of a song has in front of a recording of another length, or null when nobody can tell. The people who timed the
// two found their lines that far apart. A film is the record with something before it, after it, or both, so it cannot be more than that.
export async function ahead(v, name, dur) {
  if (Math.abs(v.dur - dur) <= 1.5) return 0; let all = await records(name.by, name.title).catch(() => []); if (v.sung?.turned && !all.length) all = await records(name.title, name.by).catch(() => []);
  const films = closest(all, v.dur).filter(x => Math.abs(x.dur - v.dur) < 1.6 && !lent(x, all)).slice(0, 8), others = closest(all, dur).filter(x => Math.abs(x.dur - dur) < 8 && !films.includes(x)).slice(0, 12), votes = [];
  const add = (d, more, o) => { if (d && d.by > Math.min(0, more) - 1.5 && d.by < Math.max(0, more) + 7) votes.push([d.by, d.n*(Math.abs(o.dur - dur) < 2.5 ? 2 : 1)]) };
  for (const f of films) for (const o of others) if (!copied(f.rows, o.rows)) add(shift(o.rows, heads(f.rows)), f.dur - o.dur, o);
  // Nobody timed the film itself. Then its lines come from what YouTube hears in it, and only their times are here.
  if (!films.length && v.sung?.starts) for (const o of others) add(lag(v.sung.starts, o.rows.filter(r => r.t.trim()).map(r => r.a)), v.dur - o.dur, o);
  if (!votes.length) return null; votes.sort((a, b) => a[0] - b[0]); const half = votes.reduce((n, x) => n + x[1], 0)/2; let n = 0; const by = votes.find(x => (n += x[1]) >= half)[0]; return Math.abs(by) < .3 ? 0 : by }

// A video often has a few seconds more in front than the record. What YouTube hears in it says how many, so the lines still fit.
// When the record is just as long as the video there is nothing to move, and YouTube is not asked, unless its times were copied from a shorter one.
const timed = (v, rows, by = 0) => ({ dur: v.dur, ...parts(rows.map(r => ({ a: Math.max(0, +(r.a + by).toFixed(2)), b: +(r.b + by).toFixed(2), t: r.t }))) });
export async function sung(v, name = named(v)) {
  let turned = false, missed = false; const miss = () => { missed = true; return [] }; let found = await library(name.by, name.title, v.dur).catch(miss); if (!found.length && /\s[-–—|]\s/.test(v.title)) { found = await library(name.title, name.by, v.dur).catch(miss); turned = !!found.length }
  const just = found.find(f => Math.abs(f.dur - v.dur) < 1.2 && !f.lent); const told = x => turned ? { ...x, turned } : x; if (just) return told(timed(v, just.rows)); const own = await spoken(v).catch(e => { if (e instanceof Rest) throw e; return null }), heard = own ? stream(own.lines) : []; let best = null;
  for (const f of found) { const by = shift(f.rows, heard), same = Math.abs(f.dur - v.dur) < 4, fit = by?.n ?? (same && f.lent < 8 ? 1 : 0); if (fit > (best?.fit ?? 0)) best = { fit, rows: f.rows, by: by && (!same || Math.abs(by.by) > .8) ? by.by : 0 } }
  if (best) return told(timed(v, best.rows, best.by));
  return own?.kind === 'written' && own.lines.length > 8 ? { dur: v.dur, ...parts(own.lines) } : missed ? undefined : null;      // nobody has timed it, or nobody could be asked
}
