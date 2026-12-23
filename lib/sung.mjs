// When each line of a song is sung. YouTube's own captions first, then lrclib.net, a free library of timed lyrics that is asked
// with the artist and the title and nothing else. Only the times are kept. The words of a song are never saved or shown.
import { parts } from './hits.mjs';
import { ask } from './net.mjs';
import { spoken } from './youtube.mjs';

const clean = t => t.replace(/\s*[([|].*$/, '').replace(/\s+(ft|feat)\b.*$/i, '').replace(/["“”]/g, '').trim();
// "Avicii - The Nights (Official Video)" by "AviciiOfficialVEVO" is The Nights by Avicii
export function named(v) {
  const [left, ...rest] = v.title.split(/\s[-–—|]\s/), channel = v.by.replace(/\s*-\s*Topic$|VEVO$|Official(Channel|VEVO)?$/i, '').trim();
  return rest.length ? { by: clean(left), title: clean(rest.join(' - ')) } : { by: channel, title: clean(v.title) };
}

async function library(by, title, dur) {
  const query = new URLSearchParams({ track_name: title, artist_name: by.split(/,| & | and | x | ft/i)[0] });
  const r = await ask('https://lrclib.net/api/search?' + query, { headers: { 'User-Agent': 'recomposer' }, seconds: 12 });
  const found = JSON.parse(r.body.toString()).filter(x => x.syncedLyrics && x.duration).sort((a, b) => Math.abs(a.duration - dur) - Math.abs(b.duration - dur))[0]; if (!found) return null;
  const rows = found.syncedLyrics.split('\n').map(x => x.match(/^\[(\d+):([\d.]+)\]\s*(.*)/)).filter(Boolean).map(m => ({ a: m[1]*60 + +m[2], t: m[3] }));
  return { dur: found.duration, ...parts(rows.map((r, i) => ({ a: r.a, b: Math.min(rows[i + 1]?.a ?? r.a + 4, r.a + 6), t: r.t }))) };
}

export async function sung(v, name = named(v)) {
  const [own, other] = await Promise.all([spoken(v).then(s => ({ dur: v.dur, ...parts(s.lines), kind: s.kind })).catch(() => null), library(name.by, name.title, v.dur).catch(() => null)]);
  const fits = other && Math.abs(other.dur - v.dur) < 4;
  return fits ? other : own?.kind === 'written' && own.starts.length > 8 ? { dur: own.dur, starts: own.starts, again: own.again } : other;
}
