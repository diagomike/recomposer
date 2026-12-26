/* What is new around the player. The player's own files stay exactly as they were.
   What plays is a place in the library: everything, a person, a topic, a mood, what hit you, a collection. Down is a different talk or song in it. Sideways is
   the next thing in the same one, hit after hit, or each with what builds up to it, whichever you are in. Every hit can be opened: the hit, its build-up, and
   the whole thing with its words. In a collection up and down go through it in its order, and it begins again at the end. */
const Lane = { rows: new Map(), items: new Map(), row: null, level: null, way: 'down', slot: null };
{
  const keyOf = x => x.take ? null : x.v?.key ?? x.on.song, srcOf = x => x.take ? x.take.id : x.v ? x.v.cuts.find(c => c.hit).src : songOf(x).src, song = x => !x.v && !x.take;
  const own = { feed, near, arrive, ahead, show, next, mode, close, bar, go, credit, hit, build, name }, HOME = location.pathname, SITE = !!document.documentElement.dataset.site;      // on the website this page has an address of its own
  // The place that is open, and whether one goes on to the next by itself there instead of coming round again.
  const Here = { q: Ways.read(location.search), goes: false, was: null }, at = () => Ways.address(Here.q), inOrder = () => !!(E.run || Here.q.hit || Here.q.loose || Here.q.keys), given = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null), send = (u, v) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });

  // What hits you in a song is the cut, from its first second to its last. In a talk it is the line, and the song it lands in.
  const HIT = $('#hit'), cutOf = x => { const l = songOf(x).only[0]; return [0, l.b - l.a] };
  hit = (x, y) => { const it = now(), k = id(it); own.hit(x, y); const on = S.hits.has(k); if (song(it) && on) { const [from, to] = cutOf(it); S.hits.set(k, [from, to]); M.range(lineOf(it).len); post({ do: 'hit', what: k, from, to: +to.toFixed(2) }); bar() } E.saved = S.hits.size; nav(); Press.beat(HIT, on); if (!on) return Keep.hide(); if (Math.hypot(...Press.middle(HIT).map((m, i) => m - [x, y][i])) > 40) Press.love(x, y); teach() };

  // ---------- which one ----------
  const made = k => { const v = E.voices.find(v => v.key === k), s = E.songs[k], over = E.run?.over?.[k]; return v ? { v, feel: v.feel, on: over ? v.on.find(o => o.song === over.song && (o.land ?? 0) === over.land) ?? { ...over } : v.on[S.pick[v.key] ?? 0] ?? v.on[0] } : s?.only.length ? { v: null, feel: s.feels?.[0] ?? 'joy', on: { song: k, land: 0 } } : null };
  // In the order the library gives it. What you played in Keys yourself comes after that.
  feed = () => { own.feed(); if (E.order) { const old = new Map(S.feed.map(x => [keyOf(x), x])); S.feed = [...E.order.map(k => old.has(k) && !E.run?.over?.[k] ? old.get(k) : made(k)).filter(Boolean), ...(at() ? [] : S.feed.filter(x => x.take))] }
    for (const x of S.feed) if (song(x)) { x.feel = songOf(x).feels?.[0] ?? 'joy'; if (S.hits.has(id(x))) S.hits.set(id(x), cutOf(x)) } S.feels = [...new Set(E.voices.map(v => v.feel))]; if (Here.was !== at()) { Here.was = at(); Here.goes = E.run ? E.run.goes : !!Here.q.hit } nav();
    if (E.at) { const i = S.feed.findIndex(x => keyOf(x) === E.at || (song(x) && x.on.song.startsWith(E.at + '~'))); if (i >= 0) S.i = i; delete E.at } };
  // The next part of a long place comes before you are at the end of this one.
  let growing = null; async function grow() { if (!E.more || growing) return; const a = at(), from = E.more; growing = given(`/api/edits?${a}&from=${from}${Here.first ? '&at=' + encodeURIComponent(Here.first) : ''}`); const d = await growing; growing = null; if (!d || a !== at() || E.more !== from) return; Object.assign(E.songs, Object.fromEntries(Object.entries(d.songs).filter(([k]) => !E.songs[k]))); const had = new Set(E.voices.map(v => v.key)); E.voices.push(...d.voices.filter(v => !had.has(v.key))); for (const [k, m] of Object.entries(d.media)) E.media[k] ??= m; const new_ = d.order.filter(k => !E.order.includes(k)); E.order.push(...new_); E.more = d.more; S.feed.push(...new_.map(made).filter(Boolean)); if (S.mode === 'wall') longer() }
  // The wall gets longer below, and what you are looking at stays where it is.
  function longer() { const w = $('#wall'), top = w.getBoundingClientRect().top, i = [...w.children].findIndex(t => t.getBoundingClientRect().bottom > top), y = w.children[i]?.getBoundingClientRect().top; build(); if (w.children[i]) w.scrollTop += w.children[i].getBoundingClientRect().top - y; nest() }
  // Above stands where you can go: everything, the few places you use most, what hit you, and behind the dots all the others. In Keys it is the feelings of the voices.
  function nav() {
    const box = $('#feels'), look = (b, f) => { b.onpointerenter = () => body.dataset.look = f; b.onpointerleave = () => delete body.dataset.look; return b }; delete body.dataset.look;
    if (S.mode === 'keys') return box.replaceChildren(...S.feels.map(f => { const b = el('button', '', Ways.big(f)); b.dataset.feel = f; b.onclick = () => own.go(f, false); return look(b, f) }), ...(S.hits.size ? [(k => (k.id = 'kept', k.onclick = () => own.go(null, true), k))(el('button', '', 'What hit you'))] : []));
    Ways.strip(box, { q: Here.q, name: E.name, bar: E.bar ?? [], saved: E.saved, run: E.run, dots, go: into, open: where, look }); count_() }
  // Where you are in a collection, and whether it goes on by itself
  function count_() { turn.hidden = S.mode !== 'flow' || !(inOrder() || Here.goes); turn.children[0].textContent = `${S.i + 1} of ${E.more ? 'many' : S.feed.length}`; goes.setAttribute('aria-pressed', Here.goes) }
  // What you have to know to feel it stands under the name, where a cut has that, and stays as long as it takes to read. Free music says whom to thank.
  const know = el('p'), tip = $('#song').title; know.id = 'know'; $('#who').after(know);
  credit = x => { own.credit(x); know.textContent = x.v?.need ?? ''; const owed = songOf(x).credit; $('#song').title = owed ? owed.replaceAll(' | ', '\n') : tip; if (S.mode !== 'keys') { for (const b of $('#feels').children) b.classList.toggle('on', b.dataset.at === at()); count_() } put.hidden = !keyOf(x) };
  // Another part of the library takes the place of this one. The music goes over into it as from one hit to the next, and on the wall its pictures are laid out.
  async function enter(q, key) {
    const a = Ways.address(q), d = await given(`/api/edits?${a}${key ? '&at=' + encodeURIComponent(key) : ''}`); if (!d) return hint('The connection broke off. Try it once more.', 4000), false; if (!d.voices.length && !Object.values(d.songs).some(s => s.only?.length)) return hint('Nothing is in there yet.', 3000), false;
    leave(); Lane.slot = Lane.last = Lane.row = Lane.level = null; Lane.rows.clear(); Lane.items.clear(); variants.clear(); Object.assign(E, { songs: d.songs, voices: d.voices, lanes: d.lanes, order: d.order, more: d.more, light: d.light, run: d.run, name: d.name, bar: Ways.steady(E.bar, d.bar), saved: d.saved, at: key }); Object.assign(E.media, d.media); Here.q = q; Here.was = null; Here.first = key; S.kept = false; S.i = 0; feed(); if (a) post({ do: 'go', what: a }); return true }
  const into = async (q, key) => { if (!await enter(q, key)) return false; if (S.mode === 'wall' && !key) { build(); $('#wall').scrollTop = 0; body.classList.remove('live'); still(face(now())); nest(); const l = lineOf(now()); M.play(l, Math.max(0, l.land - .05), rangeOf(now())[1]); credit(now()); written(now()); return true } if (S.mode !== 'flow') mode('flow', true); show(S.i); return true };
  const where = b => Ways.sheet({ q: Here.q, go: async (q, same) => { if (!same) return into(q); E.bar = Ways.steady(E.bar, await given('/api/bar')); nav() }, anchor: b?.getBoundingClientRect ? b : dots, library: a => room('/library' + (a ? '?' + a : '')), finger: T.finger });
  // Down goes to the next talk or song. In a small place that is where you last were in it, or where people go back to most. A long one brings every talk once and
  // then each of them again, and what has an order of its own is gone through in it.
  near = (i, d) => { if (inOrder()) return own.near(i, d); const n = S.feed.length, here = srcOf(S.feed[i]); let j = i; for (let k = 0; k < n; k++) { j = (j + d + n) % n; if (srcOf(S.feed[j]) !== here) break } const there = srcOf(S.feed[j]); if (there === here) return own.near(i, d); if (!E.lanes || E.light) return j; const last = Lane.last?.get(there), top = S.feed.findIndex(x => x.v?.top && srcOf(x) === there); return last !== undefined && srcOf(S.feed[last]) === there ? last : top >= 0 ? top : S.feed.findIndex(x => srcOf(x) === there) };
  // The address says where you are: the place, and the one that plays.
  const written = x => { const k = keyOf(x), a = [at(), k && 'at=' + encodeURIComponent(k)].filter(Boolean).join('&'); if (!Lane.room) history.replaceState(null, '', HOME + (a ? '?' + a : '')) };
  const remember = () => (Lane.last ??= new Map()).set(srcOf(now()), S.i);

  // One row: every hit of the talk or song you are in, with its replay graph.
  async function row(x) {
    const key = keyOf(x); if (!key) return null;
    if (!Lane.rows.has(key)) Lane.rows.set(key, fetch(`/api/row?of=${encodeURIComponent(key)}&${at()}`).then(r => r.json()).then(r => { if (!r.of) return null;
      for (const [k, s] of Object.entries(r.songs)) if (!E.songs[k]) Object.defineProperty(E.songs, k, { value: s, enumerable: false, writable: true });      // there to be played, not a tile of its own
      for (const [k, m] of Object.entries(r.media)) E.media[k] ??= m;
      for (const v of r.voices) if (!Lane.items.has(v.key)) Lane.items.set(v.key, { v, feel: v.feel, on: v.on[S.pick[v.key] ?? 0] ?? v.on[0] });
      for (const [k, s] of Object.entries(r.songs)) if (s.only.length && !Lane.items.has(k)) Lane.items.set(k, { v: null, feel: s.feels?.[0] ?? 'joy', on: { song: k, land: 0 } }); return r }).catch(() => null));
    return Lane.rows.get(key) }
  const item = key => key && (S.feed.find(x => keyOf(x) === key) ?? Lane.items.get(key)), beside = d => { const r = Lane.row; if (!r) return null; const i = r.parts.findIndex(p => p.key === r.of), n = i + d; return item(r.parts[n]?.key ?? (d > 0 ? r.next : r.prev) ?? r.parts.at(d > 0 ? 0 : -1)?.key) };

  // The song changes under the words with the arrows. Sideways it is the other way round: the song stays and the next words come in over it. That is
  // also why it is quick, since every video it needs is open already.
  const variants = new Map();
  function over(to, x = now()) {
    if (!to?.v || !x.v || srcOf(to) !== srcOf(x) || to.on.song === x.on.song || [...S.hits.keys()].some(k => k.startsWith(to.v.key + ' > '))) return to; const k = `${to.v.key} > ${x.on.song} ${x.on.land}`;
    if (!variants.has(k)) variants.set(k, { v: to.v, feel: to.feel, on: to.v.on.find(o => o.song === x.on.song) ?? { ...x.on } }); return variants.get(k) }

  // ---------- moving ----------
  // What you came to sideways stands in the place you are in. When you go on it gives the place back, unless it hit you: then it stays beside it.
  function giveBack(i) { const s = Lane.slot; if (!s || i === s.i) return i; Lane.slot = null; const x = S.feed[s.i]; S.feed[s.i] = s.was; if (S.hits.has(id(x))) { S.feed.splice(s.i + 1, 0, x); if (i > s.i) i++ } return i }
  show = (i, dir) => { leave(); i = giveBack(i); Lane.level = null; Lane.way = 'down'; own.show(i, dir) };
  function sideways(d, key) {
    if (S.mode !== 'flow' || S.busy) return; const x = now(), found = key ? item(key) : beside(d), to = over(found); if (!to || found === x || keyOf(to) === keyOf(x)) return; const deep = level() === 'lead'; S.busy = true; setTimeout(() => S.busy = false, 420); tell('side'); leave();
    const j = S.feed.indexOf(found); if (E.lanes && !E.light && !inOrder() && j >= 0) { S.i = j; S.feed[j] = to } else { const i = S.i; Lane.slot ??= { i, was: x }; S.feed[i] = to }
    S.kept = false; Lane.way = 'side'; Lane.level = deep ? 'lead' : song(to) ? null : 'hit'; S.since = performance.now(); S.rounds = 0; body.dataset.phase = 'before'; const s = $('#still'); still(face(to), 'side'); s.animate([{ translate: `${d < 0 ? -100 : 100}% 0`, opacity: 1 }, { translate: '0 0', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    const l = lineAt(to); M.play(l, ...span(l), 360); arrive(to) }

  // On the wall the cuts of one talk go by what they are about. By the name of the speaker they would all be called the same.
  let many = new Map(); build = () => { many = new Map(); for (const x of S.feed) if (x.v) many.set(srcOf(x), (many.get(srcOf(x)) ?? 0) + 1); own.build() };
  name = x => { if (!x.v?.title || !(many.get(srcOf(x)) > 1)) return own.name(x); const t = el('span', '', x.v.title); t.append(el('small', '', x.v.who)); return t };

  // ---------- closer and further away ----------
  const plain = x => { if (Lane.built === x.line) delete x.line; return lineOf(x) }, level = () => Lane.level ?? (song(now()) || S.hits.has(id(now())) ? 'hit' : 'lead');
  const span = l => song(l.item) || Lane.level === 'lead' ? [0, l.len] : Lane.level === 'hit' ? tight(l) : rangeOf(l.item);
  // What builds up to a song's landing is the song itself, some seconds earlier.
  function buildUp(x) { const s = songOf(x), land = s.only[0], back = Math.min(14, land.a), p = { kind: 'song', src: s.src, a: land.a - back, at: 0, to: land.b - land.a + back, tail: .7, fade: .5 }; return { on: x.on, item: x, song: s, mix: S.mix, spans: [p], shot: () => p, gain: () => set(s.src, -15)*M.ebb(), len: p.to, land: back, hit: back } }
  const lineAt = x => Lane.level === 'lead' && song(x) ? x.line = Lane.built = buildUp(x) : plain(x);
  function zoom(to) {
    const x = now(); if (S.mode !== 'flow') return; tell('level'); if (to === 'whole') { const c = x.v?.cuts.find(c => c.hit); return c ? whole(c.src, c.a - 6) : whole(songOf(x).src, landOf(x).a) }
    Lane.level = to; const l = lineAt(x), [a, b] = span(l); body.dataset.phase = 'before'; still(face(x)); M.play(l, a, b, 0); bar(); draw() }
  // Where one goes on to the next by itself it comes in what you are in: only the hits, or each with its build-up.
  next = last => { const x = last.line.item; if (S.mode !== 'flow') return own.next(last); if (Here.goes) { const y = S.feed[near(Math.max(0, S.feed.indexOf(x)), 1)]; if (y && y !== x) { const l = lineOf(y); return [l, ...(Lane.level === 'hit' && !song(y) ? tight(l) : Lane.level === 'lead' ? [0, l.len] : rangeOf(y))] } } return Lane.level && x === now() ? [last.line, ...span(last.line)] : own.next(last) };
  async function goOn() { Here.goes = !Here.goes; count_(); hint(Here.goes ? 'One goes on to the next by itself.' : 'Each one comes round again until you go on.', 2600); M.range(M.now().to); if (E.run?.mine) { E.run.goes = Here.goes; const r = await send('/api/collect', { do: 'goes', key: E.run.key, on: Here.goes }); if (!r.ok) hint('That was not kept.', 3000) } }

  // A few seconds back or on. Inside one piece the video simply jumps.
  function skip(d) {
    if (S.mode !== 'flow' || !M.started) return; const r = M.now(), to = clamp(M.place() + d, r.from, r.to - .5), by = to - M.place(), i = M.live.find(i => i.state === 'on' && ['voice', 'song'].includes(i.s.kind) && i.end > M.t); if (!M.playing) pause();
    if (i && M.t + by >= i.start && M.t + by < i.end - .3) { M.t += by; i.deck.sought = 0; i.deck.seek(i.a + M.t - i.start) } else M.play(r.line, to, r.to, 0) }
  // The landing by ear: a tenth of a second earlier or later, heard again at once.
  async function nudge(by) {
    const x = now(), key = x.on.song.replace(/~\d+$/, ''), n = x.on.song.includes('~') ? x.on.song.match(/~(\d+)$/)[1] - 1 : x.v || x.take ? x.on.land ?? 0 : songOf(x).lands.length, r = await fetch('/api/nudge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, n, by }) }), got = await r.json();
    if (!r.ok) return hint(got.error, 4000); const l = x.v || x.take ? songOf(x).lands[n] : songOf(x).only[0]; Object.assign(l, got); for (const y of [...S.feed, ...Lane.items.values()]) delete y.line; const line = lineOf(x); M.play(line, Math.max(0, line.land - 3), rangeOf(x)[1], 0); hint(`Lands at ${got.a.toFixed(1)} s`, 1600) }

  // This hit as an edit: what is said here leads up to the song, and the song opens up on the face that has just said it.
  async function edit() { const x = now(); if (!x.v) return hint('An edit is made from a voice. Go to one first.', 4000); hint('Making an edit of it…', 9000); const r = await fetch('/api/fromhit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: x.v.key, on: { song: x.on.song, land: x.on.land ?? 0 } }) }), d = await r.json(); if (!r.ok) return hint(d.error, 4000); room('/edits?at=' + encodeURIComponent(d.key)) }

  // ---------- what is made ready ----------
  // Sideways: the hits on both sides. Down: as before, and the next hit after everything else.
  ahead = all => { if (S.mode !== 'flow') return; const x = now(), deep = Lane.level === 'lead', line = [lineOf(x), rangeOf(x)[0], all ? 9 : 0], hit = (y, n) => { if (!y || y === x) return []; const l = deep && song(y) ? buildUp(y) : lineOf(y); return [[l, deep || song(y) ? 0 : tight(l)[0], n]] }, a = near(S.i, 1), open = (i, n) => [lineOf(S.feed[i]), rangeOf(S.feed[i])[0], n], quick = Deck.pace() > 0;
    M.prime(Lane.way === 'side' ? [line, ...hit(over(beside(1)), 3), ...(song(x) || deep ? [] : [[lineOf(x), 0, 2]]), ...hit(over(beside(-1)), 2), ...hit(over(beside(2)), 2), open(a, 2)] : [line, open(a, 2), ...(quick ? [open(near(a, 1), 2), open(near(S.i, -1), 2)] : []), open(a, 9), ...(quick ? hit(over(beside(1)), 2) : [])]) };

  // ---------- on screen ----------
  const lane = el('div'); lane.id = 'lane'; lane.innerHTML = '<button class="about" title="Everything in here, G"></button><div><button aria-label="The one before this one">‹</button><button id="graph" aria-label="Everything that is cut from it"></button><button aria-label="The next one">›</button></div><nav aria-label="How much of it"><button data-level="hit">Hit</button><button data-level="lead">Build-up</button><button data-level="whole">Whole talk</button></nav>'; $('#ui').append(lane);
  const [before, graph, after] = lane.querySelectorAll('#lane > div > button'), quiet = f => e => { e.currentTarget.blur(); f(e) }; before.onclick = quiet(() => sideways(-1)); after.onclick = quiet(() => sideways(1)); for (const b of lane.querySelectorAll('nav button')) b.onclick = quiet(() => zoom(b.dataset.level));
  // What each of them is about stands over the graph: the one that plays, or the one you point at.
  const under = e => { const r = Lane.row, t = (e.clientX - graph.getBoundingClientRect().x)/graph.offsetWidth*r.dur; return r.parts.reduce((m, p) => Math.abs(p.a - t) < Math.abs(m.a - t) ? p : m) }, line = lane.querySelector('.about'), about = p => { const x = now(), y = p ?? x?.v; line.textContent = !song(x) && y?.title || ''; line.disabled = !(Lane.row?.parts.length > 1); line.classList.toggle('other', !!p && p.key !== keyOf(x)); for (const r of graph.querySelectorAll('[data-key]')) r.classList.toggle('over', !!p && r.dataset.key === p.key) };
  graph.onpointermove = e => e.pointerType === 'mouse' && Lane.row && about(under(e)); graph.onpointerleave = () => about();
  for (const [b, d] of [[before, -1], [after, 1]]) { b.onpointerenter = e => { const y = e.pointerType === 'mouse' && beside(d); if (y) about({ key: keyOf(y), title: y.v?.title }) }; b.onpointerleave = () => about() }
  const jump = p => { const r = Lane.row; if (p.key !== r.of) sideways(r.parts.indexOf(p) < r.parts.findIndex(q => q.key === r.of) ? -1 : 1, p.key) }; graph.onclick = quiet(e => jump(under(e))); line.onclick = quiet(() => index());
  function draw() {
    const r = Lane.row, x = now(), now_ = level(); marks(); lane.hidden = !r; if (!r) return; for (const b of lane.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.level === now_); lane.querySelector('[data-level=whole]').textContent = song(x) ? 'Whole song' : 'Whole talk';
    const alone = r.parts.length < 2 && !r.next; before.style.visibility = after.style.visibility = alone ? 'hidden' : ''; lane.style.setProperty('--wide', 68 + 3.4*r.parts.length + 'px');
    graph.innerHTML = Row.strip(r, Row.hit(S.hits)); about() }
  // A slow line says so, and the faces of the ones beside this one are fetched as soon as it plays, so that none of them comes in black.
  let waits; const slow = x => { clearInterval(waits); const t = performance.now(); let told = false; waits = setInterval(() => { if (now() !== x || S.mode !== 'flow') return clearInterval(waits); if (body.classList.contains('live')) { clearInterval(waits); if (told) $('#hint').classList.remove('on'); for (const d of [1, -1, 2]) { const y = beside(d); if (y) new Image().src = face(y) } } else if (!told && M.playing && performance.now() - t > 9000) { told = true; hint('The line is slow. It plays as soon as it is here.', 6000) } }, 400) };
  arrive = async x => { Keep.hide(); own.arrive(x); about(); if (S.feed.length - S.i < 15) grow(); written(x); if (x.v?.need) titles(4600 + 60*x.v.need.length); remember(); if (Lane.row && !Lane.row.parts.some(p => p.key === Lane.row.of)) Lane.row = null; slow(x); const r = await row(x); if (now() !== x) return; Lane.row = r; draw(); if (r && (r.parts.length > 1) && S.told.has('scroll') && !S.told.has('side')) setTimeout(() => now() === x && S.mode === 'flow' && !S.told.has('side') && hint(`Hold Shift and scroll for the next hit ${song(x) ? 'of this song' : 'from ' + (r.who || 'here')}.`, 6000), 9000) };
  // In the build-up of a song the cut itself begins later in the line.
  bar = () => { own.bar(); const l = lineOf(now()), b = $('#bar b'); if (Lane.built && l === Lane.built && !b.hidden) { b.style.left = l.land/l.len*100 + '%'; b.style.width = (1 - l.land/l.len)*100 + '%' } if (Lane.row) draw() };

  // ---------- where it belongs, and what should be different ----------
  const button = (id, text, title, does) => { const b = el('button', '', text); b.id = id; b.title = title; b.onclick = () => { b.blur(); does(b) }; return b }, dots = button('dots', '…', 'Where to, T', where), put = button('putin', '', '', () => {}), goes = button('goes', 'Goes on by itself', 'A', () => goOn()), turn = el('div'); dots.setAttribute('aria-label', 'Where to'); turn.id = 'turn'; turn.hidden = true; turn.append(el('span'), goes); $('#feels').after(turn); $('#toss').before(put);
  function putIn(near = put) { const x = now(), of = S.mode !== 'keys' && keyOf(x); if (!of) return hint('Keep it first, then you can put it somewhere.', 3000); Keep.sheet({ of, anchor: near, finger: T.finger, say: t => hint(t, 4000), done: kept, more: [['More like this', alike], ['Ask Claude to change it', wish], ['Share it', out]] }) }
  // In which collections this one is: the mark beside the heart is lit then, and says which.
  const kept = () => { Lane.rows.clear(); row(now()).then(r => { if (r?.of !== keyOf(now())) return; Lane.row = r; draw() }) }, marks = () => { const r = Lane.row; Keep.mark(put, r?.of, r && r.of === keyOf(now()) ? r.kept ?? [] : undefined) };

  // ---------- one press, two, or a long one ----------
  // On the picture and on the heart it is the same: this hits, into the collection used last, or all of them to choose from. On the picture a press only ever
  // lights the heart. What takes it back is the heart itself.
  const played = () => S.mode === 'flow' && $('#door').matches('.gone') && $('#whole').hidden, { spot } = Press, hand = (x, y) => { const it = now(), m = S.mode; if (!keyOf(it)) return void hint('Keep it first, then you can put it somewhere.', 3000); tell('keep'); return { of: keyOf(it), x, y, dim: m === 'flow', pic: face(it), say: t => hint(t, 4000), still: () => now() === it && S.mode === m, done: kept, more: () => putIn(spot(x, y)) } };
  const again = (x, y, from) => { const h = hand(x, y); if (h) Keep.again({ ...h, from }) }, hold = from => (x, y) => { const h = hand(x, y); return h && Keep.reach({ ...h, from }) }, base = { ok: played, soon: () => { const k = keyOf(now()); if (k) Keep.soon(k) }, hold: hold(false), menu: (x, y) => putIn(spot(x, y)) }; let was = null;
  Press.on($('#touch'), { ...base, tap: (x, y, two) => { if (two) return again(x, y); if (!M.playing) return false; if (!S.hits.has(id(now()))) return hit(x, y); Press.love(x, y); Press.beat(HIT, true) } });
  Press.on(HIT, { ...base, hold: hold(true), pull: true, at: () => Press.middle(HIT), tap: (x, y, two) => { const k = id(now()), m = Press.middle(HIT); if (!two) { was = S.hits.get(k); return hit(...m) } if (!S.hits.has(k) && was) { S.hits.set(k, was); M.range(was[1]); post({ do: 'hit', what: k, from: +was[0].toFixed(2), to: +was[1].toFixed(2) }); E.saved = S.hits.size; bar(); nav(); Press.beat(HIT, true) } again(...m, true) } });
  Press.on(put, { ...base, hold: hold(true), pull: true, at: () => Press.middle(put), menu: () => putIn(), tap: () => putIn() });
  // On the wall it is the picture under the hand, and a press goes into it as before.
  const tile = t => [...$('#wall').children].indexOf(t.closest?.('.tile')), at_ = t => { const i = tile(t); clearTimeout(S.hover); if (S.i !== i) point(i) }; Press.on($('#wall'), { ok: t => S.mode === 'wall' && tile(t) >= 0, tap: () => false, soon: t => { const k = keyOf(S.feed[tile(t)]); if (k) Keep.soon(k) }, hold: (x, y, t) => { at_(t); return base.hold(x, y) }, menu: (x, y, t) => { at_(t); base.menu(x, y) } });
  // In Keys the same button keeps what you have played, and says so in words.
  const heart = on => { HIT.classList.toggle('like', on); HIT.title = on ? 'This hits, Enter' : ''; on ? HIT.setAttribute('aria-label', 'This hits') : HIT.removeAttribute('aria-label') }; heart(true); marks();
  // That there is more than one press is said until somebody has done it, three times at most.
  const teach = () => { const it = now(); if (S.told.has('keep') || (S.taught = (S.taught ?? 0) + 1) > 3) return; setTimeout(() => now() === it && S.mode === 'flow' && !over_() && !S.told.has('keep') && hint(T.finger ? 'Tap twice and it goes into a collection. Hold to choose which.' : 'Click twice and it goes into a collection. Hold to choose which.', 6000), 1500) };

  // What goes with this one, from everywhere in the library
  const alike = () => { const of = S.mode !== 'keys' && keyOf(now()); if (of) into({ like: of }) };
  // One small sheet over the row, for two things: everything in the talk you are in, by what it is about, and what Claude should change about this one.
  const sheet = el('dialog'), T = { at: -1, of: null, finger: false }; sheet.id = 'sheet'; sheet.innerHTML = '<input autocomplete="off" spellcheck="false" maxlength="200"><ul></ul>'; body.append(sheet); const field = $('#sheet input'), rows = $('#sheet ul');
  // A finger gets no keyboard over the list until it touches the field. A computer can have both, so what counts is what was used last.
  addEventListener('pointerdown', e => T.finger = e.pointerType === 'touch', true); addEventListener('keydown', () => T.finger = false, true);
  function openSheet(kind, says, near) { T.kind = kind; T.at = -1; sheet.className = kind; field.value = ''; field.placeholder = says; field.setAttribute('aria-label', says); sheet.setAttribute('aria-label', says); list(); const b = near.getBoundingClientRect(); sheet.style.setProperty('--x', clamp(b.x + b.width/2 - 250, 12, innerWidth - 512) + 'px'); sheet.style.setProperty('--b', innerHeight - b.y + 8 + 'px'); field.disabled = !!T.finger; sheet.showModal(); field.disabled = false; rows.querySelector('.on')?.scrollIntoView({ block: 'center' }); if (!T.finger) field.focus() }
  function list() {
    if (T.kind === 'index') { T.found = Row.within(Lane.row, field.value); T.at = Math.min(T.at, T.found.length - 1); return rows.replaceChildren(...Row.lines(Lane.row, field.value, T.at, picked, Row.hit(S.hits))) }
    const own = field.value.trim(); T.found = own ? [own] : WISH[song(now()) ? 'song' : 'talk']; rows.replaceChildren(...T.found.map((t, i) => { const li = el('li', i === T.at ? 'at' : ''), b = el('button', 'to', t); if (own) b.append(el('small', '', 'Ask')); b.onclick = () => ask(t, T.of); li.append(b); return li })) }
  // Everything in the talk you are in. What you choose plays in the level you are in.
  function index() { if (sheet.open) return sheet.close(); if (S.mode === 'flow' && now().v && Lane.row?.parts.length > 1) openSheet('index', 'Find something in here', lane) }
  const picked = p => { sheet.close(); jump(p) }; Keep.holds(rows, { at: t => t.closest?.('[data-key]'), pic: e => Row.face(Lane.row, e.dataset.key), say: t => hint(t, 4000), done: (e, k) => k === keyOf(now()) && kept() });
  // What is said most often, or your own words
  const WISH = { talk: ['It begins too late', 'It ends too soon', 'Make it shorter', 'Find more like this'], song: ['It opens up too early', 'It opens up too late', 'Take another part of it', 'Find more like this'] };
  function wish() { if (sheet.open) return sheet.close(); T.of = S.mode !== 'keys' && keyOf(now()); if (T.of) openSheet('wish', 'What should be different?', put) }
  async function ask(text, key) { if (!text) return; const r = await send('/api/ask', { text, key }).then(r => r.json()).catch(() => null); if (!r?.link) return; sheet.close(); if (SITE) return hint('Kept for Claude. You read in the library what it did.', 6000); location.href = r.link; hint('Claude opens with your words in it. Press Enter there.', 6000) }
  // What goes out is made in the library, over the page of the talk or the song it is from.
  function out() { const x = now(), key = S.mode !== 'keys' && keyOf(x); if (!key) return hint('Keep it first, then you can share it.', 3000); if (sheet.open) sheet.close(); room(`/video/${srcOf(x)}?t=${Math.floor(x.v ? x.v.cuts.find(c => c.hit).a : landOf(x).a)}&share=${encodeURIComponent(key)}`) }
  field.oninput = () => { T.at = field.value.trim() ? 0 : -1; list(); rows.scrollTop = 0 }; sheet.onclick = e => { if (e.target === sheet) sheet.close() }; for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) sheet.addEventListener(w, e => e.stopPropagation(), { passive: true }); sheet.onclose = () => awake();
  function typing(e) { const k = e.key, all = T.found; e.stopImmediatePropagation(); if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); T.at = clamp(T.at + (k === 'ArrowDown' ? 1 : -1), 0, all.length - 1); list(); rows.children[T.at]?.scrollIntoView({ block: 'nearest' }) } else if (k === 'Enter' && e.target === field) { e.preventDefault(); const x = T.kind === 'index' ? all[Math.max(0, T.at)] : field.value.trim() || all[T.at]; if (x) T.kind === 'index' ? picked(x) : ask(x, T.of) } }
  // Something lies over the player, so that keys and swipes are not meant for it.
  const over_ = () => sheet.open || Ways.isOpen() || Keep.isOpen();

  // ---------- the library and the whole thing lie over the player, which waits where you left it ----------
  function room(url) { M.pause(); const w = $('#whole'), f = el('iframe'); f.src = url; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write'; f.onload = () => f.contentWindow.focus(); w.replaceChildren(f); w.classList.add('room'); w.hidden = false; Lane.room = true; history.pushState({ room: true }, '', url) }
  whole = (src, t) => room(`/video/${src}?t=${Math.max(0, Math.floor(t))}`);
  close = () => { if (!own.close()) return false; $('#whole').classList.remove('room'); if (Lane.room) { Lane.room = false; history.back() } window.focus(); given('/api/bar').then(b => { E.bar = Ways.steady(E.bar, b); nav() }); Lane.rows.clear(); row(now()).then(r => { Lane.row = r; draw() }); return true };
  addEventListener('resize', () => { clearTimeout(Here.wide); Here.wide = setTimeout(nav, 200) });
  addEventListener('popstate', () => { if (Lane.room) { Lane.room = false; close() } });
  // The library says what to play, and the player goes over into it. The page stays, and with it everything that is loaded.
  addEventListener('message', e => { if (e.origin !== location.origin) return; if (e.data === 'back') return close(); if (!e.data?.play) return; const { at: key, ...q } = e.data.play, go = () => into(Ways.read(new URLSearchParams(q).toString()), key); $('#door').classList.add('gone'); close(); go() });
  mode = (m, silent) => { if (m === 'library') return library(); const was = S.mode; if (m !== was) { Lane.slot = null; Keep.hide() } Lane.level = null; heart(m !== 'keys'); own.mode(m, silent); if (m !== was) { nav(); if (m !== 'keys') credit(now()); else K.draw() } };
  // It opens on the place that plays.
  const library = () => room('/library' + (at() ? '?' + at() : ''));
  $('#wall').addEventListener('scroll', () => { const w = $('#wall'); if (S.mode === 'wall' && w.scrollTop + w.clientHeight > w.scrollHeight - 900) grow() }, { passive: true });

  // ---------- keys ----------
  const KEYS = [['Next, back', 'Scroll, ↓ ↑'], ['Next one in here', 'Shift and scroll, Shift → ←'], ['Everything in here', 'G'], ['Hit, build-up, whole', '1 2 3'], ['This hits', 'Click, Enter'], ['Into the collection used last', 'Click twice, Shift P'], ['Choose a collection', 'Hold, P'], ['Another song under it', '→ ←'], ['Back or on 5 seconds', 'J L'], ['Pause', 'Space'], ['Land earlier, later', ', .'], ['Words, music', '[ ]'], ['Where to', 'T'], ['More like this', 'M'], ['Goes on by itself', 'A'], ['Wall', 'W'], ['Ask Claude to change it', 'C'], ['Share this one', 'S'], ['Make an edit of it', 'E'], ['Library, search', '/'], ['Full screen', 'F'], ['One step out', 'Esc']];
  const help = el('div'); help.id = 'help'; help.hidden = true; help.append(...KEYS.map(([what, key]) => { const p = el('p', '', what); p.append(el('kbd', '', key)); return p })); help.onclick = () => help.hidden = true; body.append(help);
  addEventListener('keydown', e => {
    if (sheet.open) return typing(e); if (over_()) return; if (e.ctrlKey || e.metaKey || e.altKey || !$('#door').matches('.gone') || !$('#whole').hidden) return; const k = e.key, take = f => { e.preventDefault(); e.stopImmediatePropagation(); f() };
    if (!help.hidden) return take(() => help.hidden = true); if (k === '?') return take(() => help.hidden = false); if (k === '/') return take(library); if (k === 't' || k === 'T' || k === '#') return take(() => where()); if (S.mode !== 'flow') return; if (k === 'p' || k === 'P') return take(() => e.shiftKey ? again(innerWidth/2, innerHeight/2) : putIn()); if (k === 'm' || k === 'M') return take(alike); if (k === 'a' || k === 'A') return take(goOn); if (k === 'g' || k === 'G') return take(index); if (k === 's' || k === 'S') return take(out); if (k === 'c' || k === 'C') return take(wish); if (k === 'e' || k === 'E') return take(edit);
    if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) take(() => sideways(k === 'ArrowRight' ? 1 : -1)); else if (k === '1' || k === '2' || k === '3') take(() => zoom(['hit', 'lead', 'whole'][k - 1])); else if (k === 'j' || k === 'J') take(() => skip(-5)); else if (k === 'l' || k === 'L') take(() => skip(5)); else if (k === ',' || k === '.') take(() => nudge(k === ',' ? -.1 : .1)) }, true);
  let far = 0, rest, x0, y0; const inFlow = () => S.mode === 'flow' && $('#door').matches('.gone') && $('#whole').hidden;
  addEventListener('wheel', e => { if (over_() || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !inFlow()) return; e.stopImmediatePropagation(); clearTimeout(rest); rest = setTimeout(() => far = 0, 160); far += e.deltaX; if (Math.abs(far) > 50 && Math.abs(far) < 1e5) { sideways(Math.sign(far)); far = 1e6*Math.sign(far) } }, { capture: true, passive: true });
  addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { capture: true, passive: true }); addEventListener('touchend', e => { const dx = x0 - e.changedTouches[0].clientX, dy = y0 - e.changedTouches[0].clientY; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && inFlow() && !over_()) { e.stopImmediatePropagation(); sideways(Math.sign(dx)) } }, { capture: true, passive: true });

  // A video YouTube will not play here: the song itself under the words, or on to the next one, and it says so.
  fail = (src, code) => {
    console.warn('YouTube refused', src, code); const l = M.line; for (const s of Object.values(E.songs)) if (s.bed === src) { delete s.bed; for (const x of S.feed) delete x.line }
    if (!l || !l.spans.some(s => s.src === src && s.kind !== 'see') || S.mode === 'keys') return; if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything right now.', 1e6); if (l.spans.some(s => s.src === src && s.kind === 'bed')) return show(S.i); S.busy = false; show(near(S.i, 1), 1); hint('YouTube will not play this one here.', 3000) };

  const ready = setInterval(() => { if (!window.M) return; clearInterval(ready); for (const [name, does] of [['Edits', () => room('/edits')], ['Library', library]]) { const b = el('button', '', name); b.onclick = () => { b.blur(); does() }; $('#modes').append(b) } row(now()).then(r => { Lane.row = r; draw() });
    const plainFeels = ['alive', 'love', 'loss', 'fight', 'beyond', 'joy', 'yours', 'kept'], more = S.feels.filter(f => !plainFeels.includes(f) && /^[a-z]+$/.test(f)); if (more.length) { const st = el('style'); st.textContent = more.map(f => `[data-look=${f}] #wall .tile[data-feel=${f}]`).join(', ') + ' { filter: none }'; document.head.append(st) } }, 60);
  window.flowReady();
}
