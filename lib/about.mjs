// What is known about videos, cut or not: who is in it, what kind of talk it is, when it was and what it is about. A video that stands here and has nothing cut
// from it waits in the library, until somebody gets to it.
import { here } from './here.mjs';
import { line } from './keep.mjs';
import { tag } from './set.mjs';
import { changeCatalogue, known, sets } from './store.mjs';
import { titled, Trouble, videoId } from './youtube.mjs';

const MOST = 500, DAY = /^\d{4}(-\d\d){0,2}$/, names = x => [...new Set((Array.isArray(x) ? x : String(x ?? '').split(',')).map(w => line(w).replaceAll(',', ' ').replace(/\s+/g, ' ').slice(0, 80)).filter(Boolean))], words = x => [...new Set((Array.isArray(x) ? x : String(x ?? '').split(',')).map(tag).filter(Boolean))].slice(0, 12);
// The kind is one word in its row.
const form = f => tag(f).replace(/\s+/g, '-'), mine = () => sets().find(s => s.name === 'mine')?.known ?? {};
const spans = l => (l ?? []).map(({ a, b }) => ({ a: +a, b: +b, bed: null })).filter(x => x.a >= 0 && x.b > x.a).slice(0, 8);
// x: { link or id, kind: song or talk, title, by, who, form, day, labels, dur, lands }. What is not said stays as it was.
async function row(x, was) {
  const id = videoId(x.link ?? x.id ?? ''); if (!id) throw new Trouble('That is not a link to a YouTube video.'); const lib = here(), s = lib.sources.find(s => s.id === id), old = was[id] ?? lib.all.known[id], v = s?.title ? s : known(id) ?? {}; if (x.day && !DAY.test(x.day)) throw new Trouble('Write the day as 2024, 2024-05 or 2024-05-17.');
  let title = line(x.title) || old?.title || v.title, by = line(x.by) || old?.by || v.by; if (!title) { const t = await titled(id); title = t.title; by ||= t.by }
  const kind = x.kind === 'song' || x.kind === 'talk' ? x.kind : old?.kind ?? s?.kind ?? 'talk', who = x.who === undefined ? old?.people : names(x.who), day = x.day === undefined ? old?.day ?? '' : x.day, tags = x.labels === undefined ? old?.tags ?? [] : words(x.labels), dur = Math.max(0, Math.round(+x.dur || old?.dur || v.dur || 0));
  return kind === 'song' ? { id, kind, dur, day, form: 'song', tags, people: [by || 'Somebody'], title, by: by || 'Somebody', ...(x.lands || old?.lands ? { lands: x.lands ? spans(x.lands) : old.lands } : {}) } : { id, kind, dur, day, form: x.form === undefined ? old?.form ?? '' : form(x.form), tags, people: who ?? [], title, by: by ?? '' } }
const DO = {
  async put({ things }) {
    if (!Array.isArray(things) || !things.length) throw new Trouble('Say which videos.'); if (things.length > MOST) throw new Trouble(`That is ${things.length} at once. Give ${MOST} at a time.`); const was = mine(), lib = here(), had = new Set([...lib.sources, ...lib.far].map(s => s.id)), all = [], lost = []; for (const x of things) try { all.push(await row(x, was)) } catch (e) { if (!(e instanceof Trouble) || things.length === 1) throw e; lost.push({ what: x.title ?? x.link ?? x.id, why: e.message }) }
    const old = all.map(r => was[r.id] ?? { id: r.id }); changeCatalogue(k => { for (const r of all) k[r.id] = r }); return { n: all.length, came: all.filter(r => !had.has(r.id)).map(r => r.id), lost, back: { rows: old } } },
  // Off the list of what waits. What is cut from a video stays, and only what was written down about it goes.
  away({ ids }) { const was = mine(), old = [...new Set(ids ?? [])].flatMap(id => was[id] ? [was[id]] : []); if (!old.length) throw new Trouble('That one is not on your own list.'); changeCatalogue(k => { for (const r of old) delete k[r.id] }); return { n: old.length, back: { rows: old } } },
  back({ rows }) { const all = (Array.isArray(rows) ? rows : []).slice(0, MOST).filter(r => videoId(r?.id ?? '') === r?.id); changeCatalogue(k => { for (const { id, title, people, tags, ...r } of all) if (title) k[id] = { ...r, id, kind: r.kind === 'song' ? 'song' : 'talk', dur: +r.dur || 0, day: DAY.test(r.day ?? '') ? r.day : '', form: r.kind === 'song' ? 'song' : form(r.form), title: line(title), by: line(r.by), people: names(people), tags: words(tags), ...(r.lands ? { lands: spans(r.lands) } : {}) }; else delete k[id] }); return { n: all.length } },
};
export async function about(x) { if (!Object.hasOwn(DO, x?.do)) throw new Trouble('That cannot be done with what is known.'); return DO[x.do](x) }
