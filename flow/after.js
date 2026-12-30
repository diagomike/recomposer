/* What is new around the player. The player's own files stay exactly as they were.
   Every cut is a clip of its own: a line from a talk with what leads up to it, or a song where it lands. One plays at a time, and nothing lies under it.
   What plays is a place in the library: everything, a person, a topic, a mood, what hit you, a collection. Sideways is the next one in the same line: the next
   thing said in this talk, or the next step of a collection, where talks and songs come one after the other. Down is another talk or song, or another collection.
   Every hit can be opened: the hit, its build-up, and the full video. All of that is the same video, so it goes on, and only the line under it changes.
   Below its title stand four words, and one of them is always lit: the hit, its build-up, the full video, or once more what they have just heard. A click stops it and goes
   on, two in the middle say that it hits, two at a side go back or on, and whoever holds the picture has under the hand what can be done with it. Everything else comes up
   from its own edge at the lower end.
   A cut is only a proposal. Whoever goes back past its beginning or on past its end is in the full video, and what they have just heard comes round for as long as they like. */
const Lane = { rows: new Map(), where: new Map(), items: new Map(), long: new Map(), row: null, level: null, wide: false, loop: null, held: null, mark: null, past: null, way: 'side', slot: null, bad: new Set(), fell: new Map() };
{
  const own = { arrive, build, close, credit, go, hint, mode, name, next, ontick }, HOME = location.pathname, SITE = !!document.documentElement.dataset.site;      // on the website this page has an address of its own
  { const name = document.createElement('div'); name.id = 'name'; $('#who').before(name); name.append($('#who'), $('#hit')) }      // the heart stands beside who it is
  const HIT = $('#hit'), hitOf = v => v.cuts.find(c => c.hit), song = x => !x.v && !x.take, keyOf = x => x.take ? null : x.v?.key ?? x.on.song, cutOf = x => x.v ? hitOf(x.v) : { src: x.s.src, ...x.s.only[0] }, srcOf = x => x.take ? x.take.id : cutOf(x).src, titleOf = x => x.take ? 'Yours' : (x.v ?? x.s).title ?? '';

  // ---------- the place that is open ----------
  // A line is what has an order of its own: a collection, what hit them, what somebody chose. In one of those sideways goes from step to step. goes: one goes on
  // to the next by itself there instead of coming round again.
  const Here = { q: Ways.read(location.search), goes: false, auto: { hit: true }, was: null }, at = () => Ways.address(Here.q), lined = () => !!(E.run || Here.q.hit || Here.q.loose || Here.q.keys), sort = () => !lined() ? 'all' : Here.q.hit ? 'hit' : at();
  const given = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null), send = (u, v) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }), place = (q, more = '') => given(`/api/edits?${Ways.address(q)}${more}`), from = key => key ? '&at=' + encodeURIComponent(key) : '';
  // Nothing lies under a voice any more. The player still wants to know which song does, so it is told of one that is none.
  const NONE = { song: '-', land: 0 }, SILENT = { key: '-', title: '', by: '', feels: [], groups: [], lands: [], only: [] }, plain = d => { for (const v of d.voices) v.on = [NONE]; if (!d.songs['-']) Object.defineProperty(d.songs, '-', { value: SILENT }); return d };
  const item = (k, d = E) => { const v = d.voices.find(v => v.key === k), s = d.songs[k]; return v ? { v, feel: v.feel, on: NONE } : s?.only.length ? { v: null, s, feel: s.feels?.[0] ?? 'joy', on: { song: k, land: 0 } } : null }, add = d => { for (const k of ['songs', 'media']) for (const [name, x] of Object.entries(d[k])) E[k][name] ??= x };
  // What hit them. An older mark names the song that lay under the words then. It counts for the words, and goes when they let go of them. What comes round again
  // is always the hit, so the name is enough.
  const older = new Map(), marks = () => { for (const what of [...S.hits.keys()]) { const m = /^(.+) > (?!- 1$)\S+ \d+$/.exec(what); if (m) { S.hits.delete(what); S.hits.set(`${m[1]} > - 1`); older.set(m[1], [...older.get(m[1]) ?? [], what]) } else if (!what.startsWith('take ')) S.hits.set(what) } }, struck = x => S.hits.has(id(x));
  // In the order the library gives it.
  feed = () => {
    plain(E); marks(); S.feed = E.order.map(k => item(k)).filter(Boolean); S.feels = [...new Set(E.voices.map(v => v.feel))];
    for (const s of E.run?.steps ?? []) for (const a of s.all ?? []) { const x = item(a.key); if (x) Lane.items.set(a.key, x) } if (Here.was !== at()) { Here.was = at(); Here.goes = E.run ? E.run.goes : !!Here.auto[sort()] }
    if (E.at) { const i = S.feed.findIndex(x => keyOf(x) === E.at || (song(x) && x.on.song.startsWith(E.at + '~'))); if (i >= 0) S.i = i; delete E.at } S.i = clamp(S.i, 0, Math.max(0, S.feed.length - 1)); const x = now(); if (x) x.line = lineAt(x); nav() };
  function unpack(d, key) { plain(d); Lane.slot = Lane.last = Lane.row = null; for (const m of [Lane.rows, Lane.where, Lane.items]) m.clear(); Object.assign(E, { songs: d.songs, voices: d.voices, lanes: d.lanes, order: d.order, more: d.more, light: d.light, run: d.run, name: d.name, at: key }); Object.assign(E.media, d.media); feed() }
  // The next part of a long place comes before you are at the end of this one.
  let growing = null; async function grow() { if (!E.more || growing) return; const a = at(), n = E.more; growing = place(Here.q, `&from=${n}${from(Here.first)}`); const d = await growing; growing = null; if (!d || a !== at() || E.more !== n) return; add(plain(d)); const had = new Set(E.voices.map(v => v.key)), more = d.order.filter(k => !E.order.includes(k)); E.voices.push(...d.voices.filter(v => !had.has(v.key))); E.order.push(...more); E.more = d.more; S.feed.push(...more.map(k => item(k)).filter(Boolean)); if (S.mode === 'wall') longer() }
  // The wall gets longer below, and what you are looking at stays where it is.
  function longer() { const w = $('#wall'), top = w.getBoundingClientRect().top, i = [...w.children].findIndex(t => t.getBoundingClientRect().bottom > top), y = w.children[i]?.getBoundingClientRect().top; build(); if (w.children[i]) w.scrollTop += w.children[i].getBoundingClientRect().top - y; nest() }
  // Another part of the library takes the place of this one, and on the wall its pictures are laid out. d: from where it comes in, below or above. old: it was
  // asked for beforehand.
  async function into(q, key, d = 0, old) {
    const got = old ?? await place(q, from(key)); if (!got) return hint('The connection broke off. Try it once more.', 4000), false; if (!got.order.length) return hint('Nothing is in there yet.', 3000), false;
    leave(); const was = at(); Lane.level = null; Here.q = q; Here.first = key; S.kept = false; S.i = 0; unpack(got, key ?? (Ways.address(q) !== was ? G.spots.get(Ways.address(q)) : undefined)); if (at()) post({ do: 'go', what: at() });
    if (S.mode === 'wall' && !key) { build(); $('#wall').scrollTop = 0; body.classList.remove('live'); still(face(now())); nest(); hear(now()); credit(now()); written(now()); return true } if (S.mode !== 'flow') mode('flow', true); Lane.way = lined() ? 'side' : 'down'; play(now(), 0, d); return true }
  // The collection that is open as it is now. What plays goes on. If that is not in it any more, what stands in its place does.
  async function renew(q = Here.q) {
    const x = now(), i = S.i, a = at(), d = await place(q, from(keyOf(x))); if (!d || at() !== a || now() !== x) return; if (!d.order.length) return into({}); G.clear(); Here.q = q; Here.was = at(); unpack(d); if (E.run) Here.goes = E.run.goes;
    const j = S.feed.findIndex(y => keyOf(y) === keyOf(x)), cuts = y => JSON.stringify(y.v?.cuts ?? y.s?.only); if (j < 0) return show(Math.min(i, S.feed.length - 1)); S.i = j; if (cuts(S.feed[j]) !== cuts(x)) return show(j); S.feed[j] = x; again_(); bar(); draw() }

  // ---------- which one ----------
  // How much of it plays: the hit alone, or with everything that leads up to it. A song and what hit you are the hit, until you open it. Sideways in a talk you
  // stay in what you are in: hit after hit, or each with its build-up. In a line every step comes as it is, until somebody chose.
  const depth = (x = now(), level = Lane.wide ? 'whole' : Lane.level) => level ?? (song(x) || struck(x) ? 'hit' : 'lead'), keeps = x => lined() || depth() === 'whole' ? Lane.level : depth() === 'lead' ? 'lead' : song(x) ? null : 'hit';
  // The full video is one piece, and what is cut from it are its chapters. In there one begins at the second the list names.
  const longOf = x => Lane.long.get(srcOf(x)) || window.M?.decks.find(d => d.src === srcOf(x) && d.yt?.getDuration)?.yt.getDuration() || 0, opens = x => rowOf(x)?.parts.find(p => p.key === keyOf(x))?.from ?? cutOf(x).a;
  const lineAt = (x, how = depth(x)) => { if (x.take) return lineOf(x); if (how === 'whole' && !longOf(x)) how = 'lead'; const l = (x.lines ??= {})[how] ??= how === 'whole' ? full(x, srcOf(x), longOf(x)) : alone(x, how); l.on = x.on; l.item = x; return l }, first = (x, l) => l.whole ? opens(x) : 0, span = x => x.take ? rangeOf(x) : [first(x, x.line), x.line.len], secondIn = (l, t) => { const s = l?.spans.findLast(s => s.at <= t + .01); return s ? s.a + t - s.at : 0 }, again_ = () => { const r = window.M?.now(); if (r) M.range(r.to) };      // what comes after this round is asked for once more
  const found = key => key && (S.feed.find(x => keyOf(x) === key) ?? Lane.items.get(key)), rowOf = x => { const r = Lane.where.get(keyOf(x)); return r && { ...r, of: keyOf(x) } };
  // Sideways from this one, round and round in what it is in: the chapters of this video, or the steps of a line. Only from a video with a single one it goes on to
  // the next of its kind.
  function beside(d) { if (lined()) { const n = S.feed.length; return n > 1 ? S.feed[(S.i + d + n) % n] : null } const r = Lane.row; if (!r) return null; const i = r.parts.findIndex(p => p.key === keyOf(now())), n = r.parts.length; return found(n > 1 ? r.parts[(i + d + n) % n].key : d > 0 ? r.next : r.prev) }
  // Down goes to the next talk or song. In a small place that is where you last were in it, or where people go back to most. A long one brings every talk once and
  // then each of them again.
  near = (i, d) => { const n = S.feed.length, step = ok => { for (let k = 1; k <= n; k++) { const j = ((i + d*k) % n + n) % n; if (ok(S.feed[j])) return j } return i }, here = srcOf(S.feed[i]), j = step(x => srcOf(x) !== here), there = srcOf(S.feed[j]); if (there === here) return step(() => true); if (!E.lanes || E.light) return j; const last = Lane.last?.get(there), top = S.feed.findIndex(x => x.v?.top && srcOf(x) === there); return last !== undefined && srcOf(S.feed[last]) === there ? last : top >= 0 ? top : S.feed.findIndex(x => srcOf(x) === there) };
  function below() { if (!lined()) return S.feed.length > 1 ? S.feed[near(S.i, 1)] : null; const x = G.coming(1), key = G.entry(x); return key ? item(key, x.d) : null }
  // The talk or the song it is in, with everything in it. All of that can play as soon as it is here.
  function row(x) {
    const key = keyOf(x); if (!key) return Promise.resolve(null);
    if (!Lane.rows.has(key)) Lane.rows.set(key, given(`/api/row?of=${encodeURIComponent(key)}&${at()}`).then(r => { if (!r?.of) return null; Lane.long.set(r.src, r.dur); add(plain(r)); for (const k of [...r.parts.map(p => p.key), r.next, r.prev]) if (k && !Lane.items.has(k)) { const y = item(k, r); if (y) Lane.items.set(k, y) } for (const p of r.parts) Lane.where.set(p.key, r); return r })); return Lane.rows.get(key) }

  // ---------- moving ----------
  // It begins. Its face comes in from where one went, out of focus, until there is a picture.
  // In one video nothing slides and nothing goes dark. Where another player stands ready at that second it takes over, and the picture stays until the new one is clear.
  // If none does, the one that is on simply goes there.
  const comes = (x, across, down) => { still(face(x), across ? 'side' : down); if (across) $('#still').animate([{ translate: `${across*100}% 0`, opacity: 1 }, { translate: '0 0', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2, .8, .2, 1)' }) };
  // rest: only so many seconds of it are left, because they went back into it.
  const over_ = () => { Lane.wide = false; Lane.loop = Lane.mark = Lane.past = null };      // the next one comes as it always does
  function play(x, across = 0, down = 0, same = false, rest) {
    over_(); x.line = lineAt(x); const from = rest ? Math.max(0, x.line.spans.at(-1).to - rest) : span(x)[0]; S.since = S.came = performance.now(); S.rounds = S.first_ = 0; body.classList.remove('paused'); if (same && !M.stands(x.line, from) && M.turn(x.line, secondIn(x.line, from))) return arrive(x); body.dataset.phase = 'before'; if (same && body.classList.contains('live')) $('#still').style.backgroundImage = `url("${face(x)}")`; else comes(x, same ? 0 : across, down);
    M.play(x.line, from, span(x)[1], across || down ? 360 : 0); arrive(x) }
  // What you came to sideways stands in the place you are in, when it has none of its own there. When you go on it gives the place back, unless it hit you: then it
  // stays beside it.
  function stand(x) { const j = S.feed.indexOf(x); if (j >= 0 && (lined() || !E.light)) S.i = j; else { Lane.slot ??= { i: S.i, was: now() }; S.feed[S.i] = x } }
  function giveBack(i) { const s = Lane.slot; if (!s || i === s.i) return i; Lane.slot = null; const x = S.feed[s.i]; S.feed[s.i] = s.was; if (struck(x)) { S.feed.splice(s.i + 1, 0, x); if (i > s.i) i++ } return i }
  show = (i, d = 0, level = null) => { leave(); S.i = giveBack(i); Lane.level = level; Lane.way = lined() ? 'side' : 'down'; play(now(), 0, d) };
  function sideways(d, key) {
    if (S.mode !== 'flow' || S.busy) return false; const x = key ? found(key) : beside(d); if (!x || keyOf(x) === keyOf(now())) return false; const same = srcOf(x) === srcOf(now()); S.busy = true; setTimeout(() => S.busy = false, same ? 160 : 420); tell('side');
    leave(); Lane.level = keeps(x); stand(x); S.kept = false; Lane.way = 'side'; play(x, d, 0, same); return true }
  // Up and down between collections, and each goes on where you last were in it
  const G = Steps.ring({ q: () => Here.q, place: q => place(q).then(d => d ? plain(d) : Promise.reject()), bring: d => { for (const [k, m] of Object.entries(d.media)) E.media[k] ??= m } }), lines = () => G.load();
  async function cross(d) { const a = at(), x = G.coming(d), got = x && (x.d ?? await x.got); if (at() === a && got && await into(x.q, null, d, got)) hint(E.run?.title ?? (Here.q.hit ? 'What hit you' : 'Everything'), 2000) }
  // They lie above the first one of everything, so up from there leads into them and down out again.
  const above = () => !at() && near(S.i, -1) >= S.i && G.coming(-1);
  step = d => { if (S.busy) return; S.busy = true; setTimeout(() => S.busy = false, 460); if (lined()) return cross(d); if (d < 0 && above()) return tell('above'), cross(d); tell('next'); show(near(S.i, d), d) };
  another = d => sideways(d);
  // The hit alone, with what builds up to it, or the full video. What plays goes on when it belongs to that as well, and only the line under it changes. Whoever asks for
  // what builds up to it hears it from its beginning.
  function zoom(to) {
    const x = now(), was = depth(); if (S.mode !== 'flow') return; tell('level'); if (x.take) return whole(songOf(x).src, landOf(x).a); if (to === was && !Lane.loop) { if (Lane.wide) { Lane.wide = false; Lane.level = to } return M.playing || pause() } if (to === 'whole' && !longOf(x)) return hint('The video is still loading.', 2000); over_(); Lane.level = to; x.line = lineAt(x); body.classList.remove('paused');
    if (was === 'hit' && to === 'lead' || !M.turn(x.line)) play(x, 0, 0, true); else { S.first_ = S.rounds = 0; bar(); draw() } }

  // ---------- round after round ----------
  // What comes after x by itself: the next step, or the next thing said in this talk, and after the last one another talk. Where it is not known yet what a talk
  // has, nothing is asked for until it is.
  const well = y => y && !Lane.bad.has(srcOf(y)); Lane.open = x => { if (Lane.loop || !Here.goes || lined() || !keyOf(x) || rowOf(x)) return false; row(x); return true };
  function after(x, whole) {
    if (lined()) { const n = S.feed.length, i = Math.max(0, S.feed.indexOf(x)); for (let k = 1; k < n; k++) if (well(S.feed[(i + k) % n])) return S.feed[(i + k) % n]; return null }
    const r = !whole && rowOf(x), i = r ? r.parts.findIndex(p => p.key === r.of) : -1, y = i >= 0 && r.parts.length > i + 1 && found(r.parts[i + 1].key); return y || S.feed[near(Math.max(0, S.feed.indexOf(x)), 1)] }
  const akin = (x, y) => lined() || (!x.take && !y.take && srcOf(x) === srcOf(y));
  // Between a song and what comes after it there is a breath. A voice has one at its end already.
  next = last => {
    const x = last.line.item; if (S.mode !== 'flow' || !x) return own.next(last); if (last.line.loop) return [last.line, 0, last.line.len]; const w = last.line.whole, y = Here.goes && !Trim.isOpen() && after(x, w); if (y && y !== x) { const l = lineAt(y, depth(y, akin(x, y) ? keeps(y) : Lane.level)); return [l, l.whole ? lined() ? opens(y) : 0 : x.v ? 0 : -.4, l.len] }
    if (x.take) return [last.line, ...rangeOf(x)]; const l = x === now() ? lineAt(x) : last.line; return [l, 0, l.len] };
  onround = r => {
    const x = r.line.item, was = now(); if (!x || S.mode === 'keys') return; if (x === was) { S.rounds = r.n - S.first_; x.line = r.line; if (S.rounds && !r.line.loop) Lane.past = { x }; return bar() } if (S.mode === 'wall') return;
    leave(); const same = akin(was, x), past = { x: was, i: S.i, level: r.line.whole ? 'whole' : Lane.level }; if (same) { Lane.level = keeps(x); stand(x) } else S.i = giveBack(Math.max(0, S.feed.indexOf(x))); over_(); Lane.past = past; x.line = r.line;
    // One picture melts into the other. Where the new one is not there yet, its face is.
    if (body.classList.contains('live')) $('#still').style.backgroundImage = `url("${face(x)}")`; else comes(x, same ? 1 : 0, 1); S.since = S.came = performance.now(); S.first_ = r.n; S.rounds = 0; arrive(x) };
  // In the full video you come from one chapter into the next. Nothing jumps: only what is said about it changes, and what the heart means.
  const leads = p => p.from ?? Steps.opening(Lane.items.get(p.key)?.v?.cuts) ?? p.a, chapter = (r, t, since) => Steps.chapter(r.parts, t, leads, keyOf(now()), since), went = { t: -9, since: 0 };
  function along(t) { const x = now(), l = M.now()?.line, r = rowOf(x); if (!l?.whole || l.item !== x || lined() || !r) return; if (t < went.t - .3 || t > went.t + 2.5) went.since = t; went.t = t; const y = found(chapter(r, t, went.since)?.key); if (!y || keyOf(y) === keyOf(x)) return; delete x.lines.whole; (y.lines ??= {}).whole = y.line = l; l.item = y; stand(y); Lane.row = rowOf(y); credit(y); bar(); written(y); draw() }
  // Out of the words into a song it is black for a third of a second, and then the song is there with everything.
  ontick = (t, line, r) => {
    if (S.mode === 'keys' || line.take) return own.ontick(t, line, r); body.classList.toggle('stuck', M.top?.state() === 3); const by = n => M.rounds.find(x => x.n === r.n + n)?.line, p = line.whole || line.loop && depth() === 'whole' ? 'after' : !line.v ? t < 1 && by(-1)?.v ? 'lands' : 'after' : t < line.hit - .1 ? 'before' : t > line.len - BREATH && by(1)?.song ? 'breath' : 'line';
    if (p !== body.dataset.phase) { if (p === 'line') $('#decks').style.setProperty('--line', (line.len - t).toFixed(1) + 's'); body.dataset.phase = p } if (held == null) shows(t, line); const ms = performance.now(); if (line.whole && ms - (S.looked ?? 0) > 400) { S.looked = ms; along(t); lights() } if (S.mode === 'flow' && ms - S.came > 9000) lesson() };
  // What comes next stands ready: the one beside this one, and the one below. On a quick line the one after that as well.
  ahead = all => {
    if (S.mode !== 'flow') return; const x = now(), open = (y, level, n) => { if (!y || y === x || !well(y)) return []; const l = lineAt(y, depth(y, level)); return [[l, first(y, l), n]] }, side = beside(1), next_ = open(side, side && keeps(side), 2), low = open(below(), null, 1), far = lined() && Deck.pace() > 1 && S.feed.length > 3 ? open(S.feed[(S.i + 2) % S.feed.length], Lane.level, 1) : [];
    M.prime([[x.line, span(x)[0], all ? 9 : 0], ...(Lane.way === 'side' ? [...next_, ...low] : [...low, ...next_]), ...far]) };
  // A video YouTube will not play here: on to the next one, and it says so. Where only its player stumbled, that one begins again, twice at most.
  fail = (src, code) => {
    console.warn('YouTube refused', src, code); const n = Lane.fell.get(src) ?? 0; if (![100, 101, 150].includes(code) && n < 2) { Lane.fell.set(src, n + 1); for (const d of M.decks) if (d.mode === 'failed' && d.src === src) { if (d.for) Object.assign(d.for, { deck: null, state: 'new' }); d.for = null; d.primed = 0; d.forget() } return }
    Lane.bad.add(src); if (S.mode === 'keys') return; if (!M.now()?.line.spans.some(s => s.src === src)) return again_(); if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything right now.', 1e6);
    S.busy = false; if (S.mode === 'flow') lined() ? sideways(1) : show(near(S.i, 1), 1); hint('YouTube will not play this one here.', 3000) };

  // ---------- what hits ----------
  // From the next round on only that comes round again. The full video goes on.
  const hitIn = x => { if (x.take) return tight(lineOf(x)); if (song(x)) { const l = x.s.only[0]; return [0, l.b - l.a] } let t = 0; for (const c of x.v.cuts) { if (c.hit) return [t, t + c.b - c.a]; t += c.b - c.a } };
  function love(x, on) {
    const what = id(x); if (on) { const [a, b] = hitIn(x).map(t => +t.toFixed(2)); S.hits.set(what, x.take ? [a, b] : undefined); if (x === now() && Lane.level !== 'whole') Lane.level = null; post({ do: 'hit', what, from: a, to: b, when: +M.place().toFixed(2) }) } else { for (const k of [what, ...older.get(keyOf(x)) ?? []]) post({ do: 'unhit', what: k }); older.delete(keyOf(x)); S.hits.delete(what) }
    if (x.take && x === now()) M.range(span(x)[1]); else again_(); bar(); nav(); draw(); Press.beat(HIT, on) }
  // In the full video it means the cut that this second belongs to. Where there is none, it means what they have just heard.
  const inCut = () => { const l = M.now()?.line; if (!l?.whole) return true; const p = rowOf(now())?.parts.find(p => p.key === keyOf(now())), t = M.place(); return !p || (t > leads(p) - 1 && t < p.b + 4) };
  const same = () => Lane.loop && !Lane.loop.key ? Loop.like(rowOf(now())?.parts, Lane.loop) : null, loved = () => !!Lane.loop?.key || !!same() && Row.hit(S.hits)(same());      // what comes round is kept already
  const lights = () => { const on = String(Lane.loop ? loved() : struck(now()) && inCut()); if (HIT.getAttribute('aria-pressed') !== on) HIT.setAttribute('aria-pressed', on) };
  hit = (x, y) => { if (S.mode !== 'flow') return; if (!Lane.loop && M.started && !inCut()) again(); if (Lane.loop) return keepPart(); const it = now(), on = !struck(it); tell('hit'); love(it, on); if (!on) return; if (Math.hypot(...Press.middle(HIT).map((m, i) => m - [x, y][i])) > 40) Press.love(x, y); offer(it) };
  // Where it is now, and the way into a collection
  const kept_ = key => hint('Kept in What hit you.', 5500, 'Add to a collection', () => putIn(key)), offer = x => keyOf(x) ? kept_(keyOf(x)) : null;

  // ---------- on screen ----------
  hint = (text, ms, act, does) => { own.hint(text, ms); if (!act) return; const b = el('button', '', act); b.onclick = () => { $('#hint').classList.remove('on'); does() }; $('#hint').append(' ', b) };
  // Above stands where you are, and behind that name is everything else there is.
  function nav() { delete body.dataset.look; Ways.here($('#feels'), { q: Here.q, name: E.name, run: E.run, go: into, open: where }) }
  const where = () => Ways.sheet({ q: Here.q, go: q => into(q), anchor: $('#here'), library: a => room('/library' + (a ? '?' + a : '')), finger: T.finger });
  // Who it is, which talk it is from, and what you have to know to feel it. Whoever gives their music away for free is named as they ask to be.
  const know = el('p'); know.id = 'know'; $('#music').after(know);
  credit = x => {
    own.credit(x); body.classList.toggle('take', !!x.take); const free = song(x) && songOf(x).credit; if (!x.take) { $('#who').textContent = x.v ? x.v.who : songOf(x).by; $('#song').textContent = x.v?.from ?? '' } $('#song').hidden = song(x);
    know.textContent = x.v?.need ?? (free ? free.split(' | ').slice(0, 2).join('. ') : ''); know.title = free ? free.replaceAll(' | ', '\n') : ''; know.classList.toggle('free', !!free) };
  // The address says where you are: the place, and the one that plays.
  const written = x => { const k = keyOf(x), a = [at(), k && 'at=' + encodeURIComponent(k)].filter(Boolean).join('&'); if (!Lane.room) history.replaceState(null, '', HOME + (a ? '?' + a : '')) };
  arrive = async x => {
    if (!lined()) Lane.row = rowOf(x); own.arrive(x); draw(); if (S.feed.length - S.i < 15) grow(); written(x); G.spots.set(at(), keyOf(x)); if (x.v?.need) titles(4600 + 60*x.v.need.length); (Lane.last ??= new Map()).set(srcOf(x), S.i); slow(x); const r = await row(x); if (lined() || (now() !== x && (!r || rowOf(now()) !== r))) return; Lane.row = r; draw(); const y = below(); if (y) row(y) };      // and what is in the next one is there before they are
  // Along the lower edge is what plays, from its first second to its last. The tick is where the hit begins, and rose is what hit you. Of the full video it shows every hit
  // in there and the second you are at, and a hand can take it to another one.
  const B = $('#bar'), dabs = el('span'), says_ = el('em'); let held = null; says_.append(el('span'), el('small')); B.prepend(dabs); B.append(says_);
  // While a hand has the line it says the second for a cut as well, and what the chapter is called that it is in.
  function shows(t, l) {
    if (l.loop) hand.at(secondIn(l, Math.min(t, l.land))); const at = clamp(t/l.len, 0, 1), r = held != null && l.whole ? rowOf(now()) : null; B.style.setProperty('--at', at.toFixed(5)); $('#bar i').style.transform = `scaleX(${at})`; L.reach(at);
    [l.whole ? `${Steps.clock(t)} of ${Steps.clock(l.len)}` : held != null ? Steps.clock(secondIn(l, t)) : '', r?.kind === 'talk' ? chapter(r, t)?.title ?? '' : ''].forEach((says, i) => { const e = says_.children[i]; if (e.textContent !== says) e.textContent = says }) }
  bar = () => {
    const x = now(), r = window.M?.now(), l = r?.line.item === x ? r.line : x.line, whole = !!l.whole, loop = !!l.loop, had = loop ? loved() : struck(x), lit = Row.hit(S.hits), [a, b] = loop ? [0, l.len] : x.take ? S.hits.get(id(x)) ?? [0, 0] : [l.hit, l.hit + hitIn(x)[1] - hitIn(x)[0]], to = t => clamp(t/l.len, 0, 1)*100, tick = x.take ? l.land : l.tick ?? l.hit; body.classList.toggle('held', had && !whole); body.classList.toggle('loops', loop); body.dataset.level = whole || loop && depth() === 'whole' ? 'whole' : 'cut'; B.classList.toggle('whole', whole); lights(); hand.lit(loop ? 'again' : whole ? 'whole' : depth()); hand.draw(loop && Lane.loop ? { ...Lane.loop, long: longOf(x) || 1e6, kept: had, least: x.v ? 1 : 4 } : null);
    dabs.replaceChildren(...(whole ? rowOf(x)?.parts ?? [] : []).map(p => { const e = el('s', lit(p) ? 'struck' : ''); e.style.left = to(p.a) + '%'; e.style.width = to(p.b) - to(p.a) + '%'; return e })); $('#bar u').style.left = tick && !whole ? to(tick) + '%' : '-9px'; $('#bar b').hidden = !had || whole; $('#bar b').style.left = to(a) + '%'; $('#bar b').style.width = to(b) - to(a) + '%' };
  // To another second of what plays. In the same video the picture stays.
  function goTo(t) { const l = M.now().line; if (!M.playing) pause(); if (!M.turn(l, secondIn(l, t))) M.play(l, t, l.len, 0); else S.first_ = S.rounds = 0; shows(t, l); if (l.whole) along(t), lights() }
  { const at = e => { const r = B.getBoundingClientRect(), l = M.now().line, t = clamp((e.clientX - r.x)/r.width, 0, 1)*l.len; return l.whole ? Loop.stops(t, rowOf(now())?.parts.map(p => p.from ?? p.a) ?? [], 8*l.len/r.width) : t }; let last = 0; B.onpointerdown = e => { if (e.button || !played() || !M.started || now().take) return; B.setPointerCapture(e.pointerId); B.classList.add('taken'); body.classList.add('pulls'); held = at(e); shows(held, M.now().line) };
    B.onpointermove = e => { if (held == null) return; const l = M.now().line, ms = performance.now(); held = at(e); shows(held, l); if (l.whole && ms - last > 300) { last = ms; M.top?.yt?.seekTo?.(held, false) } };
    const let_ = went => () => { const t = held; if (t == null) return; held = null; B.classList.remove('taken'); body.classList.remove('pulls'); if (!went) return; const { line } = M.now(), from = second(); goTo(clamp(t, 0, line.len - 1)); Lane.past = null; if (!line.loop) Lane.mark = Loop.mark(null, srcOf(now()), from, second(), performance.now()) }; B.onpointerup = let_(true); B.onpointercancel = let_(false) }
  // Of a collection it is kept, and anywhere else it holds until they leave.
  function goOn(on = !Here.goes) { Here.goes = on; tell('more'); if (E.run) E.run.goes = on; else Here.auto[sort()] = on; L.draw(); again_(); hint(on ? 'One goes on to the next by itself.' : 'Each one comes round again until you go on.', 2600); if (E.run?.mine) send('/api/collect', { do: 'goes', key: E.run.key, on }).then(r => r.ok || hint('That was not kept.', 3000)) }

  // The strip: the steps of a line, or the replay graph of a talk with every hit in it. What each of them is about stands over it.
  const lane = el('div'); lane.id = 'lane'; lane.innerHTML = '<section id="again" aria-label="What comes round"></section><button class="about" title="Everything in here, G"></button><div><button aria-label="The one before this one">‹</button><button id="graph" aria-label="Everything in here"></button><button aria-label="The next one">›</button></div><nav aria-label="How much of it"></nav>'; $('#ui').append(lane);
  // The edge of everything else stands at the lower end, and stays there when the list comes up behind it.
  const foot = el('section'); foot.id = 'edge'; foot.innerHTML = '<button id="edit" title="Where it begins and ends, E">Edit</button>'; body.append(foot);
  const [before, graph, next_] = lane.querySelectorAll('#lane > div > button'), line = lane.querySelector('.about'), quiet = f => e => { e.currentTarget.blur(); f(e) }; before.onclick = quiet(() => sideways(-1)); next_.onclick = quiet(() => sideways(1)); $('#edit').onclick = quiet(() => Trim.isOpen() ? Trim.shut() : trim());
  const hand = Loop.on({ nav: lane.querySelector('nav'), box: $('#again') }, { zoom: to => zoom(to), again: () => again(), set: (a, b, end) => ends(a, b, end === 'b' ? Math.max(a, b - 3) : a), to: t => goTo(t - Lane.loop.a) });
  // A collection brings the names of its steps along. Anything else that has an order is made of what plays in it.
  const card = x => x.card ??= { key: keyOf(x), title: titleOf(x), who: x.v ? x.v.who : x.s.by, pic: x.v ? 'v-' + x.v.key : x.on.song + '-only', long: lineAt(x, 'lead').len, kind: song(x) ? 'song' : 'talk', from: x.v?.from ?? '' }, steps = () => E.run?.steps ?? S.feed.filter(x => !x.take).map(card);
  // What comes when this is over: the next videos, or the next collections
  function later(most) { if (lined()) return G.after(most); const out = [], had = new Set([srcOf(now())]); for (let i = near(S.i, 1), k = 0; k < most && S.feed[i] && !had.has(srcOf(S.feed[i])); k++) { const x = S.feed[i]; had.add(srcOf(x)); if (!x.take) out.push({ ...card(x), title: x.v?.from || titleOf(x), from: '', i }); i = near(i, 1) } return out }
  const under = e => { const b = graph.getBoundingClientRect(), t = clamp((e.clientX - b.x)/b.width, 0, 1), r = Lane.row; return lined() ? Steps.under(steps(), t) : r.parts.reduce((m, p) => Math.abs(p.a - t*r.dur) < Math.abs(m.a - t*r.dur) ? p : m) };
  const about = p => { const x = now(); line.textContent = p?.title ?? titleOf(x); line.classList.toggle('other', !!p && p.key !== keyOf(x)); for (const r of graph.querySelectorAll('[data-key]')) r.classList.toggle('over', !!p && r.dataset.key === p.key) };
  graph.onpointermove = e => e.pointerType === 'mouse' && about(under(e)); graph.onpointerleave = () => about(); for (const [b, d] of [[before, -1], [next_, 1]]) { b.onpointerenter = e => { const y = e.pointerType === 'mouse' && beside(d); if (y) about({ key: keyOf(y), title: titleOf(y) }) }; b.onpointerleave = () => about() }
  const jump = key => { const all = lined() ? steps() : Lane.row.parts, i = k => all.findIndex(p => p.key === k), here = keyOf(now()); if (key === here) play(now(), 0, 0, true); else sideways(i(key) < i(here) ? -1 : 1, key) };      // the one that plays begins once more
  graph.onclick = quiet(e => jump(under(e).key)); line.onclick = quiet(() => L.turn());
  function draw() {
    const r = Lane.row, x = now(), in_ = lined(), some = in_ ? S.feed.length > 1 : r && (r.parts.length > 1 || !!r.next), l = x.line?.whole ? 'whole' : depth(), lit = Row.hit(S.hits); lane.hidden = foot.hidden = !!x.take; $('#who').title = $('#song').title = l === 'whole' ? 'Back to the hit' : 'The full video, from here'; graph.parentNode.style.visibility = some ? '' : 'hidden';
    if (some) { lane.style.setProperty('--wide', 68 + (in_ ? 26*S.feed.length : 3.4*r.parts.length) + 'px'); graph.innerHTML = in_ ? Steps.strip(steps(), keyOf(x), lit) : Row.strip({ ...r, of: keyOf(x) }, lit) } about(); L.draw() }

  // ---------- everything in here ----------
  // Behind its edge: the list, the strip, auto play, and where it begins and ends. The list stands at the side, and the picture goes over a little. A click on the title opens it
  // too. It begins shut each time.
  const box = el('section'); box.id = 'steps'; box.hidden = true; box.setAttribute('aria-label', 'Everything in here'); body.append(box);
  const L = Steps.list(box, { turned: on => { body.classList.toggle('listing', on); if (on) tell('list') }, go: jump, pick, goes: on => goOn(on), on: i => { const y = later(6)[i]; if (y) y.q ? into(y.q) : show(y.i, 1) }, what: () => {
    const x = now(), in_ = lined(), lit = Row.hit(S.hits), r = Lane.row, n = S.feed.length, one = in_ && new Set(S.feed.map(srcOf)).size === 1; return { key: keyOf(x), run: !!E.run, many: !!E.more, need: x.v?.need, goes: Here.goes, struck: key => lit({ key }), after: later(6), ...(in_ ? { name: E.run?.title ?? (Here.q.hit ? 'What hit you' : E.name), note: E.run ? one ? `${n} chapters of one video` : `Collection of ${n}` : `${E.more ? 'Many' : n} ${n === 1 ? 'hit' : 'hits'}`, steps: steps() } : { name: r?.title ?? x.v?.from ?? titleOf(x), note: r ? Steps.chapters(r) : '', row: r }) } } });
  foot.append(L.button);
  // Another one plays in this step from now on. When it is the step that plays, it plays at once, and only then its video is asked for.
  function pick(of, to) {
    const all = E.run.steps, n = all.findIndex(s => s.key === of), a = all[n]?.all?.find(a => a.key === to), i = S.feed.findIndex(x => keyOf(x) === of), x = Lane.items.get(to); if (!a || !x || i < 0) return; const on = i === S.i; if (on) leave(); Lane.items.set(of, S.feed[i]); all[n] = { ...a, all: all[n].all }; S.feed[i] = x;
    if (on) { Lane.level = null; play(x, 1) } else { again_(); draw() } Keep.collect({ do: 'pick', key: E.run.key, of, to }).then(r => { G.clear(); if (r.key !== E.run?.key) renew({ run: r.key }) }, e => { hint(e.message, 4000); renew() }) }

  // ---------- one press, two, or a long one ----------
  // On the heart: this hits, and the next one takes that back. A long one brings up their collections. On the picture one stops it and goes on, two in the middle say that it hits, two at the left or right
  // side go five seconds back or on, and a long one brings up what can be done with it.
  const over = () => sheet.open || Ways.isOpen() || Keep.isOpen() || Steps.isOpen() || Trim.isOpen(), played = () => S.mode === 'flow' && $('#door').matches('.gone') && $('#whole').hidden, it = key => found(key) ?? now(), say = t => hint(t, 4000);      // over: something lies over the player, so that keys and swipes are not meant for it
  const kept = () => { G.clear(); lines(); if (E.run) renew() }, putIn = (of, spot) => { if (!of) return say('It is yours alone. A collection takes what comes from the library.'); const [x, y] = spot ? [spot.x, spot.y] : Press.middle(HIT); Keep.sheet({ of, anchor: Press.spot(x, y), finger: T.finger, say, done: kept }) };
  const H = Steps.hands({ run: () => E.run, name: key => titleOf(it(key)), goes: () => Here.goes, goOn: on => goOn(on), into: q => into(q), renew: q => renew(q), lines, hint: (...x) => hint(...x),
    more: (of, spot) => [{ text: E.run ? 'Put it in another collection' : 'Put it in a collection', does: () => putIn(of, spot) }, { text: 'More like this', does: () => into({ like: of }) }, { text: 'Open in the library', does: () => whole(srcOf(it(of)), cutOf(it(of)).a) }, { text: 'Ask Claude to change it', does: () => wish(of) }, { text: 'Share', does: () => out(it(of)) }] });
  const pop = (x, y, key = keyOf(now())) => { tell('more'); const spot = { x, y, below: innerHeight*.38 }; return key ? H.pop(key, spot) : Steps.menu({ ...spot, name: 'Yours', rows: [{ text: 'Auto play', on: Here.goes, does: on => goOn(on) }, { text: 'Delete it', does: toss }] }) };
  const seen = () => new DOMRect(0, 0, innerWidth - (innerWidth > 860 && body.classList.contains('listing') ? box.offsetWidth : 0), innerHeight), likes = (x, y) => { const it_ = now(); tell('hit'); Press.love(x, y); if (Lane.loop || !inCut()) return loved() ? kept_((same() ?? Lane.loop).key) : hit(x, y); if (!struck(it_)) love(it_, true); offer(it_) };
  const tap = Loop.taps({ box: seen, seek: d => seek(d), twice: likes, once: () => M.playing && played() && !over() && pause() }); Press.on($('#touch'), { ok: played, hold: pop, menu: pop, tap: (x, y, two) => M.playing ? tap(x, y, two) : (tap.drop(), pause()) });
  { const held = async () => { if (Lane.loop && !loved()) { await keepPart(); $('#hint').classList.remove('on') } if (!Lane.loop) return putIn(keyOf(now())); const { key } = same() ?? Lane.loop; if (key && key !== 'soon') putIn(key) }; Press.on(HIT, { ok: played, at: () => Press.middle(HIT), hold: held, menu: held, tap: (x, y, two) => { if (!two) hit(...Press.middle(HIT)) } }) }
  const heldIn = t => { const e = t.closest('[data-or], [data-key]'); return e.dataset.or ?? e.dataset.key }; Press.on(box, { bare: true, ok: t => t.closest('[data-or], [data-key]'), tap: () => false, hold: (x, y, t) => pop(x, y, heldIn(t)), menu: (x, y, t) => pop(x, y, heldIn(t)) });
  // In Keys the same button keeps what you have played, and says so in words.
  const heart = on => { HIT.classList.toggle('like', on); HIT.title = on ? 'This hits, Enter' : ''; on ? HIT.setAttribute('aria-label', 'This hits') : HIT.removeAttribute('aria-label') }; heart(true);

  // ---------- one thing at a time ----------
  // What there is besides listening is said once for each clip and twice at most, until somebody has done it.
  const taught = {}, LESSONS = {
    hit: () => !struck(now()) && 'Click twice when it hits you. Then only that repeats.',
    back: () => 'Click twice on the left to go five seconds back.',
    again: () => !Lane.loop && 'Repeat brings back what you just heard, until you press it again.',
    next: () => !lined() && 'Scroll for the next one.',
    side: () => beside(1) && (lined() || Lane.row?.parts.length > 1) && `The arrow right brings the next ${lined() ? 'step' : song(now()) ? 'part of this song' : 'chapter'}.`,
    more: () => 'Hold the mouse down on the picture for what can be done with it.',
    above: () => { const x = above(); return x && `Scroll up from here for ${x.q.hit ? 'what hit you' : 'your collections'}.` } };
  function lesson() { const x = now(); if (S.lessonAt === x || over() || $('#hint').classList.contains('on')) return; S.lessonAt = x; for (const [k, says] of Object.entries(LESSONS)) { const text = !S.told.has(k) && (taught[k] ?? 0) < 2 && says(); if (text) { taught[k] = (taught[k] ?? 0) + 1; return hint(text, 7000) } } }
  // A slow line says so, and the faces of the ones beside this one are fetched as soon as it plays, so that none of them comes in black.
  let waits; const slow = x => { clearInterval(waits); const t = performance.now(); let told = false; waits = setInterval(() => { if (now() !== x || S.mode !== 'flow') return clearInterval(waits); if (body.classList.contains('live')) { clearInterval(waits); if (told) $('#hint').classList.remove('on'); for (const y of [beside(1), beside(-1), below()]) if (y) new Image().src = face(y) } else if (!told && M.playing && performance.now() - t > 9000) { told = true; hint('The line is slow. It plays as soon as it is here.', 6000) } }, 400) };

  // ---------- back and on ----------
  // What hits somebody today is not always what was cut out. So they go back and on wherever they are. Past the beginning or the end of a cut the full video opens at that second
  // (Lane.wide), and nothing stops for it. What they chose (Lane.level) stays as it is, and the next one comes as it always does.
  function seek(by) {
    if (S.mode !== 'flow' || !M.started) return; awake(); const x = now(), { line: l, to: last } = M.now(), t0 = M.place(); if (x.take) return goTo(clamp(t0 + by, 0, last - .5)); tell('back'); const from = second(), p = Lane.past, s = l.spans[0], end = l.spans.at(-1);
    if (Lane.loop) { const n = Loop.past(Lane.loop, Loop.to(from, by, Lane.loop.a), longOf(x) || 1e6); return ends(n.a, n.b, n.t) }
    // It has just begun by itself, so what they heard a moment ago is the end of what was there before.
    const t = Loop.to(t0, by, 0, p ? 2 : 1); if (t < 0 && p) { Lane.past = null; if (p.x !== x) return returns(p, -t); goTo(Math.max(0, end.to + t)); return void (Lane.mark = { src: end.src, t: second(), was: end.a + end.to - end.at, at: performance.now() }) }
    if (l.whole) goTo(clamp(t, 0, l.len - 1)); else if (t < 0) widen(s.a + t); else if (t > end.to - .3) widen(end.a + t - end.at); else goTo(t); Lane.mark = Loop.mark(Lane.mark, srcOf(x), from, second(), performance.now()) }
  // The full video, from there
  function widen(t) {
    const x = now(), long = longOf(x); if (!long) return hint('The video is still loading.', 2000); Lane.wide = true; Lane.past = null; turnsTo(lineAt(x), clamp(t, 0, long - 2)); along(M.place()); lights() }
  // What plays goes on in another line of the same video: right from here, or from that second of it.
  function turnsTo(l, at) { const x = now(); x.line = l; body.classList.remove('paused'); if (!M.turn(l, at)) M.play(l, Math.max(0, (at ?? 0) - l.spans[0].a), l.len, 0); S.first_ = S.rounds = 0; bar(); draw() }
  // It went on by itself, and they want once more what was there a moment ago: its last seconds.
  function returns({ x, i, level }, left) { const same = srcOf(x) === srcOf(now()), side = same || lined(); leave(); Lane.level = level; if (side) stand(x); else S.i = giveBack(S.feed[i] === x ? i : Math.max(0, S.feed.indexOf(x))); play(now(), same || !side ? 0 : -1, side ? 0 : -1, same, left) }

  // ---------- again ----------
  // What they have just heard comes round, and the picture goes on when it is in there already. When they let go, what was there before plays on from this very second: the cut if
  // it belongs to that, or else the full video. A song goes over into its own beginning, and a voice takes a breath.
  const looped = x => { const { a, b, src } = Lane.loop, p = { kind: x.v ? 'voice' : 'song', src, a, at: 0, to: b - a, crop: x.v?.crop, ...(x.v ? { hold: GAP + .2 } : { tail: .7, fade: .5 }) }; return { v: x.v, song: x.s, on: x.on, item: x, spans: [p], len: p.to + (x.v ? .4 : 0), hit: 0, land: p.to, loop: true, shot: () => p, gain: () => set(src, x.v ? -18 : -16)*M.ebb() } };
  function again() {
    if (Lane.loop) return tell('loop'), awake(), letGo(); const x = now(); if (S.mode !== 'flow' || !M.started || x.take) return; awake(); tell('again'); const { line: l } = M.now(), p0 = M.place(), s = l.spans.findLast(s => s.at <= p0 + .01) ?? l.spans[0], till = s.a + s.to - s.at, t = Math.min(till, s.a + p0 - s.at), c = cutOf(x);
    const [a, b] = Loop.heard({ t, mark: Lane.mark?.src === s.src ? Lane.mark : null, starts: [...(rowOf(x)?.parts.flatMap(p => [leads(p), p.a]) ?? []), ...(l.whole ? [] : [s.a]), ...(c.src === s.src ? [c.a] : [])], cut: l.whole ? null : [s.a, till], long: longOf(x) || 1e6 });
    const { held } = Lane; Lane.loop = { src: s.src, a, b, key: held?.a === a && held.b === b && Row.hit(S.hits)(held) ? held.key : null }; Lane.mark = Lane.past = null; turnsTo(looped(x), t < a - .5 || t > b - 1 ? a : undefined); if (!S.told.has('loop')) hint('It repeats until you let go. The heart keeps it.', 6000) }
  function letGo() {
    const x = now(), { src, a, b, key } = Lane.loop, t = clamp(second(), a, b); Lane.held = key && { a, b, key }; Lane.loop = null; let l = lineAt(x); if (!l.spans.some(s => s.src === src && t > s.a - .1 && t < s.a + s.to - s.at - .5)) { Lane.wide = true; l = lineAt(x) }
    x.line = l; if (M.turn(l)) { S.first_ = S.rounds = 0; bar(); draw() } else turnsTo(l, t); Lane.mark = { src, t: a, was: b, loop: true }; if (l.whole) along(M.place()), lights() }
  // It begins or ends somewhere else now, and t is where it plays. A cut that was made of it goes along, as soon as the hand rests.
  function ends(a, b, t) { const l = Lane.loop; if (!l) return bar(); const other = l.a !== a || l.b !== b; Object.assign(l, { a, b }); turnsTo(looped(now()), t); if (other && l.key) follows(l) }
  const follows = l => { clearTimeout(l.later); l.later = setTimeout(() => l.key && l.key !== 'soon' && ask_({ part: { key: l.key, a: l.a, b: l.b } }).then(() => anew(l.key), e => say(e.message)), 900) };
  // On a keyboard: here it begins, and there it ends.
  function edge(end) { if (S.mode !== 'flow' || !M.started || now().take) return; awake(); const t = +second().toFixed(2), l = Lane.loop; if (l) return end === 'a' ? t < l.b - 1 && ends(t, l.b, t) : t > l.a + 1 && ends(l.a, t, l.a); if (end === 'b') return again(); Lane.mark = { src: srcOf(now()), t, was: t, sure: true }; hint('It begins here. Press ] where it ends.', 6000) }
  // What comes round becomes a cut like every other one, and goes on coming round. The next press takes it out again. In a song it is one more place, in a talk a line of its own.
  const ask_ = async v => { const r = await send('/api/keep', v).catch(() => null), j = await r?.json().catch(() => null); if (!r?.ok) throw new Error(j?.error ?? 'The connection broke off. Try it once more.'); return j };
  async function keepPart() {
    const l = Lane.loop, x = now(), { a, b, key: was } = l, name = k => x.v ? `${k} > - 1` : ` > ${k} 1`, there = same(); tell('hit'); if (l.busy) return; if (there) { const y = found(there.key), on = !loved(); if (!y) return; love(y, on); return void (on && kept_(there.key)) } l.busy = true; l.key = was ? null : 'soon'; bar(); Press.beat(HIT, !was);
    try {
      if (was) { await ask_({ part: { away: was } }); S.hits.delete(name(was)); await anew(was); hint('It is gone again.', 2400) }
      else { const r = await ask_({ part: { src: l.src, a, b, near: keyOf(x), length: longOf(x) } }); if (r.was) renamed(r.was, r.now); l.key = r.key; const y = await anew(r.key), [from, to] = y ? hitIn(y).map(t => +t.toFixed(2)) : [0, +(b - a).toFixed(2)]; S.hits.set(name(r.key)); post({ do: 'hit', what: name(r.key), from, to, when: to }); draw(); kept_(r.key); if (l.a !== a || l.b !== b) follows(l) }
    } catch (e) { l.key = was; say(e.message) } l.busy = false; if (Lane.loop === l) bar() }
  // The video it is in is asked for once more, so that what was made or changed just now stands in there like everything else.
  async function anew(key) { const x = now(); Lane.rows.clear(); Lane.where.clear(); if (key !== keyOf(x)) { Lane.items.delete(key); delete E.songs[key] } const r = await row(x); if (r && !lined() && now() === x) Lane.row = r; bar(); draw(); return found(key) }
  // A song that came with the app is their own from then on, and every place in it goes by another name.
  function renamed(from, to) {
    const name = k => k.startsWith(from + '~') ? to + k.slice(from.length) : k; for (const x of new Set([...S.feed, ...Lane.items.values(), now()])) if (song(x) && name(x.on.song) !== x.on.song) { x.on.song = x.s.key = name(x.on.song); delete x.card }
    Lane.items = new Map([...Lane.items].map(([k, x]) => [name(k), x])); S.hits = new Map([...S.hits].map(([k, v]) => [k.startsWith(' > ') ? ' > ' + name(k.slice(3)) : k, v])); E.order = E.order.map(name); for (const k of Object.keys(E.songs)) if (name(k) !== k) { E.songs[name(k)] = E.songs[k]; delete E.songs[k] } for (const s of E.run?.steps ?? []) for (const a of [s, ...s.all ?? []]) a.key = name(a.key); G.clear(); written(now()) }

  // ---------- by ear ----------
  // Where a song begins: a tenth of a second earlier or later, heard again at once.
  async function nudge(by) {
    const x = now(), m = x.on.song.match(/^(.+)~(\d+)$/); if (!song(x) || !m) return; const r = await send('/api/nudge', { key: m[1], n: m[2] - 1, by }), got = await r.json(); if (!r.ok) return say(got.error); Object.assign(x.s.only[0], got); delete x.lines; if (now() !== x) return; x.line = lineAt(x); M.play(x.line, 0, x.line.len, 0); bar(); hint(`Begins at ${got.a.toFixed(1)} s`, 1600) }

  // ---------- where it begins and ends ----------
  // While somebody moves its ends a copy plays that has them where they are now, round after round. The cut itself stays as it was until they keep it. It stands
  // where the list stands.
  const bench = el('section'); bench.id = 'trim'; bench.hidden = true; bench.setAttribute('aria-label', 'Edit this cut'); body.append(bench);
  const second = () => secondIn(M.now()?.line, M.place()), afresh = () => { G.clear(); Lane.rows.clear(); Lane.where.clear(); if (lined()) return renew(); const x = now(); row(x).then(r => { if (now() !== x) return; Lane.row = r; draw() }) };
  function trim() {
    const x = now(), key = keyOf(x), i = S.i, level = Lane.level, src = srcOf(x); if (!key || S.mode !== 'flow' || Trim.isOpen() || over()) return; if (Lane.loop) letGo(); const look = on => { body.classList.toggle('trims', on); body.classList.toggle('listing', on || L.isOpen()); $('#edit').setAttribute('aria-pressed', on) }, again = () => { credit(x); play(x, 0, 0, true) }; look(true); $('#hint').classList.remove('on');
    Trim.cut(bench, { x, key, src, sung: song(x), dur: longOf(x), struck: struck(x), now: second, say: hint, undone: () => { again(); afresh() },
      more: () => { const { a } = cutOf(x); Trim.shut(); room(`/video/${src}?t=${Math.floor(a)}&edit=${encodeURIComponent(key)}`) },
      // free: a second that may lie outside of it, to hear what is said there
      play(y, t, free) { S.feed[i] = y; Lane.wide = false; Lane.level = song(y) ? 'hit' : 'lead'; y.line = lineAt(y); let l = { ...y.line, hit: 0, tick: y.line.hit }; const s = l.spans.find(s => t > s.a - .06 && t < s.a + s.to - s.at - .1); if (!s && free) { const p = { ...l.spans[0], a: t, at: 0, to: 12 }; l = { ...l, spans: [p], len: 12, land: 12, shot: () => p } } body.classList.remove('paused'); if (!M.turn(l, t)) M.play(l, s ? s.at + Math.max(0, t - s.a) : 0, l.len, 0); bar(); draw() },
      over(t) { if (M.playing) M.pause(); M.top?.yt?.seekTo?.(t, false) },
      shut(kept, own) { S.feed[i] = x; Lane.level = level; look(false); if (own) return into(Here.q, own); again(); if (kept) afresh() } }) }

  // ---------- what Claude should do ----------
  // What it should change about a cut. A click on what is said most often, or their own words.
  const sheet = el('dialog'), T = { at: -1, of: null, finger: false }, WISH = { talk: ['It begins too late', 'It ends too soon', 'Make it shorter', 'Find more like this'], song: ['It opens up too early', 'It opens up too late', 'Take another part of it', 'Find more like this'] }; sheet.id = 'sheet'; sheet.innerHTML = '<input placeholder="What should be different?" aria-label="What should be different?" autocomplete="off" spellcheck="false" maxlength="200"><ul></ul>'; sheet.setAttribute('aria-label', 'What should be different?'); body.append(sheet); const field = $('#sheet input'), rows = $('#sheet ul');
  // A finger gets no keyboard over the list until it touches the field. A computer can have both, so what counts is what was used last.
  addEventListener('pointerdown', e => T.finger = e.pointerType === 'touch', true); addEventListener('keydown', () => T.finger = false, true);
  function wish(key = keyOf(now())) { if (sheet.open) return sheet.close(); if (!key) return; T.of = key; T.kind = song(it(key)) ? 'song' : 'talk'; T.at = -1; field.value = ''; list(); const b = lane.getBoundingClientRect(); sheet.style.setProperty('--x', clamp(b.x + b.width/2 - 250, 12, innerWidth - 512) + 'px'); sheet.style.setProperty('--b', innerHeight - b.y + 8 + 'px'); field.disabled = !!T.finger; sheet.showModal(); field.disabled = false; if (!T.finger) field.focus() }
  function list() { const own = field.value.trim(); T.found = own ? [own] : WISH[T.kind]; rows.replaceChildren(...T.found.map((t, i) => { const li = el('li', i === T.at ? 'at' : ''), b = el('button', 'to', t); if (own) b.append(el('small', '', 'Ask')); b.onclick = () => ask(t); li.append(b); return li })) }
  async function ask(text) { if (!text) return; const r = await send('/api/ask', { text, key: T.of }).then(r => r.json()).catch(() => null); if (!r?.link) return; sheet.close(); if (SITE) return hint('Kept for Claude. You read in the library what it did.', 6000); location.href = r.link; hint('Claude opens with your words in it. Press Enter there.', 6000) }
  field.oninput = () => { T.at = field.value.trim() ? 0 : -1; list(); rows.scrollTop = 0 }; sheet.onclick = e => { if (e.target === sheet) sheet.close() }; for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) sheet.addEventListener(w, e => e.stopPropagation(), { passive: true }); sheet.onclose = () => awake();
  function typing(e) { const k = e.key; e.stopImmediatePropagation(); if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); T.at = clamp(T.at + (k === 'ArrowDown' ? 1 : -1), 0, T.found.length - 1); list() } else if (k === 'Enter' && e.target === field) { e.preventDefault(); ask(field.value.trim() || T.found[T.at]) } }
  // What goes out is made in the library, over the page of the talk or the song it is from.
  function out(x = now()) { const key = S.mode !== 'keys' && keyOf(x); if (key) room(`/video/${srcOf(x)}?t=${Math.floor(cutOf(x).a)}&share=${encodeURIComponent(key)}`) }

  // ---------- the wall ----------
  // Every tile is a face, or a picture of the song, and the one you point at plays its hit. The cuts of one talk go by what they are about: by the name of the
  // speaker they would all be called the same.
  let many = new Map(); build = () => { many = new Map(); for (const x of S.feed) if (x.v) many.set(srcOf(x), (many.get(srcOf(x)) ?? 0) + 1); own.build(); S.feed.forEach((x, i) => { if (x.v) $('#wall').children[i].firstChild.style.backgroundImage = `url("${face(x)}")` }) };
  name = x => { if (x.take) return own.name(x); const s = song(x), all = !s && x.v.title && many.get(srcOf(x)) > 1, t = el('span', '', s ? x.s.title : all ? x.v.title : x.v.who); t.append(el('small', '', s ? x.s.by : all ? x.v.who : x.v.title)); return t };
  const hear = x => { x.line = lineAt(x, 'hit'); M.play(x.line, 0, x.take ? tight(x.line)[1] : song(x) ? Math.min(x.line.len, 15) : x.line.len) };
  point = i => { if (S.mode !== 'wall' || S.i === i) return; leave(); S.i = i; S.since = performance.now(); S.rounds = S.first_ = 0; const x = now(); body.classList.remove('live'); still(face(x)); nest(); hear(x) };
  $('#wall').addEventListener('scroll', () => { const w = $('#wall'); if (S.mode === 'wall' && w.scrollTop + w.clientHeight > w.scrollHeight - 900) grow() }, { passive: true });

  // ---------- the library and the whole thing lie over the player, which waits where you left it ----------
  function room(url) { M.pause(); const w = $('#whole'), f = el('iframe'); f.src = url; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write'; f.onload = () => f.contentWindow.focus(); w.replaceChildren(f); w.classList.add('room'); w.hidden = false; Lane.room = true; history.pushState({ room: true }, '', url) }
  whole = (src, t) => room(`/video/${src}?t=${Math.max(0, Math.floor(t))}`);
  // What was changed in there is here when they come back.
  close = () => { if (!own.close()) return false; $('#whole').classList.remove('room'); if (Lane.room) { Lane.room = false; history.back() } window.focus(); G.clear(); lines(); if (E.run) renew(); else if (!lined()) { Lane.rows.clear(); Lane.where.clear(); const x = now(); row(x).then(r => { if (now() !== x) return; Lane.row = r; draw() }) } return true };
  addEventListener('popstate', () => { if (Lane.room) { Lane.room = false; close() } });
  // The library says what to play, and the player goes over into it. The page stays, and with it everything that is loaded.
  addEventListener('message', e => { if (e.origin !== location.origin) return; if (e.data === 'back') return close(); if (!e.data?.play) return; const { at: key, ...q } = e.data.play; $('#door').classList.add('gone'); close(); into(Ways.read(new URLSearchParams(q).toString()), key) });
  const library = () => room('/library' + (at() ? '?' + at() : ''));      // it opens on the place that plays
  // Flow is all there is. What somebody made in Keys or on the wall before stays written down in their marks.
  mode = m => {
    if (m === 'library') library() };

  // ---------- keys ----------
  const KEYS = [['Next chapter, or next step', '→ ←, Shift and scroll'], ['Next video, or next collection', 'Scroll, ↓ ↑'], ['Everything in here, auto play', 'G'], ['Hit, build-up, full video', '1 2 3'], ['This hits', 'Click twice in the middle, Enter'], ['Into a collection', 'Hold the heart, Shift P'], ['What can be done with it', 'Hold the picture, P'], ['Back or on 5 seconds, with Shift 30', 'Click twice at the side, J L'], ['Again what I just heard, and let go', 'R'], ['It begins here, it ends here', '[ ]'], ['Auto play', 'A'], ['Pause', 'Click, Space'], ['A song begins earlier, later', ', .'], ['Edit where it begins and ends', 'E'], ['Where to', 'T'], ['More like this', 'M'], ['Ask Claude to change it', 'C'], ['Share this one', 'S'], ['Library, search', '/'], ['Full screen', 'F'], ['One step out', 'Esc']];
  const goes = by => { if (M.started) Loop.went(by, { box: seen() }); seek(by) }, help = el('div'); help.id = 'help'; help.hidden = true; help.append(...KEYS.map(([what, key]) => { const p = el('p', '', what); p.append(el('kbd', '', key)); return p })); help.onclick = () => help.hidden = true; body.append(help);
  addEventListener('keydown', e => {
    if (sheet.open) return typing(e); if (Trim.isOpen()) { if (e.target.closest?.('#trim')) return; const does = { Escape: Trim.shut, e: Trim.shut, E: Trim.shut, ' ': pause }[e.key]; e.stopImmediatePropagation(); if (does && !e.ctrlKey && !e.metaKey) { e.preventDefault(); does() } return } if (over() || e.target.closest?.('#steps input')) return e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey || e.altKey || !$('#door').matches('.gone') || !$('#whole').hidden) return; const k = e.key.length > 1 ? e.key : e.key.toLowerCase(), take = f => { e.preventDefault(); e.stopImmediatePropagation(); f() };
    if (!help.hidden) return take(() => help.hidden = true); if (k === 'Escape' && L.isOpen()) return take(L.close); if ((k === ' ' || k === 'Enter') && e.target.closest?.('#steps')) return e.stopImmediatePropagation(); if (k === '?') return take(() => help.hidden = false); if (k === '/') return take(library); if (k === 't' || k === '#') return take(() => where()); if (S.mode !== 'flow') return; const r = lane.getBoundingClientRect();
    const act = ({ g: L.turn, 1: () => zoom('hit'), 2: () => zoom('lead'), 3: () => zoom('whole'), j: () => goes(e.shiftKey ? -30 : -5), l: () => goes(e.shiftKey ? 30 : 5), r: again, '[': () => edge('a'), ']': () => edge('b'), ',': () => nudge(-.1), '.': () => nudge(.1), m: () => keyOf(now()) && into({ like: keyOf(now()) }), a: () => goOn(), e: trim, p: () => e.shiftKey ? putIn(keyOf(now())) : pop(r.x + r.width/2, r.y), c: () => wish(), s: () => out() })[k]; if (act) take(act) }, true);
  let far = 0, rest, x0, y0; const free = e => played() && !over() && !e.target.closest?.('dialog');
  addEventListener('wheel', e => { const across = Math.abs(e.deltaX) > Math.abs(e.deltaY); if (!across) { if (over() || e.target.closest?.('#steps')) e.stopImmediatePropagation(); return } if (!free(e)) return; e.stopImmediatePropagation(); clearTimeout(rest); rest = setTimeout(() => far = 0, 160); far += e.deltaX; if (Math.abs(far) > 50 && Math.abs(far) < 1e5) { sideways(Math.sign(far)); far = 1e6*Math.sign(far) } }, { capture: true, passive: true });
  addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { capture: true, passive: true }); addEventListener('touchend', e => { const dx = x0 - e.changedTouches[0].clientX, dy = y0 - e.changedTouches[0].clientY; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)*1.2) { if (free(e)) { e.stopImmediatePropagation(); sideways(Math.sign(dx)) } } else if (over() || e.target.closest?.('#steps')) e.stopImmediatePropagation() }, { capture: true, passive: true });

  const ready = setInterval(() => {
    if (!window.M) return; clearInterval(ready); { const b = el('button', '', 'Library'); b.onclick = () => { b.blur(); library() }; $('#modes').replaceChildren(b) } $('#who').onclick = $('#song').onclick = quiet(() => zoom(depth() === 'whole' ? depth(now(), null) : 'whole')); lines(); const x = now(); if (!lined()) row(x).then(r => { if (now() !== x) return; Lane.row = r; draw() }); draw();
    const plainFeels = ['alive', 'love', 'loss', 'fight', 'beyond', 'joy', 'yours', 'kept'], more = S.feels.filter(f => !plainFeels.includes(f) && /^[a-z]+$/.test(f)); if (more.length) { const st = el('style'); st.textContent = more.map(f => `[data-look=${f}] #wall .tile[data-feel=${f}]`).join(', ') + ' { filter: none }'; document.head.append(st) } }, 60);
  window.flowReady();
}
