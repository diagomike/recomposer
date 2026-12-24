/* What is new around the player. The player's own files stay exactly as they were.
   Down is a different talk or song. Sideways is the next thing in the same one, then in others that feel the same: hit after hit, or each with what
   builds up to it, whichever you are in. Every hit can be opened: the hit, its build-up, and the whole thing with its words. */
const Lane = { rows: new Map(), items: new Map(), row: null, level: null, way: 'down', slot: null };
{
  const keyOf = x => x.take ? null : x.v?.key ?? x.on.song, srcOf = x => x.take ? x.take.id : x.v ? x.v.cuts.find(c => c.hit).src : songOf(x).src, song = x => !x.v && !x.take;
  const own = { feed, near, arrive, ahead, show, next, mode, close, bar, go, credit, hit, build, name }, HOME = location.pathname, SITE = !!document.documentElement.dataset.site;      // on the website this page has an address of its own
  // The category you are in, what was open before it, and the feelings that lead back there.
  const asked = new URLSearchParams(location.search), lone = asked.get('feel') && [...asked].every(([k, v]) => k === 'feel' || k === 'at' || (k === 'kind' && v === 'all')), Cat = { on: lone ? asked.get('feel') : null, home: lone ? '?' : location.search || '?', feels: null };

  // What hits you in a song is the cut, from its first second to its last. In a talk it is the line, and the song it lands in.
  const cutOf = x => { const l = songOf(x).only[0]; return [0, l.b - l.a] };
  hit = (x, y) => { const it = now(), k = id(it); own.hit(x, y); if (!song(it) || !S.hits.has(k)) return; const [from, to] = cutOf(it); S.hits.set(k, [from, to]); M.range(lineOf(it).len); post({ do: 'hit', what: k, from, to: +to.toFixed(2) }); bar() };

  // ---------- which one ----------
  feed = () => { own.feed(); if (Cat.on) S.feed = S.feed.filter(x => !x.take); if (E.lanes) for (const x of S.feed) if (song(x)) x.feel = songOf(x).feels?.[0] ?? 'joy'; for (const x of S.feed) if (song(x) && S.hits.has(id(x))) S.hits.set(id(x), cutOf(x)); S.feels = [...new Set(S.feed.map(x => x.feel))]; if (!Cat.on) Cat.feels = S.feels; nav();
    if (E.at) { const i = S.feed.findIndex(x => keyOf(x) === E.at); if (i >= 0) S.i = i; delete E.at } };
  function nav() {
    const kept = $('#kept'), feels = (Cat.feels ?? []).map(f => { const b = el('button', '', f[0].toUpperCase() + f.slice(1)); if (!Cat.on) b.dataset.feel = f; b.onclick = () => go(f, false); b.onpointerenter = () => body.dataset.look = f; b.onpointerleave = () => delete body.dataset.look; return b });
    const here = el('button', 'on', '#' + Cat.on); here.id = 'here'; here.onclick = () => { here.blur(); sort() }; $('#feels').replaceChildren(...feels, kept, ...(Cat.on ? [here] : []), dots); $('#feels').scrollLeft = Cat.on ? 1e4 : 0 }      // a narrow screen shows its end, where you are
  go = async (f, k) => { if (Cat.on && !await enter(null)) return; own.go(f, k) };
  // What you have to know to feel it stands under the name, where a cut has that, and stays as long as it takes to read. Free music says whom to thank.
  const know = el('p'), tip = $('#song').title; know.id = 'know'; $('#who').after(know);
  credit = x => { own.credit(x); know.textContent = x.v?.need ?? ''; const owed = songOf(x).credit; $('#song').title = owed ? owed.replaceAll(' | ', '\n') : tip; $('#here')?.classList.add('on') };
  // Another part of the library takes the place of this one. The music goes over into it as from one hit to the next.
  async function enter(name) {
    const d = await fetch('/api/edits' + (name ? '?feel=' + encodeURIComponent(name) : Cat.home)).then(r => r.json()).catch(() => null); if (!d?.voices.length && !Object.values(d?.songs ?? {}).some(s => s.only?.length)) return hint('Nothing is in there yet.', 3000), false;
    leave(); Lane.slot = Lane.last = Lane.row = null; Lane.rows.clear(); Lane.items.clear(); variants.clear(); Object.assign(E, { songs: d.songs, voices: d.voices, lanes: d.lanes }); Object.assign(E.media, d.media); Cat.on = name; S.kept = false; S.i = 0; feed(); history.replaceState(null, '', HOME + (name ? '?feel=' + encodeURIComponent(name) : Cat.home === '?' ? '' : Cat.home)); return true }
  const into = async name => { if (!await enter(name)) return; if (S.mode !== 'flow') mode('flow', true); show(0) };
  // Down goes to the next talk or song. With a part of the library open that is where you last were in it, or where people go back to most.
  near = (i, d) => { if (S.kept) return own.near(i, d); const n = S.feed.length, here = srcOf(S.feed[i]); let j = i; for (let k = 0; k < n; k++) { j = (j + d + n) % n; if (srcOf(S.feed[j]) !== here) break } const there = srcOf(S.feed[j]); if (there === here) return own.near(i, d); if (!E.lanes) return j; const last = Lane.last?.get(there), top = S.feed.findIndex(x => x.v?.top && srcOf(x) === there); return last !== undefined && srcOf(S.feed[last]) === there ? last : top >= 0 ? top : S.feed.findIndex(x => srcOf(x) === there) };
  const remember = () => (Lane.last ??= new Map()).set(srcOf(now()), S.i);

  // One row: every hit of the talk or song you are in, with its replay graph.
  async function row(x) {
    const key = keyOf(x); if (!key) return null;
    if (!Lane.rows.has(key)) Lane.rows.set(key, fetch('/api/row?of=' + encodeURIComponent(key) + (Cat.on ? '&feel=' + encodeURIComponent(Cat.on) : '')).then(r => r.json()).then(r => { if (!r.of) return null;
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
    const j = S.feed.indexOf(found); if (E.lanes && j >= 0) { S.i = j; S.feed[j] = to } else { const i = S.i; Lane.slot ??= { i, was: x }; S.feed[i] = to }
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
  next = last => S.mode === 'flow' && !S.kept && Lane.level && last.line.item === now() ? [last.line, ...span(last.line)] : own.next(last);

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
    const r = Lane.row, x = now(), now_ = level(); lane.hidden = !r; if (!r) return; for (const b of lane.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.level === now_); lane.querySelector('[data-level=whole]').textContent = song(x) ? 'Whole song' : 'Whole talk';
    const alone = r.parts.length < 2 && !r.next; before.style.visibility = after.style.visibility = alone ? 'hidden' : ''; lane.style.setProperty('--wide', 68 + 3.4*r.parts.length + 'px');
    graph.innerHTML = Row.strip(r, p => [...S.hits.keys()].some(k => k.startsWith(p.key + ' > ') || k.startsWith(` > ${p.key} `))); about() }
  // A slow line says so, and the faces of the ones beside this one are fetched as soon as it plays, so that none of them comes in black.
  let waits; const slow = x => { clearInterval(waits); const t = performance.now(); let told = false; waits = setInterval(() => { if (now() !== x || S.mode !== 'flow') return clearInterval(waits); if (body.classList.contains('live')) { clearInterval(waits); if (told) $('#hint').classList.remove('on'); for (const d of [1, -1, 2]) { const y = beside(d); if (y) new Image().src = face(y) } } else if (!told && M.playing && performance.now() - t > 9000) { told = true; hint('The line is slow. It plays as soon as it is here.', 6000) } }, 400) };
  arrive = async x => { own.arrive(x); about(); if (x.v?.need) titles(4600 + 60*x.v.need.length); remember(); if (Lane.row && !Lane.row.parts.some(p => p.key === Lane.row.of)) Lane.row = null; slow(x); const r = await row(x); if (now() !== x) return; Lane.row = r; draw(); if (r && (r.parts.length > 1) && S.told.has('scroll') && !S.told.has('side')) setTimeout(() => now() === x && S.mode === 'flow' && !S.told.has('side') && hint(`Hold Shift and scroll for the next hit ${song(x) ? 'of this song' : 'from ' + (r.who || 'here')}.`, 6000), 9000) };
  // In the build-up of a song the cut itself begins later in the line.
  bar = () => { own.bar(); const l = lineOf(now()), b = $('#bar b'); if (Lane.built && l === Lane.built && !b.hidden) { b.style.left = l.land/l.len*100 + '%'; b.style.width = (1 - l.land/l.len)*100 + '%' } if (Lane.row) draw() };

  // ---------- categories ----------
  // Beside the feelings: every category there is. Its name plays it, the mark at its end puts the cut you are in into it. Type a new one and it is there.
  const dots = el('button', '', '…'), sheet = el('dialog'), T = { all: [], in: [], feel: null, at: -1, of: null, top: [] }; dots.id = 'dots'; dots.title = 'Categories, T'; dots.setAttribute('aria-label', 'Categories'); dots.onclick = () => { dots.blur(); sort() };
  sheet.id = 'sheet'; sheet.setAttribute('aria-label', 'Categories'); sheet.innerHTML = '<input placeholder="Find or make a category" aria-label="Find or make a category" autocomplete="off" spellcheck="false" maxlength="40"><ul></ul><button class="ask" hidden></button><button class="change">Ask Claude to change it</button><button class="send">Share this one</button>'; body.append(sheet);
  const field = $('#sheet input'), rows = $('#sheet ul'), more = $('#sheet .ask'), change = $('#sheet .change'), send = $('#sheet .send'), typed = () => field.value.replace(/[#|,\s]+/g, ' ').trim().toLowerCase(), takeIn = d => { Object.assign(T, { all: d.all, in: d.in, feel: d.feel, of: d.of }) };
  const tagsOf = of => fetch('/api/tags?of=' + encodeURIComponent(of ?? '')).then(r => r.json()).catch(() => null), place = x => songOf(x).lands.length;
  // A finger gets no keyboard over the list until it touches the field. A computer can have both, so what counts is what was used last.
  addEventListener('pointerdown', e => T.finger = e.pointerType === 'touch', true); addEventListener('keydown', () => T.finger = false, true);
  // It opens at once with what is known here, and the counts follow.
  function sort() { if (sheet.open) return sheet.close(); const x = now(), of = S.mode !== 'keys' ? keyOf(x) : null; takeIn({ all: T.all, of, feel: of && x.feel, in: !of ? [] : x.v ? [x.feel, ...x.v.tags ?? []] : songOf(x).groups?.[place(x)] ?? [x.feel] }); T.top = T.in; T.at = -1; field.value = ''; list(); tagsOf(of).then(r => { if (r && sheet.open && now() === x) { takeIn(r); if (!T.ticked) T.top = T.in; if (!T.wish) list() } }); T.ticked = false; const b = dots.getBoundingClientRect(); sheet.style.setProperty('--x', clamp(b.x - 20, 12, innerWidth - 372) + 'px'); sheet.style.setProperty('--y', b.bottom + 6 + 'px'); field.disabled = !!T.finger; sheet.showModal(); field.disabled = false; rows.scrollTop = 0; if (!T.finger) field.focus() }
  // What it is in stands on top. That order holds while you tick, so that nothing moves away under the mouse.
  const seen = () => { const q = typed(), all = T.of ? [...T.all].sort((a, b) => T.top.includes(b.name) - T.top.includes(a.name)) : T.all, is = f => all.filter(g => f(g.name)); if (!q) return all;
    // What you have and starts like that comes first, then a new one with exactly this name.
    return [...is(n => n === q), ...is(n => n !== q && n.startsWith(q)), ...(T.of && !is(n => n === q).length ? [{ name: q, n: 0, fresh: true }] : []), ...is(n => !n.startsWith(q) && n.includes(q))] };
  function list() {
    if (T.index) { T.found = Row.within(Lane.row, field.value); T.at = Math.min(T.at, T.found.length - 1); return rows.replaceChildren(...Row.lines(Lane.row, field.value, T.at, picked)) }
    if (T.wish) { const own = field.value.trim(); T.ways = own ? [own] : WISH[song(now()) ? 'song' : 'talk']; return rows.replaceChildren(...T.ways.map((t, i) => { const li = el('li', i === T.at ? 'at' : ''), b = el('button', 'to', t); if (own) b.append(el('small', '', 'Ask')); b.onclick = () => ask(t, T.of); li.append(b); return li })) }
    const q = typed(), all = seen(); T.at = Math.min(T.at, all.length - 1); rows.replaceChildren(...all.map((g, i) => { const li = el('li', i === T.at ? 'at' : ''), play = el('button', 'to', '#' + g.name), put = el('button', 'put'), on = T.in.includes(g.name); play.append(el('small', '', g.fresh ? 'new' : g.n)); if (g.name === Cat.on) play.classList.add('on'); play.onclick = () => g.fresh ? toggle(g, true) : (sheet.close(), into(g.name));
      put.hidden = !T.of; put.setAttribute('aria-pressed', on); put.setAttribute('aria-label', on ? `Take this one out of #${g.name}` : `Put this one into #${g.name}`); put.disabled = g.name === T.feel; put.title = put.disabled ? 'This is how it feels' : on ? 'Take this one out' : 'Put this one in'; put.onclick = () => toggle(g, true); li.append(play, put); return li }));
    send.hidden = change.hidden = !T.of || !!q; const name = q || Cat.on; more.hidden = !name; more.textContent = !name ? '' : T.all.some(g => g.name === name) ? `Ask Claude for more #${name}` : `Let Claude fill #${name}`; more.onclick = () => ask(T.all.some(g => g.name === name) ? `Find more for my category #${name}. Look at what is in it first.` : `Make a category #${name} and fill it, from what I have and with what is missing.`) }
  async function toggle(g, stay) { if (!T.of || g.name === T.feel) return; const on = !T.in.includes(g.name), r = await fetch('/api/tag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ of: T.of, tag: g.name, on }) }), d = await r.json(), was = T.all; if (!r.ok) return hint(d.error, 4000); takeIn(d); if (stay) T.all = [...was.map(g => ({ ...g, n: d.all.find(y => y.name === g.name)?.n ?? 0 })), ...d.all.filter(y => !was.some(g => g.name === y.name))]; const x = now(); if (x.v) x.v.tags = d.in.filter(t => t !== d.feel); else if (songOf(x).groups) songOf(x).groups[place(x)] = d.in; T.ticked = true; const at = rows.scrollTop; if (!stay) { field.value = ''; T.top = T.in } T.at = -1; list(); rows.scrollTop = stay ? at : 0; if (!T.finger) field.focus(); Lane.rows.clear() }
  // Everything in the talk you are in, by what it is about. What you choose plays in the level you are in.
  function index() {
    if (sheet.open) return sheet.close(); if (S.mode !== 'flow' || !now().v || !(Lane.row?.parts.length > 1)) return; T.index = true; T.at = -1; sheet.classList.add('index'); field.value = ''; called('Find something in here'); list();
    const b = lane.getBoundingClientRect(); sheet.style.setProperty('--x', clamp(b.x + b.width/2 - 250, 12, innerWidth - 512) + 'px'); sheet.style.setProperty('--b', innerHeight - b.y + 8 + 'px'); field.disabled = !!T.finger; sheet.showModal(); field.disabled = false; rows.querySelector('.on')?.scrollIntoView({ block: 'center' }); if (!T.finger) field.focus() }
  const picked = p => { sheet.close(); jump(p) };
  // What Claude should change about the cut you are in: what is said most often, or your own words.
  const WISH = { talk: ['It begins too late', 'It ends too soon', 'Make it shorter', 'Find more like this'], song: ['It opens up too early', 'It opens up too late', 'Take another part of it', 'Find more like this'] }, called = t => { field.placeholder = t; field.setAttribute('aria-label', t) };
  function wish() { if (!sheet.open) sort(); if (!T.of) return sheet.close(); T.wish = true; T.at = -1; sheet.classList.add('wish'); field.value = ''; called('What should be different?'); list(); if (!T.finger) field.focus() }
  change.onclick = wish;
  async function ask(text, key) { if (!text) return; const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, key }) }).then(r => r.json()).catch(() => null); if (!r?.link) return; sheet.close(); if (SITE) return hint('Kept for Claude. You read in the library what it did.', 6000); location.href = r.link; hint('Claude opens with your words in it. Press Enter there.', 6000) }
  // What goes out is made in the library, over the page of the talk or the song it is from.
  function out() { const x = now(), key = S.mode !== 'keys' && keyOf(x); if (!key) return hint('Keep it first, then you can share it.', 3000); if (sheet.open) sheet.close(); room(`/video/${srcOf(x)}?t=${Math.floor(x.v ? x.v.cuts.find(c => c.hit).a : landOf(x).a)}&share=${encodeURIComponent(key)}`) }
  send.onclick = out;
  field.oninput = () => { T.at = typed() ? 0 : -1; list(); rows.scrollTop = 0 }; sheet.onclick = e => { if (e.target === sheet) sheet.close() }; for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) sheet.addEventListener(w, e => e.stopPropagation(), { passive: true }); sheet.onclose = () => { T.wish = T.index = false; sheet.classList.remove('wish', 'index'); called('Find or make a category'); awake() };
  function typing(e) { const k = e.key, all = T.index ? T.found : T.wish ? T.ways : seen(); e.stopImmediatePropagation(); if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); T.at = clamp(T.at + (k === 'ArrowDown' ? 1 : -1), 0, all.length - 1); list(); rows.children[T.at]?.scrollIntoView({ block: 'nearest' }) } else if (T.index) { if (k === 'Enter' && e.target === field && all[Math.max(0, T.at)]) { e.preventDefault(); picked(all[Math.max(0, T.at)]) } } else if (T.wish) { if (k === 'Enter' && e.target === field) { e.preventDefault(); ask(field.value.trim() || all[T.at], T.of) } } else if (k === 'Enter' && e.target === field && all[T.at]) { e.preventDefault(); e.shiftKey && !all[T.at].fresh ? (sheet.close(), into(all[T.at].name)) : toggle(all[T.at]) } }
  setTimeout(() => tagsOf().then(r => { if (r && !T.all.length) T.all = r.all }), 1500);
  // Opened on a category, the feelings that lead away from it come from what you have besides it.
  if (Cat.on) fetch('/api/edits?').then(r => r.json()).then(d => { Cat.feels = [...new Set([...d.voices.map(v => v.feel), ...Object.values(d.songs).filter(s => s.only.length).map(s => s.feels?.[0] ?? 'joy')])]; if (Cat.on && S.feed.length) { nav(); credit(now()) } }).catch(() => {});

  // ---------- the library and the whole thing lie over the player, which waits where you left it ----------
  function room(url) { M.pause(); const w = $('#whole'), f = el('iframe'); f.src = url; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write'; f.onload = () => f.contentWindow.focus(); w.replaceChildren(f); w.classList.add('room'); w.hidden = false; Lane.room = true; history.pushState({ room: true }, '', url) }
  whole = (src, t) => room(`/video/${src}?t=${Math.max(0, Math.floor(t))}`);
  close = () => { if (!own.close()) return false; $('#whole').classList.remove('room'); if (Lane.room) { Lane.room = false; history.back() } window.focus(); Lane.rows.clear(); row(now()).then(r => { Lane.row = r; draw() }); return true };
  addEventListener('popstate', () => { if (Lane.room) { Lane.room = false; close() } });
  addEventListener('message', e => { if (e.origin === location.origin && e.data === 'back') close() });
  mode = (m, silent) => { if (m === 'library') return room('/library'); if (m !== S.mode) Lane.slot = null; Lane.level = null; own.mode(m, silent) };

  // ---------- keys ----------
  const KEYS = [['Next, back', 'Scroll, ↓ ↑'], ['Next one in here', 'Shift and scroll, Shift → ←'], ['Everything in here', 'G'], ['Hit, build-up, whole', '1 2 3'], ['This hits', 'Click, Enter'], ['Another song under it', '→ ←'], ['Back or on 5 seconds', 'J L'], ['Pause', 'Space'], ['Land earlier, later', ', .'], ['Words, music', '[ ]'], ['Wall', 'W'], ['Categories', 'T'], ['Ask Claude to change it', 'C'], ['Share this one', 'S'], ['Make an edit of it', 'E'], ['Library, search', '/'], ['Full screen', 'F'], ['One step out', 'Esc']];
  const help = el('div'); help.id = 'help'; help.hidden = true; help.append(...KEYS.map(([what, key]) => { const p = el('p', '', what); p.append(el('kbd', '', key)); return p })); help.onclick = () => help.hidden = true; body.append(help);
  addEventListener('keydown', e => {
    if (sheet.open) return typing(e); if (e.ctrlKey || e.metaKey || e.altKey || !$('#door').matches('.gone') || !$('#whole').hidden) return; const k = e.key, take = f => { e.preventDefault(); e.stopImmediatePropagation(); f() };
    if (!help.hidden) return take(() => help.hidden = true); if (k === '?') return take(() => help.hidden = false); if (k === '/') return take(() => room('/library')); if (k === 't' || k === 'T' || k === '#') return take(sort); if (S.mode !== 'flow') return; if (k === 'g' || k === 'G') return take(index); if (k === 's' || k === 'S') return take(out); if (k === 'c' || k === 'C') return take(wish); if (k === 'e' || k === 'E') return take(edit);
    if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) take(() => sideways(k === 'ArrowRight' ? 1 : -1)); else if (k === '1' || k === '2' || k === '3') take(() => zoom(['hit', 'lead', 'whole'][k - 1])); else if (k === 'j' || k === 'J') take(() => skip(-5)); else if (k === 'l' || k === 'L') take(() => skip(5)); else if (k === ',' || k === '.') take(() => nudge(k === ',' ? -.1 : .1)) }, true);
  let far = 0, rest, x0, y0; const inFlow = () => S.mode === 'flow' && $('#door').matches('.gone') && $('#whole').hidden;
  addEventListener('wheel', e => { if (sheet.open || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !inFlow()) return; e.stopImmediatePropagation(); clearTimeout(rest); rest = setTimeout(() => far = 0, 160); far += e.deltaX; if (Math.abs(far) > 50 && Math.abs(far) < 1e5) { sideways(Math.sign(far)); far = 1e6*Math.sign(far) } }, { capture: true, passive: true });
  addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { capture: true, passive: true }); addEventListener('touchend', e => { const dx = x0 - e.changedTouches[0].clientX, dy = y0 - e.changedTouches[0].clientY; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && inFlow() && !sheet.open) { e.stopImmediatePropagation(); sideways(Math.sign(dx)) } }, { capture: true, passive: true });

  // A video YouTube will not play here: the song itself under the words, or on to the next one, and it says so.
  fail = (src, code) => {
    console.warn('YouTube refused', src, code); const l = M.line; for (const s of Object.values(E.songs)) if (s.bed === src) { delete s.bed; for (const x of S.feed) delete x.line }
    if (!l || !l.spans.some(s => s.src === src && s.kind !== 'see') || S.mode === 'keys') return; if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything right now.', 1e6); if (l.spans.some(s => s.src === src && s.kind === 'bed')) return show(S.i); S.busy = false; show(near(S.i, 1), 1); hint('YouTube will not play this one here.', 3000) };

  const ready = setInterval(() => { if (!window.M) return; clearInterval(ready); for (const [name, url] of [['Edits', '/edits'], ['Library', '/library']]) { const b = el('button', '', name); b.onclick = () => { b.blur(); room(url) }; $('#modes').append(b) } row(now()).then(r => { Lane.row = r; draw() });
    const plainFeels = ['alive', 'love', 'loss', 'fight', 'beyond', 'joy', 'yours', 'kept'], more = S.feels.filter(f => !plainFeels.includes(f) && /^[a-z]+$/.test(f)); if (more.length) { const st = el('style'); st.textContent = more.map(f => `[data-look=${f}] #wall .tile[data-feel=${f}]`).join(', ') + ' { filter: none }'; document.head.append(st) } }, 60);
  window.flowReady();
}
