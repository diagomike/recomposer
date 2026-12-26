// What somebody does here says more than what they would write down. Out of how long they stayed with a cut, what they marked and where they went, this works out
// which categories, people and collections they use most, what they liked and have not been to for long, how fresh a talk still is in their ear, and what they
// play together. It is worked out from their own marks and for them alone. A second is a skip and says nothing, and what is long ago counts less.
const DAY = 864e5, REST = 30*6e4, HALF = 60, STAYED = 8, NEAR = 5, FEW = 1.5, ONE = 5;
const day = t => Math.floor(t/DAY);
// what: "voice > - 1", or " > song~2 1" for a song. Before every cut played alone it was "voice > song 2", with the song that lay under it.
export function played(what) { const m = String(what ?? '').match(/^(.*) > (\S+) (\d+)$/); return !m ? null : m[1] ? { key: m[1], under: m[2] === '-' ? null : `${m[2]}~${m[3]}` } : { key: m[2].includes('~') ? m[2] : `${m[2]}~${m[3]}`, under: null } }

export function habits(marks, lib, now = Date.now()) {
  const used = new Map(), fresh = new Map(), heard = new Map(), been = new Map(), pairs = new Map(), size = new Map(), sittings = new Map(), today = day(now); let sitting = [], last = -Infinity, nth = 0;
  // What is done today does not count before tomorrow, so that nothing moves away under a hand. Only on the first day there is nothing else.
  // One cut somebody plays all day says that they love this cut, and little about everything else in its categories. So a cut counts there only so far, and "of" says how many there were.
  const add = (m, name, w, t, cut) => { let u = m.get(name); if (!u) m.set(name, u = { w: 0, n: 0, last: 0, of: new Map() }); const had = u.of.get(cut) ?? 0; if (cut) u.of.set(cut, had + w); u.w += cut ? Math.min(ONE, had + w) - Math.min(ONE, had) : w; u.n++; u.last = Math.max(u.last, t) }, use = (name, w, t, cut) => { add(fresh, name, w, t, cut); if (day(t) < today) add(used, name, w, t, cut) };
  const link = (a, b, w) => { if (a === b) return; for (const [x, y] of [[a, b], [b, a]]) { let m = pairs.get(x); if (!m) pairs.set(x, m = new Map()); m.set(y, (m.get(y) ?? 0) + w) } const k = a < b ? `${a} ${b}` : `${b} ${a}`; let s = sittings.get(k); if (!s) sittings.set(k, s = new Set()); s.add(nth) };
  for (const m of marks) {
    const t = Date.parse(m.at?.length === 19 ? m.at + 'Z' : m.at) || 0, old = .5**(Math.max(0, now - t)/DAY/HALF);
    if (m.do === 'go' && m.what) { use(`go:${m.what}`, 1.5*old, t); continue } if (m.do !== 'stay' && m.do !== 'hit') continue;
    const p = played(m.what), found = p && lib.part.get(p.key); if (!found || (m.do === 'stay' && !(m.secs >= STAYED))) continue; const [part, source] = found, w = (m.do === 'hit' ? 2 : Math.min(3, m.secs/40))*old;
    for (const c of new Set([part.feel, ...part.tags])) use(`feel:${c}`, w, t, p.key); if (part.who) use(`${part.song ? 'by' : 'who'}:${part.who}`, w, t, p.key); if (p.under) use(`song:${p.under.replace(/~\d+$/, '')}`, w, t);
    if (day(t) < today) add(been, source.id, w, t);
    // How fresh it still is, from 1 for yesterday down to nothing after two weeks. Today does not count: the order of things stays the same while you are in it.
    const ago = today - day(t); if (ago > 0 && ago < 14) heard.set(source.id, Math.max(heard.get(source.id) ?? 0, 1 - ago/14));
    if (m.do === 'hit') continue; if (t - last > REST) { sitting = []; nth++ } last = t; size.set(p.key, (size.get(p.key) ?? 0) + w);
    for (const [i, x] of sitting.slice(-NEAR).reverse().entries()) link(p.key, x.key, Math.min(w, x.w)/(i + 1)); sitting.push({ key: p.key, w }) }
  // Two that came together once are not a pair yet, so a little is added below the line.
  const with_ = new Map(); for (const [a, m] of pairs) { const out = new Map(); for (const [b, w] of m) out.set(b, w/(Math.sqrt(size.get(a)*size.get(b)) + FEW)); with_.set(a, out) }
  for (const m of [used, fresh, been]) for (const u of m.values()) u.of = u.of.size;
  // A group stands in the order in which its cuts came the first time.
  const nth_ = new Map([...size.keys()].map((k, i) => [k, i])); return { used: used.size ? used : fresh, fresh, heard, been, with: with_, groups: together(with_, sittings).map(g => g.sort((a, b) => nth_.get(a) - nth_.get(b))) };
}
// What comes when nobody asked for anything. Of five, two are like what they stay with most, one is something they liked and have not been to for a while, and two
// they have not met. So it knows them, and goes on surprising them. list is in a good order already and stays in it, as far as this allows.
const LONG = 10*DAY, TURN = ['near', 'new', 'near', 'old', 'new'];
export function mixed(list, hab, way, now = Date.now()) {
  if (!hab?.used.size || list.length < 8) return list; const w = k => hab.used.get(k)?.w ?? 0, pull = new Map(list.map(x => { const p = way(x), all = [p.feel, ...p.tags].map(t => w(`feel:${t}`)).sort((a, b) => b - a).slice(0, 3); return [x, all.reduce((n, x) => n + x, 0) + 2*w(`${p.song ? 'by' : 'who'}:${p.who}`)] })), line = [...pull.values()].sort((a, b) => b - a)[Math.floor(list.length/3)];
  const all = { near: [], old: [], new: [] }; for (const x of list) { const b = hab.been.get(x[0].id); all[b && b.w > .5 && now - b.last > LONG ? 'old' : pull.get(x) > 0 && pull.get(x) >= line ? 'near' : 'new'].push(x) }
  const out = [], who = x => x[0].who ?? x[0].by; for (let i = 0; out.length < list.length; i++) { const q = [all[TURN[i % 5]], all.near, all.new, all.old].find(q => q.length), before = out.length && who(out.at(-1)), k = q.slice(0, 6).findIndex(x => who(x) !== before); out.push(q.splice(Math.max(0, k), 1)[0]) } return out }
// Cuts that come together again and again: the closest pair first, then whatever goes with most of the group. They came up in two sittings at least.
function together(with_, sittings) {
  const often = (a, b) => (sittings.get(a < b ? `${a} ${b}` : `${b} ${a}`)?.size ?? 0) > 1, edges = [], out = [], done = new Set(); for (const [a, m] of with_) for (const [b, w] of m) if (a < b && often(a, b)) edges.push([w, a, b]);
  for (const [w, a, b] of edges.sort((x, y) => y[0] - x[0])) { if (w < .12 || out.length > 11) break; if (done.has(a) || done.has(b)) continue; const group = [a, b];
    for (;;) { const next = new Map(); for (const k of group) for (const [x, v] of with_.get(k)) if (!done.has(x) && !group.includes(x) && often(k, x)) next.set(x, (next.get(x) ?? 0) + v); const [best, v] = [...next].sort((x, y) => y[1] - x[1])[0] ?? []; if (!best || v/group.length < w/4 || group.length > 23) break; group.push(best) }
    for (const k of group) done.add(k); if (group.length > 2) out.push(group) }
  return out }
