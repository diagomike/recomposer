/* Keys: you play it.
   Your song runs without its singer, six voices wait on 1 to 6, and Space lets the song go. Every voice waits in a player of its own, on its first
   word, so it speaks the moment you touch it. What you play can be kept, and is then an edit like the others, under Yours. */
const BEFORE = 30, WAIT = 3.5;                 // how much music there is before the place where it would land, and the longest silence in what you keep
const said = v => v.cuts.find(c => c.hit), voiceOf = key => E.voices.find(v => v.key === key);

const K = { s: null, n: 0, feel: null, pads: [], go: null, now: null, last: null, mine: null, seen: 0,
  songs: () => Object.values(E.songs).filter(s => s.lands.length && s.key[0] !== '+'), land: () => K.s.lands[K.n],

  in() {
    const x = now(), s = songOf(x); if (s.lands.length) { K.s = s; K.n = x.on.land ?? 0 } K.s ??= K.songs()[0]; K.first = x.v?.key; K.feel = S.kept ? 'kept' : x.v ? x.feel : K.feel ?? S.feels[0];
    for (const d of M.decks) d.primed = 0; M.spare = 0; K.cast(); K.start(); if (!S.told.has('keys')) hint('1 to 6 bring in a voice. Space lets the song go.', 9000) },
  out() { K.hush(); M.spare = 1; for (const d of M.decks) d.primed = d.order = 0; for (const p of K.pads) p.d = null; K.go = K.now = K.last = K.mine = null; body.classList.remove('keepable') },

  // ---- who is on the keys, and over what ----
  cast() {
    const has = v => K.feel === 'kept' ? [...S.hits.keys()].some(k => k.startsWith(v.key + ' >')) : v.feel === K.feel, rank = v => (v.key === K.first ? 0 : 1000) + (has(v) ? 0 : 100) + (v.on.some(o => o.song === K.s.key) ? 0 : 10), old = K.pads;
    K.pads = [...E.voices].sort((a, b) => rank(a) - rank(b)).slice(0, 6).map(v => { const c = said(v); return old.find(p => p.v === v) ?? { v, kind: 'pad', src: c.src, a: c.a, len: c.b - c.a } });
    for (const p of old) if (!K.pads.includes(p) && p.d) { p.d.primed = p.d.order = 0; p.d = null } },
  voices(feel) { K.first = null; K.feel = feel; K.stop(); K.cast(); K.draw() },
  start() {
    if (K.go?.d) K.go.d.primed = K.go.d.order = 0; K.go = { kind: 'song', src: K.s.src, a: K.land().a, len: K.land().b - K.land().a }; K.hush(); K.now = K.last = K.mine = null; body.classList.remove('keepable');
    body.dataset.phase = 'before'; still(pic(`${K.s.key}-${K.n + 1}`)); K.draw(); M.play(K.line()) },
  song(d) { const all = K.songs(); K.s = all[(all.indexOf(K.s) + d + all.length) % all.length]; K.n = 0; K.start() },
  draw() {
    const tile = (p, key, image, who, act) => { const b = p.el = el('button', 'tile pad wait'), f = el('i'); f.style.backgroundImage = `url("${pic(image)}")`; b.append(f, el('b', '', key), el('span', '', who)); b.onpointerdown = act; b.onclick = e => { b.blur(); if (!e.detail) act() }; return b };
    $('#keys').replaceChildren(...K.pads.map((p, i) => tile(p, String(i + 1), 'v-' + p.v.key, p.v.who, () => K.say(p))), tile(K.go, 'Space', `${K.s.key}-${K.n + 1}`, K.s.title, () => K.drop())); K.go.el.classList.add('go');
    $('#who').textContent = K.s.title; $('#song').textContent = K.s.by; $('#hit').textContent = 'Keep it'; $('#hit').setAttribute('aria-pressed', false); for (const b of ['#prev-song', '#next-song']) $(b).hidden = false; $('#toss').hidden = true;
    for (const b of $('#feels').children) b.classList.toggle('on', K.feel === 'kept' ? b.id === 'kept' : b.dataset.feel === K.feel) },

  // ---- one round: the song without its singer and its film, for as long as you like, until you let it go ----
  line() {
    const s = K.s, land = K.land(), own = !s.bed, room = roomOf(s, land), a = Math.max(0, room - (own ? 45 : BEFORE)), pic = s.film ? { src: E.songs[s.film.song].src, a: s.film.a } : { src: s.src, a: Math.max(0, land.a - room + a) };
    const l = { keys: true, song: s, mix: S.mix, own, words: [], go: null, at: 1e9, len: own ? room - a : 240, bed: { kind: 'bed', src: s.bed ?? s.src, a, at: 0, to: 1e4 }, film: { kind: 'see', ...pic, at: 0, to: 1e4 } };
    l.spans = [l.bed, l.film]; l.shot = () => l.go?.state === 'on' ? l.go.s : l.film; l.gain = (i, t) => K.gain(l, i, t); return l },
  next() { const l = K.line(); return [l, 0, l.len] },
  gain(l, i, t) {
    const s = i.s, mix = l.mix, m = mix < 0 ? (1 + mix)**2 : 1; if (s.kind === 'see') return 0; if (s.kind === 'voice') return set(s.src, -20)*(mix > 0 ? (1 - mix)**2 : 1);
    const v = K.last?.line === l ? K.last : null, talking = v ? smooth(t, v.at - .04, v.at + .12)*(1 - smooth(t, v.to - .05, v.to + .9))*(mix > 0 ? 1 - mix : 1) : 0;
    if (s.kind === 'song') return m*set(s.src, -15 - 9*talking); const low = (v ? level(v.src) : -20) - (l.own ? 12 : 10.5);
    return m*set(s.src, -23 + (low + 23)*talking)*(i.r.n ? smooth(t, 0, 1.6) : 1)*(1 - smooth(t, l.at - .02, l.at + .13)) },

  // ---- what you play ----
  ready: p => !!p?.d && !p.d.for && p.d.holds(p.src, p.a) && p.d.set(),
  say(p) {
    const r = M.now(); if (!p || !M.playing || !r?.line.keys) return; if (!K.ready(p) && p !== K.pad) { if (p.d) p.d.order = 0; return }
    tell('keys'); K.stop(); const t = M.place() + .04; if (t + p.len + .4 > r.to) M.range(t + p.len + .4);
    const s = { kind: 'voice', now: true, line: r.line, src: p.src, a: p.a, at: t, to: t + p.len, crop: p.v.crop }, i = M.add(s, r); if (!i) return; K.now = i; K.last = s; K.pad = p; if (!r.line.go) r.line.words.push({ v: p.v.key, at: t });
    const g = $('#ghost'); g.style.backgroundImage = `url("${pic('v-' + p.v.key)}")`; for (const e of [g, p.el, $('#decks')]) e.style.setProperty('--line', p.len.toFixed(2) + 's'); g.classList.remove('on'); g.offsetWidth; g.classList.add('on'); p.el.classList.add('on') },
  stop() { const i = K.now; if (i && M.live.includes(i)) { i.s.to = Math.min(i.s.to, M.place() + .08); i.end = Math.min(i.end, M.t + .08) } K.hush() },
  hush() { $('#ghost').classList.remove('on'); K.now?.deck?.box.classList.remove('over'); for (const p of K.pads) p.el?.classList.remove('on') },
  // Silence, black, and then the song at the second it lands. Again: back to the beginning.
  drop() {
    const r = M.now(), l = r?.line, t = M.place(); if (!M.playing || !l?.keys) return; if (l.go) { if (t > l.go.s.at + 1.5) M.range(t + .6); return } if (!K.ready(K.go)) return;
    tell('keys'); K.stop(); const s = { kind: 'song', now: true, src: K.go.src, a: K.go.a, at: t + BREATH + .05, to: 1e4, tail: 2, fade: 1.6 }; l.at = t; l.bed.to = t + .16; M.range(s.at + K.go.len); l.go = M.add(s, r);
    K.go.el.style.setProperty('--line', K.go.len + 's'); K.go.el.classList.add('on'); K.mine = l.words.length ? { song: K.s.key, land: K.n, ...K.tidy(l.words, s.at) } : K.mine; setTimeout(() => body.classList.toggle('keepable', !!K.mine && S.mode === 'keys'), 3000) },
  // Your timing stays as it was. Only a long wait is made shorter.
  tidy(words, drop) {
    let off = words[0].at - LEAD, end = null; const at = t => { if (end !== null && t - off - end > WAIT) off = t - end - WAIT; return +(t - off).toFixed(2) };
    return { words: words.map((w, i) => { const a = at(w.at), c = said(voiceOf(w.v)); end = a + Math.min(c.b - c.a, (words[i + 1]?.at ?? drop) - w.at); return { v: w.v, at: a } }), drop: at(drop) } },
  keep() { if (!K.mine) return; const take = { do: 'take', id: Date.now().toString(36), ...K.mine }; S.takes.push(take); post(take); feed(); S.i = S.feed.findIndex(x => x.take?.id === take.id); S.kept = false; mode('flow') },
  key(e) {
    const n = '123456'.indexOf(e.key), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n >= 0) { if (!e.repeat) K.say(K.pads[n]) } else if (e.key === ' ') { if (!e.repeat) K.drop() } else if (d) { if (!e.repeat) K.song(d) } else if (e.key === 'Enter' || e.key === 'h') K.keep(); else return false; return true },

  // ---- every moment ----
  tick(t) {
    const r = M.now(), l = r.line, time = performance.now(), i = K.now && M.live.includes(K.now) ? K.now : null, left = i ? i.end - M.t : 0; if (!l.keys) return;
    const p = l.go ? l.go.state !== 'on' ? 'breath' : M.t < l.go.start + 1 ? 'lands' : 'after' : left > .1 ? 'line' : 'before'; if (p !== body.dataset.phase) body.dataset.phase = p;
    // the photo of the face begins to move once YouTube has taken its buttons away
    if (i?.state === 'on') { if (left < .35) K.hush(); else if (!i.over && left > 1 && i.deck !== M.top && i.deck.clean(time)) { i.over = true; dress(i, i.deck); i.deck.box.classList.add('over'); $('#ghost').classList.remove('on') } }
    const film = M.live.find(x => x.s === l.film); if (l.go && film && M.top && M.top === l.go.deck) { l.film.to = t + .3; film.end = Math.min(film.end, M.t + .3) }
    if (time - K.seen < 180) return; K.seen = time; K.hold(); for (const p of [...K.pads, K.go]) p.el.classList.toggle('wait', !K.ready(p) && !p.d?.for); if (!l.go) K.go.el.classList.remove('on');
    // before a video is over, the next round begins
    const rest = Math.min(...M.live.filter(x => x.r === r && x.state === 'on' && x.s.kind !== 'voice').map(x => (x.deck.yt.getDuration?.() || 1e9) - x.deck.time())); if (rest < RUN + EARLY + 3 && t + rest - 1 < r.to) M.range(t + rest - 1.5) },
  // Everything you can press waits where it begins, the first ones first.
  hold() {
    const free = M.free().filter(d => d.primed !== 'kept'), busy = [M.now().line.bed.src, M.now().line.film.src];
    [...K.pads.slice(0, 2), K.go, ...K.pads.slice(2)].forEach((p, n) => { if (p.d?.mode === 'waiting' && free.some(d => d.src === p.src && d.mode === 'parked')) { p.d.primed = p.d.order = 0; p.d = null }      // one that has it open already
      if (!p.d) { const d = free.find(d => d.holds(p.src, p.a)) ?? free.find(d => d.src === p.src && d.mode === 'parked') ?? free.find(d => d.mode === 'empty') ?? free.find(d => !busy.includes(d.src)); if (!d) return; free.splice(free.indexOf(d), 1); p.d = d; d.primed = 'kept' } p.d.order = n + 1;
      if (!p.d.for && !M.dying.some(x => x.deck === p.d)) p.d.park(p.src, p.a, p.kind) }) }
};

// What you kept, as a line like any other.
const replay = take => {
  const song = E.songs[take.song], land = song.lands[take.land], talk = take.words.filter(w => voiceOf(w.v)).map((w, i, all) => { const c = said(voiceOf(w.v)); return { kind: 'voice', src: c.src, a: c.a, at: w.at, to: Math.min(w.at + c.b - c.a, all[i + 1]?.at ?? 1e9, take.drop - .2), hold: GAP + .2, crop: voiceOf(w.v).crop } });
  return compose({ take, on: { song: take.song, land: take.land }, song, land, mix: S.mix, talk, hit: talk.at(-1).at, drop: take.drop, show: song.film }) };
