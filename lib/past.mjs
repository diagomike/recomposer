// What a person comes back to on YouTube, from their own history: songs, talks and films with the number of days they were played on.
// Claude reads it once, in the browser where they are signed in, and it is kept here. Nothing else that stands in a history belongs in here.
import fs from 'node:fs';
import { folder } from './folder.mjs';
import { Trouble, videoId } from './youtube.mjs';

const NOTE = 'history.json', EARLY = 40;
const split = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").replace(/'/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const bare = t => t.replace(/\s*[([|].*$/, '').replace(/\s(ft|feat)\.?\s.*$/i, ''), who = t => t.replace(/\s*-\s*Topic$|VEVO$|Official(Channel|VEVO)?$/i, '').trim();
export const played = () => { let p; try { p = JSON.parse(folder().read(NOTE)) } catch { /* not read yet */ } return { songs: [], talks: [], channels: [], ...p } };

// A line as the reader writes it: "18 | Title | Channel | youtu.be/…" for a song, "4 | 15 | 320 | Title | Channel | youtu.be/…" for a talk that was left after 15 %. The link may be missing.
const row = (line, n) => { const x = String(line).split('|').map(t => t.trim()), id = /[./]/.test(x.at(-1)) && x.length > 1 ? videoId(x.at(-1)) : null, nums = x.slice(0, n).map(Number); if (id) x.pop(); if (x.length < n + 2 || nums.some(v => !(v >= 0))) throw new Trouble(`"${line}" is not ${n === 1 ? 'days | title | channel | link' : 'days | percent | minutes | title | channel | link'}.`); return [nums, x.slice(n, -1).join(' | '), who(x.at(-1)), id ? { id } : {}] };
// By hand they come as they are, without how far somebody came: { title, by, days, id }
const thing = x => { const title = String(x.title ?? '').trim().slice(0, 200), id = videoId(String(x.id ?? '')); if (!title) throw new Trouble('A video needs a title.'); return { title, by: who(String(x.by ?? '').trim().slice(0, 100)), days: Math.max(1, Math.round(+x.days) || 1), ...(id ? { id } : {}) } };
const song = l => { if (typeof l === 'object' && l) return thing(l); const [[days], title, by, id] = row(l, 1); return { title, by, days, ...id } }, talk = l => { if (typeof l === 'object' && l) return thing(l); const [[days, seen, min], title, by, id] = row(l, 3); return { title, by, days, seen, min, ...id } };
export function remember({ songs = [], talks = [], channels = [], since }) {
  const p = played(), key = x => split(x.title + ' ' + x.by).join(' '), into = (old, all) => { const m = new Map(old.map(x => [key(x), x])); for (const x of all) m.set(key(x), { ...m.get(key(x)), ...x }); return [...m.values()].sort((a, b) => b.days - a.days) };
  const next = { at: new Date().toISOString().slice(0, 10), since: since ?? p.since, songs: into(p.songs, songs.map(song)), talks: into(p.talks, talks.map(talk)), channels: [...new Set([...p.channels, ...channels.map(c => c.trim()).filter(Boolean)])] };
  folder().write(NOTE, JSON.stringify(next, null, 1)); return next;
}

// The same, laid next to the library: what is saved from it already, and what is not. Two uploads of one song count as one. id is the video in the library, or the one they played.
export function past(sources, coming = [], p = played()) {
  const songs = sources.filter(s => s.kind === 'song').map(s => [s, split(bare(s.title)), split(s.by)[0]]), talks = sources.filter(s => s.kind === 'talk').map(s => [s, split(s.title).join(' ')]), out = [], saved = new Map();
  const add = (x, s) => { const old = s && saved.get(s.id); if (old) { old.days += x.days; old.seen = Math.max(old.seen ?? 0, x.seen ?? 0); return } const y = { ...x, ...(s ? { id: s.id } : {}) }; if (s) saved.set(s.id, y); out.push(y) };
  for (const x of p.songs) { const w = split(`${x.title} ${x.by}`); add({ ...x, kind: 'song' }, songs.find(([s]) => s.id === x.id)?.[0] ?? songs.find(([, t, by]) => t.length && t.every(k => w.includes(k)) && (!by || w.includes(by)))?.[0]) }
  for (const x of p.talks) { const t = split(x.title).join(' '); add({ ...x, kind: 'talk' }, talks.find(([s]) => s.id === x.id)?.[0] ?? talks.find(([, k]) => k && (k === t || (t.length > 18 && (k.startsWith(t) || t.startsWith(k)))))?.[0]) }
  const names = coming.map(split); for (const x of out) { if (x.kind === 'talk') x.left = x.seen < EARLY && x.min >= 8; const w = split(bare(x.title)); if (w.length && names.some(n => w.every(k => n.includes(k)))) x.coming = true } return out.sort((a, b) => b.days - a.days);
}
export function tell(sources) {
  const p = played(); if (!p.at) return 'Nobody has read their YouTube history yet. Call guide with part "history" for how to do it.'; const all = past(sources, [], p), saved = new Set(sources.filter(s => s.parts.length).map(s => s.id)), star = x => saved.has(x.id) ? '*' : '', at = x => x.id && !saved.has(x.id) ? ` youtu.be/${x.id}` : '';
  const s = all.filter(x => x.kind === 'song'), t = all.filter(x => x.kind === 'talk'), more = t.filter(x => !x.left), left = t.filter(x => x.left).sort((a, b) => b.days - a.days || b.min - a.min);
  return [`Read on ${p.at}${p.since ? `, back to ${p.since}` : ''}. * is in the library with its hits.`, ...(s.length ? ['Songs, by the number of days they played them:', ...s.map(x => `  ${x.days}${star(x)}  ${x.title}, ${x.by}${at(x)}`)] : []), ...(more.length ? ['Talks and films, by days:', ...more.map(x => `  ${x.days}${star(x)}  ${x.title}, ${x.by}${x.min ? ` (${x.min} min, seen to ${x.seen} %)` : ''}${at(x)}`)] : []), ...(left.length ? ['Begun and left early. What hits in these they have not heard yet:', ...left.map(x => `  ${x.days}${star(x)}  ${x.title}, ${x.by} (left after ${Math.max(1, Math.round(x.min*x.seen/100))} of ${x.min} min)${at(x)}`)] : []), ...(p.channels.length ? [`Channels: ${p.channels.join('; ')}`] : [])].join('\n');
}

// The file watch-history.json or watch-history.html from takeout.google.com knows every video, but not how long it is or how far they came.
// So it is only counted here, and whoever asked chooses what of it is music or a talk: a person on a page (opened), Claude from a text (takeout).
// "Watched" stands in front of every title or behind it, in the language of the account. What nearly all of them share is taken off.
const shared = all => { const out = []; for (let k = 0; k < 6; k++) { const n = new Map(); for (const w of all) if (w.length > k + 1) n.set(w[k], (n.get(w[k]) ?? 0) + 1); const [word, many] = [...n].sort((a, b) => b[1] - a[1])[0] ?? []; if (!(many >= all.length*.8 && all.length > 4 || many > 1 && many === all.length)) break; out.push(word) } return out.length };
const unframed = titles => { const all = [...new Set(titles)].map(t => t.split(/\s+/)), a = shared(all), b = shared(all.map(w => [...w].reverse())); return t => { const w = t.split(/\s+/), c = w.slice(a, b ? -b : undefined); return c.join(' ').replace(/^["„“«](.*)["“”»]$/, '$1') || t } };
const strip = p => String(p).trim().replace(/^["']|["']$/g, '');
export function opened(path) {
  const file = strip(path); let t; try { t = fs.readFileSync(file, 'utf8') } catch { throw new Trouble(`There is no file ${file}.`) } const seen = new Map(), channels = new Map();
  const entity = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
  const add = (id, title, by, day) => { if (!id || !title || /^https?:/.test(title)) return; const g = seen.get(id) ?? { title, by, days: new Set() }; g.days.add(day); seen.set(id, g); if (by) channels.set(by, (channels.get(by) ?? new Set()).add(day)) };
  if (/^\uFEFF?\s*\[/.test(t)) { const all = JSON.parse(t.replace(/^\uFEFF/, '')).filter(x => /[?&]v=[\w-]{11}/.test(x.titleUrl ?? '') && x.title && !x.details?.some(d => /Google Ads/.test(d.name))), title = unframed(all.map(x => x.title)); for (const x of all) add(x.titleUrl.match(/[?&]v=([\w-]{11})/)[1], title(x.title), x.subtitles?.[0]?.name ?? '', x.time?.slice(0, 10)) }
  else for (const m of t.matchAll(/watch\?v(?:=|\\u003d)([\w-]{11})"[^>]*>([^<]*)<\/a>[^<]*<br>(?:<a [^>]*>([^<]*)<\/a><br>)?([^<]*)/g)) add(m[1], entity(m[2]), entity(m[3] ?? ''), entity(m[4]).split(/,? \d{1,2}:\d\d/)[0]);
  if (!seen.size) throw new Trouble('There is no watch history in this file. It is called watch-history.json or watch-history.html.');
  const by = m => [...m].sort((a, b) => b[1] - a[1]), days = new Map([...seen].map(([id, g]) => [id, g.days.size]));
  return { n: seen.size, rows: by(days).filter(x => x[1] > 1).slice(0, 400).map(([id, n]) => ({ id, title: seen.get(id).title, by: seen.get(id).by, days: n })), channels: by(new Map([...channels].map(([c, d]) => [c, d.size]))).slice(0, 40) };
}
export function takeout(file) {
  const { n, rows, channels } = opened(file);
  return `${n} videos, ${rows.length} of them on more than one day. Take the songs, talks and films and hand them over with history. Leave the rest alone and do not mention it.\n\ndays | title | channel | link\n${rows.map(x => `${x.days} | ${x.title} | ${x.by} | https://youtu.be/${x.id}`).join('\n')}\n\nChannels on the most days: ${channels.map(([c, d]) => `${c} (${d})`).join('; ')}`;
}
