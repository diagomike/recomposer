// Where somebody can go in a library that is far too large to look through. A place is a choice: a person, a category, a mood, what hit you, a collection, or
// several of them at once, written the way an address says it. Here is what a place is called, what is in it, and where one can go on from there. Nothing here
// ever hands over everything: a few headings with how much is behind them, and of what is behind them the first few.
import { cell, called, HIGH, region, WIDE } from './mood.mjs';
import { known } from './store.mjs';
import { alike, arrange, choose, FEELS, into, named, only, plain, run, SAID, struck, survey } from './library.mjs';

const FORMS = { debate: 'Debates', podcast: 'Podcasts', interview: 'Interviews', speech: 'Speeches', alone: 'Alone', lecture: 'Lectures', sermon: 'Sermons', panel: 'Panels', series: 'Series', answers: 'Answers' }, NONE = new Map();
const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0)/2**32 };
const large = t => String(t).replace(/^./u, c => c.toUpperCase()).replace(/\br&b\b/i, 'R&B'), ELSE = 'Everything else', many = t => String(t ?? '').split(',').map(x => x.trim()).filter(Boolean), least = (a, b) => b.n - a.n || String(a.name).localeCompare(String(b.name));
export const formName = f => FORMS[f] ?? (f === 'other' ? ELSE : large(f)), address = q => new URLSearchParams(only(q)).toString(), picture = p => p ? p.song ? `${p.key}-only` : `v-${p.key}` : '';

// Every choice in a place with its name: what stands at the top of it, and can be taken out one by one.
export function path(lib, q) {
  const out = [], put = (k, v, name) => out.push({ k, v, name }), src = id => [...lib.sources, ...lib.far].find(s => s.id === id)?.title ?? known(id)?.title ?? 'One video', title = k => { const [p, s] = lib.part.get(k) ?? []; return p ? p.title || s.title : 'one that is gone' };
  for (const k of SAID) if (q[k]) { const v = q[k]; if (k === 'kind') { if (!q.far) put(k, v, v === 'music' ? 'Songs' : 'Talks') } else if (k === 'feel' || k === 'tag' || k === 'label') for (const x of many(v)) put(k, x, k === 'label' && x === 'other' ? ELSE : large(x)); else put(k, v, k === 'mood' ? large(called(region(v) ?? region('3,2'))) : k === 'form' ? formName(v) : k === 'set' ? lib.all.sets.find(s => s.name === v)?.title ?? v : k === 'src' ? src(v) : k === 'keys' ? 'A few of them' : k === 'like' ? `Like “${title(v)}”` : k === 'hit' ? 'What hit you' : k === 'loose' ? 'In no collection yet' : k === 'q' ? `“${v}”` : k === 'far' ? q.kind === 'music' ? 'Songs that wait' : 'Talks that wait' : k === 'run' ? run(lib, q)?.title ?? 'A collection' : String(v)) }
  return out }
export const nameOf = (lib, q) => path(lib, q).map(x => x.name).join(', ') || 'Everything';

// ---------- where one can go on ----------
// What is known about the same thing and has nothing cut from it yet: a category here is what such a talk is about.
export function waiting(lib, q) { if (['theme', 'feel', 'mood', 'set', 'src', 'keys', 'like', 'hit', 'loose', 'far', 'run'].some(k => q[k])) return null; const label = [...many(q.label), ...many(q.tag)].join(), { kind, tag, ...rest } = q, to = only({ ...rest, label, far: '1', kind: kind ?? (q.by ? 'music' : 'talks') }); if (!OUTSIDE.some(k => to[k])) return null; const n = choose(lib, to).length; return n ? { n, q: to } : null }
const OUTSIDE = ['who', 'by', 'form', 'year', 'label', 'q'];
// Every heading says how much is there if you change to it, with everything else you chose left as it is.
export function ways(lib, q, st = {}, { all: every } = {}) {
  const hits = st.hits ?? NONE, on = struck(hits), field = new Array(WIDE*HIGH).fill(0), groups = {}, count = { cuts: 0, talks: 0, songs: 0, time: 0 }, seen = new Set(), add = (g, name, s) => { const m = groups[g] ??= new Map(); let x = m.get(name); if (!x) m.set(name, x = { name, n: 0, of: 0, own: 0, last: null }); x.n++; if (x.last !== s) { x.of++; x.last = s; if (s.sets.includes('mine')) x.own = 1 } };
  survey(lib, q, hits, (s, p, not) => {
    const here = not === '', ok = k => here || not === k; if (here) { if (p) count.cuts++; if (!seen.has(s)) { seen.add(s); count[s.kind === 'song' ? 'songs' : 'talks']++; count.time += s.dur || 0 } }
    if (ok('kind')) add('kind', s.kind === 'song' ? 'music' : 'talks', s); if (s.form && ok('form')) add('form', s.form, s); if (s.day && ok('year')) add('year', s.day.slice(0, 4), s); if (here) for (const l of s.labels) add('label', l, s);
    if (q.far) { if (ok('who')) for (const w of s.people) add('who', w, s); return } if (!p) return;
    if (ok('mood')) { const [x, y] = cell(p.feel, p.tags); field[y*WIDE + x]++ } if (ok('feel')) add('feel', p.feel, s); if (ok('set')) add('set', p.set, s); if (ok('hit') && (p.song ? on.songs.has(p.song) : on.voices.has(p.key))) add('hit', '1', s);
    if (ok('theme')) for (const t of new Set(p.tags.map(t => lib.theme.get(t)).filter(Boolean))) add('theme', t, s); if (here) for (const t of p.tags) add('tag', t, s); if (ok('who') && !p.song && named(p.who)) add('who', p.who, s); if (here && p.song) add('by', p.who, s) });
  // Songs are counted as songs, however often one lands. The artists you have something of stand before the ones somebody else put there.
  const songs = q.kind === 'music', list = (g, most = 8) => { const l = [...groups[g]?.values() ?? []].map(({ name, n, of, own }) => ({ name, n: songs && g !== 'kind' ? of : n, of, own })).sort((a, b) => (g === 'by' ? b.own - a.own : 0) || least(a, b)).map(({ own, ...x }) => x); return every === g ? l : l.slice(0, most) }, size = g => groups[g]?.size ?? 0, tags = [...groups.tag?.values() ?? []].sort(least), chosen = new Set(many(q.tag));
  // Categories stand under their heading. In a place with a heading of its own all of them are there, elsewhere the first few of each.
  const themes = list('theme', 12).map(t => { const own = tags.filter(x => lib.theme.get(x.name) === t.name && !chosen.has(x.name)), open = q.theme === t.name || every === 'theme' || size('theme') === 1; return { ...t, tags: own.slice(0, open ? 60 : 5).map(({ name, n }) => ({ name, n })), more: open ? Math.max(0, own.length - 60) : Math.max(0, own.length - 5) } });
  return { q: only(q), name: nameOf(lib, q), under: lib.theme.get(q.tag) ?? '', path: path(lib, q), n: count, waits: waiting(lib, q), field, at: q.mood ?? null, kinds: Object.fromEntries(list('kind').map(x => [x.name, x.name === 'music' ? x.of : x.n])), feels: Object.fromEntries(list('feel', 30).map(x => [x.name, x.n])), themes,
    // Categories that stand under no heading
    loose: tags.filter(t => !lib.theme.has(t.name) && !chosen.has(t.name) && !FEELS.includes(t.name)).slice(0, 12).map(({ name, n }) => ({ name, n })), people: list('who').filter(p => !q.far || q.who || p.n < count.talks + count.songs), many: { who: size('who'), by: size('by'), label: size('label') }, artists: list('by'), forms: list('form', 12).map(f => ({ ...f, title: formName(f.name) })), years: list('year', 30).sort((a, b) => b.name.localeCompare(a.name)), labels: list('label', 16), sets: size('set') > 1 ? list('set', 30).map(s => ({ ...s, title: lib.all.sets.find(x => x.name === s.name)?.title ?? s.name })) : [], hit: groups.hit?.get('1')?.n ?? 0 } }

// Every category under its heading with how much is in it, for whoever puts them in order. What is empty so far stands last.
const laid = new WeakMap();
export function sorted(lib) {
  if (laid.has(lib)) return laid.get(lib);
  const tags = new Map([...lib.own].map(t => [t, 0])), heads = new Map([...lib.theme.values(), ...lib.heads].map(h => [h, 0])), feels = new Map(), up = (m, k) => m.set(k, (m.get(k) ?? 0) + 1), all = m => [...m].map(([name, n]) => ({ name, n })).sort(least);
  for (const [p, s] of lib.part.values()) { if (!s.quiet) up(feels, p.feel); for (const t of p.tags) if (!FEELS.includes(t)) up(tags, t); for (const h of new Set(p.tags.map(t => lib.theme.get(t)))) if (h) up(heads, h) } const list = all(tags);
  const out = { heads: all(heads).map(h => ({ ...h, tags: list.filter(t => lib.theme.get(t.name) === h.name) })).filter(h => h.tags.length || lib.heads.includes(h.name)), loose: list.filter(t => !lib.theme.has(t.name)), feels: all(feels) }; laid.set(lib, out); return out }

// ---------- what is in it ----------
const FIRST = 3, MOST = 14, ROWS = 40;
// One cut in a list, and one talk or song with the cuts of it that belong here.
const line = (p, s, st) => ({ key: p.key, title: p.title || s.title, who: p.who, feel: p.feel, a: p.from ?? p.a, long: p.long, pic: picture(p), hit: st.lit(p), kept: st.kept.has(p.key) });
const talkRow = (s, parts, st, most) => { const best = into(parts, st.hits); return { id: s.id, kind: s.kind, title: s.title, by: s.by, who: s.who ?? s.by, people: s.people, day: s.day, form: s.form, dur: s.dur, labels: s.labels, curve: s.curve, n: parts.length, all: s.parts.length, key: best?.key ?? null, pic: best ? picture(best) : '', at: parts.slice(0, 90).map(p => [p.a, p.b, st.lit(p) ? 1 : 0]), hits: parts.filter(st.lit).length, ...(s.kind === 'song' ? { song: s.key, feels: s.feels ?? [], lands: parts.slice(0, 6).map(p => ({ key: p.key, a: p.a })) } : {}), ...(s.far ? { far: true, lands: s.lands } : {}), ...(most ? { cuts: parts.slice(0, most).map(p => line(p, s, st)) } : {}) } };
// One cut on a shelf, or a talk nothing is cut from yet
const card = (p, s, st) => ({ ...(p ? line(p, s, st) : { key: null, title: s.title, who: s.who ?? s.by, by: s.by, people: s.people, feel: '', pic: '', far: true, dur: s.dur, day: s.day }), kind: s.kind, src: s.id, from: s.kind === 'talk' ? s.title : '' });
// What it can be laid out by, and what one cut or talk belongs to then. Of talks that wait nobody is told who is in nearly all of them, but who sits there with them.
const mostly = chosen => { const n = new Map(); for (const [s] of chosen) for (const w of s.people) n.set(w, (n.get(w) ?? 0) + 1); const [w, k] = [...n].sort((a, b) => b[1] - a[1])[0] ?? []; return k > chosen.length*.6 ? w : null };
const BY = { theme: (p, s, lib) => [...new Set(p.tags.map(t => lib.theme.get(t)).filter(Boolean))], tag: p => p.tags, who: (p, s, lib, host) => { if (p) return named(p.who) ? [p.who] : []; const with_ = s.people.filter(w => w !== host); return with_.length ? with_ : s.people.slice(0, 1) }, feel: p => [p.feel], form: (p, s) => [s.form || 'other'], year: (p, s) => [s.day.slice(0, 4) || 'without a date'], label: (p, s) => s.labels.length ? s.labels : ['other'] };
// Nobody has to say how. A place is laid out by what narrows it down best: many categories by their headings, one heading by its categories, songs by how they feel.
function split(lib, q, chosen) {
  if (q.src || q.keys || q.like || q.run || q.q || q.tag || q.mood || chosen.length < 9) return ''; const songs = chosen.filter(([s]) => s.kind === 'song').length; if (q.far) return songs || q.form ? q.label || chosen.length <= ROWS ? '' : 'label' : 'form'; if (songs > chosen.length/2) return q.feel ? '' : 'feel'; return q.theme ? 'tag' : lib.theme.size ? 'theme' : 'who' }
export function list(lib, q, st = {}, hab = {}, { by, from = 0, n = ROWS, sort, each = FIRST, seed = '' } = {}) {
  const hits = st.hits ?? NONE, on = struck(hits), see = { hits, kept: lib.kept, lit: p => p.song ? on.songs.has(p.song) : on.voices.has(p.key) }, r = q.run && run(lib, q, hits); if (q.run) return { unit: 'steps', by: '', n: r?.parts.length ?? 0, rows: (r?.parts ?? []).slice(from, from + 200).map((p, i) => ({ ...line(p, lib.part.get(p.key)[1], see), src: lib.part.get(p.key)[1].id, from: lib.part.get(p.key)[1].title, over: r.steps?.[from + i]?.on ?? null })), run: r && { key: r.key, title: r.title, goes: !!r.goes, tags: r.tags ?? [], made: !!r.made, mine: r.set === 'mine' } };
  let chosen = arrange(choose(lib, q, hits), q); const order = { new: (a, b) => (b[0].day || '').localeCompare(a[0].day || ''), most: (a, b) => b[1].length - a[1].length, name: (a, b) => a[0].title.localeCompare(b[0].title), long: (a, b) => b[0].dur - a[0].dur }[sort]; if (order) chosen = [...chosen].sort(order);
  const how = by === 'none' ? '' : BY[by] ? by : split(lib, q, chosen), inside = q.tag || q.theme || q.feel || q.mood || q.like || q.hit || q.loose || q.q || q.keys || q.src; if (!how) return { unit: 'talks', by: '', n: chosen.length, rows: chosen.slice(from, from + n).map(([s, parts]) => talkRow(s, parts, see, s.kind === 'talk' && inside ? q.src ? 400 : 4 : 0)), ...(from + n < chosen.length ? { more: from + n } : {}) };
  // Under a heading stand the cuts that say most about it: what hit you, what people go back to, and never two of one talk as long as there are others.
  const groups = new Map(), host = q.far && how === 'who' ? mostly(chosen) : null, put = (name, x) => { let g = groups.get(name); if (!g) groups.set(name, g = { name, n: 0, of: 0, last: null, all: [] }); g.n++; if (g.last !== x[1]) { g.of++; g.last = x[1] } g.all.push(x) };
  // In the place of a heading its own categories are laid out, not every other one its cuts are in as well.
  const mine = how === 'tag' && q.theme ? t => lib.theme.get(t) === q.theme : () => true;
  for (const [s, parts] of chosen) if (parts.length) for (const p of parts) for (const g of BY[how](p, s, lib)) mine(g) && put(g, [p, s]); else for (const g of BY[how](null, s, lib, host)) put(g, [null, s]);
  const worth = ([p, s]) => p ? (see.lit(p) ? 2 : 0) + (s.sets.includes('mine') ? 1 : 0) + p.warm + (lib.kept.has(p.key) ? .5 : 0) - (hab.heard?.get(s.id) ?? 0)*.6 + (seed ? hash(seed + p.key)*.5 : 0) : 0, first = g => { const own = new Set(), out = [], rest = []; for (const [, x] of g.all.map(x => [worth(x), x]).sort((a, b) => b[0] - a[0])) (own.has(x[1]) ? rest : (own.add(x[1]), out)).push(x); return [...out, ...rest].slice(0, Math.min(MOST, each)) };
  // The large ones first, and what they use most before that. What nothing is known about comes last.
  const used = k => hab.used?.get(k)?.w ?? 0, uses = new Map(); if (how === 'theme') for (const [t, head] of lib.theme) uses.set(head, (uses.get(head) ?? 0) + used(`feel:${t}`)); const pull = g => Math.log(1 + g.n) + (q.far ? 0 : 1.5)*Math.log(1 + (how === 'theme' ? uses.get(g.name) ?? 0 : used(`${how === 'who' ? 'who' : 'feel'}:${g.name}`)));
  const nth = f => { const i = Object.keys(FORMS).indexOf(f); return i < 0 ? 99 : i }, all = [...groups.values()].filter(g => !many(q.tag).includes(g.name)).map(g => [pull(g), g]).sort((a, b) => (a[1].name === 'other') - (b[1].name === 'other') || (how === 'year' ? b[1].name.localeCompare(a[1].name) : how === 'form' ? nth(a[1].name) - nth(b[1].name) : 0) || b[0] - a[0]).map(x => x[1]), k = how === 'who' && chosen.some(([s]) => s.kind === 'song') ? 'by' : how, some = all.slice(from, from + 8);
  return { unit: 'groups', by: how, n: all.length, groups: some.map(g => ({ name: how === 'form' || g.name === 'other' ? formName(g.name) : how === 'who' ? g.name : large(g.name), k, v: g.name, n: q.kind === 'music' ? g.of : g.n, of: g.of, rows: first(g).map(([p, s]) => card(p, s, see)) })), ...(from + 8 < all.length ? { more: from + 8 } : {}) } }

// ---------- collections ----------
export const collections = (lib, key) => lib.runs.filter(r => r.set === 'mine').map(r => ({ key: r.key, title: r.title, n: r.parts.length, goes: !!r.goes, pic: picture(r.parts[0]), ...(key ? { in: r.steps.some(s => s.key === key) } : {}) }));
// Into which of them a cut goes best: what is in there already is like it, or is played with it. One
// with two cuts in it says less about itself than one with ten.
export function fits(lib, key, hab = {}) {
  const [p] = lib.part.get(key) ?? []; if (!p) return []; const own = new Set([p.feel, ...p.tags, p.who]), with_ = hab.with?.get(key);
  return lib.runs.filter(r => r.set === 'mine').map(r => { let sum = 0; for (const x of r.parts) { const his = [x.feel, ...x.tags, x.who]; sum += his.filter(t => own.has(t)).length/Math.sqrt(his.length*own.size) + (with_?.get(x.key) ?? 0) } return { key: r.key, title: r.title, n: r.parts.length, in: r.steps.some(s => s.key === key), fit: sum/(r.parts.length + 2) + Math.min(.4, (hab.used?.get(`go:run=${r.key}`)?.w ?? 0)*.1) } }).sort((a, b) => b.fit - a.fit) }

// ---------- what stands first ----------
// What a group that came about by itself is called: what most of it shares and little else has.
export function nameFor(lib, keys) {
  const parts = keys.flatMap(k => lib.part.has(k) ? [lib.part.get(k)[0]] : []), all = lib.part.size, share = new Map(); for (const p of parts) for (const t of new Set([p.feel, ...p.tags, named(p.who) ? p.who : ''])) if (t) share.set(t, (share.get(t) ?? 0) + 1);
  let total = totals.get(lib); if (!total) { total = new Map(); for (const [p] of lib.part.values()) for (const t of new Set([p.feel, ...p.tags, p.who])) total.set(t, (total.get(t) ?? 0) + 1); totals.set(lib, total) }
  const best = [...share].filter(([, n]) => n > parts.length*.45).map(([t, n]) => [t, n/parts.length*Math.log(1 + n/parts.length/(total.get(t)/all))]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]); return large(best.join(' and ')) || 'Played together' }
const totals = new WeakMap();
// The few places that stand in view everywhere: the ones somebody put there, then the ones they use most, of one heading two at most, and last the feelings
// there is most of. What somebody does today changes them tomorrow, so that nothing moves away under a hand.
export const BAR = 7;
export function bar(lib, st = {}, hab = {}) {
  const out = [], add = q => { const a = address(q); if (out.length < BAR && a && !out.some(x => x.at === a)) out.push({ q, at: a, name: nameOf(lib, q) }) }, back = a => Object.fromEntries(new URLSearchParams(a)), there = q => !!(q.run ? run(lib, q) : choose(lib, q, st.hits).some(x => x[1].length));
  for (const a of st.pins ?? []) { const q = back(a); if (there(q)) add(q) } const own = out.length, n = new Map(), size = t => { let k = 0; for (const [p] of lib.part.values()) if (p.feel === t || p.tags.includes(t)) k++; return k };
  const used = [...hab.used ?? []].filter(([name, u]) => u.n > 2 && u.w > .5 && (u.of > 1 || name.startsWith('go:'))).map(([name, u]) => { const i = name.indexOf(':'), k = name.slice(0, i), v = name.slice(i + 1); return { k, v, q: k === 'go' ? back(v) : k === 'who' || k === 'feel' ? { [k]: v } : null, w: u.w/(k === 'feel' ? Math.sqrt(Math.max(9, size(v)))/6 : k === 'go' ? .5 : 1.5) } }).filter(x => x.q).sort((a, b) => b.w - a.w);
  for (const x of used) { const under = x.k === 'feel' ? lib.theme.get(x.v) ?? 'how it feels' : x.k; if ((n.get(under) ?? 0) > 1 || (x.k === 'who' && !named(x.v)) || !there(x.q)) continue; n.set(under, (n.get(under) ?? 0) + 1); add(x.q) }
  const feels = new Map(); for (const [p, s] of lib.part.values()) if (!s.quiet) feels.set(p.feel, (feels.get(p.feel) ?? 0) + 1); for (const f of FEELS.filter(f => feels.has(f)).sort((a, b) => feels.get(b) - feels.get(a))) add({ feel: f }); for (const [f] of feels) add({ feel: f });
  return out.map((x, i) => ({ ...x, pinned: i < own })) }
// The first page: what you keep, what goes together and is not a collection of theirs yet, where you were, and how much of everything there is.
export function home(lib, st = {}, hab = {}) {
  const on = struck(st.hits ?? NONE), songs = lib.sources.filter(s => s.kind === 'song' && !s.quiet), talks = lib.sources.filter(s => s.kind === 'talk'), hit = [...lib.part.values()].filter(([p]) => p.song ? on.songs.has(p.song) : on.voices.has(p.key)).map(x => x[0]), loose = hit.filter(p => !lib.kept.has(p.key)), kept = lib.runs.filter(r => r.set === 'mine').map(r => new Set(r.parts.map(p => p.key))), last = [...hab.fresh ?? []].filter(([k]) => k.startsWith('go:')).sort((a, b) => b[1].last - a[1].last).slice(0, 6).map(([k]) => Object.fromEntries(new URLSearchParams(k.slice(3)))).map(q => ({ q, name: nameOf(lib, q) }));
  return { bar: bar(lib, st, hab), collections: collections(lib), saved: { n: hit.length, pic: picture(hit.at(-1)) }, loose: loose.length, loosePic: picture(loose[0]), together: (hab.groups ?? []).filter(keys => !kept.some(has => keys.every(k => has.has(k)))).map(keys => ({ name: nameFor(lib, keys), keys, pic: picture(lib.part.get(keys[0])?.[0]) })), last, heads: sorted(lib).heads.map(h => h.name).sort((a, b) => a.localeCompare(b)), given: lib.runs.filter(r => r.set !== 'mine').map(r => ({ key: r.key, title: r.title, n: r.parts.length, pic: picture(r.parts[0]) })),
    n: { songs: songs.length, talks: talks.length, tags: sorted(lib).heads.reduce((n, h) => n + h.tags.length, sorted(lib).loose.length), cuts: talks.reduce((n, s) => n + s.parts.length, 0), far: { songs: lib.far.filter(s => s.kind === 'song').length, talks: lib.far.filter(s => s.kind === 'talk').length } } } }
// Every place whose name has these words in it, for whoever types where they want to go. The ones that begin with them come first.
export function find(lib, text, most = 12) {
  const want = plain(text); if (!want) return []; const out = [], add = (q, name, kind, n) => { const t = ` ${plain(name)}`, i = t.indexOf(` ${want}`); if (i >= 0) out.push({ q, name, kind, n, at: i ? 1 : 0 }) }, tags = new Map(), who = new Map(), by = new Map(), up = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const [p, s] of lib.part.values()) { if (s.quiet) continue; up(tags, p.feel); for (const t of p.tags) up(tags, t); if (p.song) up(by, p.who); else if (named(p.who)) up(who, p.who) } for (const t of lib.own) if (!tags.has(t)) tags.set(t, 0); const heads = new Set([...lib.theme.values(), ...lib.heads]);
  for (const r of lib.runs) add({ run: r.key }, r.title, 'collection', r.parts.length); for (const t of heads) add({ theme: t }, t, 'topic', 0); for (const [t, n] of tags) add(FEELS.includes(t) ? { feel: t } : { tag: t }, large(t), FEELS.includes(t) ? 'feeling' : 'topic', n); for (const [w, n] of who) add({ who: w }, w, 'person', n); for (const [w, n] of by) add({ by: w, kind: 'music' }, w, 'artist', n); for (const s of lib.sources) if (s.parts.length && !s.quiet) add(s.kind === 'song' ? { src: s.id } : { src: s.id }, s.title, s.kind, s.parts.length);
  // Everything these words stand in, as a place of its own: after what is called that, before the single talks and songs.
  if (want.length > 2) { const n = choose(lib, { q: want }).reduce((n, x) => n + x[1].length, 0); if (n) out.push({ q: { q: String(text).trim() }, name: `Everything with “${String(text).trim()}”`, kind: 'words', n, at: 1 }) }
  const rank = { collection: 0, person: 1, feeling: 1, topic: 1, artist: 2, words: 2.5, talk: 3, song: 3 }; return out.sort((a, b) => a.at - b.at || rank[a.kind] - rank[b.kind] || b.n - a.n).slice(0, most).map(({ at, ...x }) => x) }
// More of what somebody keeps: what goes with a collection and is not in it yet.
export function more(lib, key, st = {}, hab = {}, most = 12) { const r = lib.runs.find(r => r.key === key); if (!r) return []; const has = new Set(r.parts.map(p => p.key)), n = new Map(); for (const p of r.parts.slice(0, 40)) alike(lib, p.key, st.hits, { most: 20, together: hab.with }).forEach((x, i) => { if (!has.has(x.key)) n.set(x, (n.get(x) ?? 0) + 1 - i/30) }); return [...n].sort((a, b) => b[1] - a[1]).slice(0, most).map(x => x[0]) }
