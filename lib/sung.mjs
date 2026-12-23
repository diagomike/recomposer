// When each line of a song is sung. YouTube's own captions first, then lrclib.net, a free library of timed lyrics that is asked
// with the artist and the title and nothing else. Only the times are kept. The words of a song are never saved or shown.
import { parts } from './hits.mjs';
import { ask } from './net.mjs';
import { shift, stream } from './words.mjs';
import { spoken } from './youtube.mjs';

const clean = t => t.replace(/\s*[([|].*$/, '').replace(/\s+(ft|feat)\b.*$/i, '').replace(/["“”]/g, '').trim();
// "Avicii - The Nights (Official Video)" by "AviciiOfficialVEVO" is The Nights by Avicii
export function named(v) {
  const [left, ...rest] = v.title.split(/\s[-–—|]\s/), channel = v.by.replace(/\s*-\s*Topic$|VEVO$|Official(Channel|VEVO)?$/i, '').trim();
  return rest.length ? { by: clean(left), title: clean(rest.join(' - ')) } : { by: channel, title: clean(v.title) };
}

// Recordings of the song whose lines somebody has timed, the closest in length first
async function library(by, title, dur) {
  for (const t of new Set([title, ...title.split('/').map(x => x.trim())].filter(Boolean))) {
    const r = await ask('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: t, artist_name: by.split(/,| & | and | x | ft/i)[0] }), { headers: { 'User-Agent': 'recomposer' }, seconds: 12 }), seen = new Set();
    const found = JSON.parse(r.body.toString()).filter(x => x.syncedLyrics && x.duration).sort((a, b) => Math.abs(a.duration - dur) - Math.abs(b.duration - dur)).filter(x => { const d = Math.round(x.duration/2); return !seen.has(d) && seen.add(d) }).slice(0, 4);
    if (found.length) return found.map(x => { const rows = x.syncedLyrics.split('\n').map(l => l.match(/^\[(\d+):([\d.]+)\]\s*(.*)/)).filter(Boolean).map(m => ({ a: m[1]*60 + +m[2], t: m[3] })); return { dur: x.duration, rows: rows.map((l, i) => ({ a: l.a, b: Math.min(rows[i + 1]?.a ?? l.a + 4, l.a + 6), t: l.t })) } });
  } return [];
}

// A video often has a few seconds more in front than the record. What YouTube hears in it says how many, so the lines still fit.
export async function sung(v, name = named(v)) {
  const [own, found] = await Promise.all([spoken(v).catch(() => null), library(name.by, name.title, v.dur).catch(() => [])]), heard = own ? stream(own.lines) : []; let best = null;
  for (const f of found) { const by = shift(f.rows, heard), same = Math.abs(f.dur - v.dur) < 4, fit = by?.n ?? (same ? 1 : 0); if (fit > (best?.fit ?? 0)) best = { fit, rows: f.rows, by: by && (!same || Math.abs(by.by) > .8) ? by.by : 0 } }
  if (best) return { dur: v.dur, ...parts(best.rows.map(r => ({ a: Math.max(0, +(r.a + best.by).toFixed(2)), b: +(r.b + best.by).toFixed(2), t: r.t }))) };
  return own?.kind === 'written' && own.lines.length > 8 ? { dur: v.dur, ...parts(own.lines) } : null;
}
