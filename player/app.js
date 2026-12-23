/* Three ways in, one player.
   Flow: a voice over your song, repeating until you move. Wall: everything at once, a tile plays when you point at it. Keys: you bring the voices in. */
const $ = s => document.querySelector(s), body = document.body, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };
const post = v => fetch('/api/mine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).catch(() => {});
const S = { mode: 'flow', i: 0, feed: [], feels: [], pick: {}, hits: new Map(), takes: [], mix: 0, kept: false, since: 0, rounds: 0, told: new Set(JSON.parse(localStorage.told ?? '[]')) };
let M;

// ---------- the feed ----------
const now = () => S.feed[S.i], songOf = x => E.songs[x.on.song], landOf = x => songOf(x).lands[x.on.land ?? 0] ?? songOf(x).only[0];
const id = x => x.take ? 'take ' + x.take.id : `${x.v?.key ?? ''} > ${x.on.song} ${(x.on.land ?? 0) + 1}`;
const pic = name => `/frames/${encodeURIComponent(name)}.jpg`, face = x => pic(x.v ? 'v-' + x.v.key : x.take ? 'v-' + x.take.words[0].v : x.on.song + '-only'), frame = x => pic(x.v && x.on === x.v.on[0] ? 'e-' + x.v.key : `${x.on.song}-${x.v || x.take ? (x.on.land ?? 0) + 1 : 'only'}`);
const lineOf = x => { if (!x.line || x.line.on !== x.on) { x.line = x.take ? replay(x.take) : score(x.v, x.on); x.line.on = x.on; x.line.item = x } x.line.mix = S.mix; return x.line };
// How much of it repeats: all of it, or, once you said this hits, the line and what follows it.
const tight = l => l.v || l.take ? [Math.max(0, l.hit - 1.4), Math.min(l.len, l.land + 11)] : [0, Math.min(l.len, 15)];
const rangeOf = x => { const l = lineOf(x); return S.mode === 'wall' ? tight(l) : S.hits.get(id(x)) ?? [0, l.len] };

function feed() {
  const out = E.voices.map(v => ({ v, feel: v.feel, on: v.on[S.pick[v.key] ?? 0] ?? v.on[0] })); for (const s of Object.values(E.songs)) if (s.only.length) out.push({ v: null, feel: 'joy', on: { song: s.key, land: 0 } });
  for (const take of S.takes) if (E.songs[take.song]?.lands[take.land] && take.words.some(w => voiceOf(w.v))) out.push({ v: null, take, feel: 'yours', on: { song: take.song, land: take.land } });
  S.feels = [...new Set(out.map(x => x.feel))]; S.feed = out; const nav = $('#feels'), k = el('button', '', ''), look = (b, f) => { b.onpointerenter = () => body.dataset.look = f; b.onpointerleave = () => delete body.dataset.look; return b };
  nav.replaceChildren(...S.feels.map(f => { const b = el('button', '', f[0].toUpperCase() + f.slice(1)); b.dataset.feel = f; b.onclick = () => go(f, false); return look(b, f) })); k.id = 'kept'; k.onclick = () => go(null, true); nav.append(look(k, 'kept')); count() }
const count = () => { const n = S.feed.filter(x => S.hits.has(id(x))).length, k = $('#kept'); k.hidden = !n; k.textContent = 'What hit you'; if (!n) S.kept = false };
// A feeling: start at its first edit. What hit you: your hits only, one after another, each once, without a gap.
function go(feel, kept) { document.activeElement?.blur(); if (S.mode === 'keys') return K.voices(kept ? 'kept' : feel); S.kept = kept; const i = kept ? S.feed.findIndex(x => S.hits.has(id(x))) : S.feed.findIndex(x => x.feel === feel); if (i < 0) return; if (S.mode !== 'flow') { S.i = i; mode('flow', true) } show(i) }
function near(i, d) { const n = S.feed.length; for (let k = 1; k <= n; k++) { const j = ((i + d*k) % n + n) % n; if (!S.kept || S.hits.has(id(S.feed[j]))) return j } return i }

function show(i, dir = 0) {
  leave(); S.i = i; const x = now(); S.since = performance.now(); S.rounds = 0; body.dataset.phase = 'before'; still(face(x), dir); M.play(lineOf(x), ...rangeOf(x), dir ? 360 : 0); arrive(x) }
function arrive(x) { credit(x); bar(); titles(4600); clearInterval(S.next); S.next = setInterval(() => ahead(), 1500) }
// While you are in this one, the openings of the two after it and of the one before are made ready, then the rest of the next one.
function ahead(all) { if (S.mode !== 'flow') return; const a = near(S.i, 1), list = [[S.i, all ? 9 : 0], [a, 2], ...(Deck.pace() ? [[near(a, 1), 2], [near(S.i, -1), 2]] : []), [a, 9]]; M.prime(list.map(([i, n]) => [lineOf(S.feed[i]), rangeOf(S.feed[i])[0], n])) }
function leave() { if (!S.since || S.mode === 'keys') return; const secs = Math.round((performance.now() - S.since)/1000); if (secs > 4) post({ do: 'stay', what: id(now()), secs, rounds: S.rounds }); S.since = 0 }
function step(d) { if (S.busy) return; S.busy = true; setTimeout(() => S.busy = false, 460); tell('scroll'); show(near(S.i, d), d) }

// ---------- the player asks ----------
// Two players at first, so that the first voice has the connection to itself. The others follow one by one: five while you wait, twelve once it plays.
function more() { S.more ??= setInterval(() => { const inside = $('#door').matches('.gone'); if (M.decks.length >= (inside ? 12 : 5)) return inside && clearInterval(S.more); M.grow(M.decks.length + 1); if (!inside) ahead(true) }, 700) }
function begin() { S.failed = 0; more() }
function next(last) { if (S.mode === 'keys') return K.next(last); if (S.kept && S.mode === 'flow') { const x = S.feed[near(S.feed.indexOf(last.line.item), 1)]; return [lineOf(x), ...rangeOf(x)] } return [last.line, ...rangeOf(last.line.item)] }
function onround(r) { const x = r.line.item; S.rounds = r.n; if (!x || S.mode === 'keys') return; if (x !== now()) { leave(); S.i = S.feed.indexOf(x); S.since = performance.now(); arrive(x) } else bar() }
function onshot(i, d) { body.classList.toggle('live', !!d); $('#still').classList.toggle('on', !d); if (d) dress(i, d) }
function dress(i, d) { const [v, h] = E.media[i.s.src]?.bars ?? [0, 0], crop = i.s.crop ?? 0, s = d.box.style; d.box.dataset.kind = i.s.kind; s.setProperty('--z', Math.min(1.5, 1.03/(1 - 2*Math.max(v, Math.min(h, .16)))/(1 - crop)).toFixed(3)); s.setProperty('--down', crop*360 + 'px') }
function ontick(t, line, r) {
  body.classList.toggle('stuck', M.top?.state() === 3); if (S.mode === 'keys') return K.tick(t); const words = line.v || line.take;
  const p = !words ? 'after' : t < line.hit - .1 ? 'before' : t < line.land - BREATH + .02 ? 'line' : t < line.land ? 'breath' : t < line.land + 1 ? 'lands' : 'after'; if (p !== body.dataset.phase) { if (p === 'line') $('#decks').style.setProperty('--line', (line.land - t).toFixed(1) + 's'); body.dataset.phase = p }
  $('#bar i').style.transform = `scaleX(${clamp(t/line.len, 0, 1)})`; if (S.mode !== 'flow') return;
  // each thing is said once, at the moment it makes sense
  if (words && t > line.land + 2.5 && t < line.land + 3 && !S.told.has('hit')) hint('Click when it hits you.', 6000); if (words && t > line.land + 14 && t < line.land + 14.5 && !S.told.has('scroll')) hint('Scroll for the next one.', 6000) }

// ---------- what is on screen ----------
const cover = () => document.documentElement.style.setProperty('--cover', Math.max(innerWidth/1280, innerHeight/720));
function still(src, dir = 0) { const s = $('#still'); s.style.backgroundImage = `url("${src}")`; s.classList.add('on'); if (dir) s.animate([{ translate: `0 ${dir > 0 ? 100 : -100}%`, opacity: 1 }, { translate: '0 0', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2, .8, .2, 1)' }) }
function bar() { const l = lineOf(now()), hit = S.hits.get(id(now())); body.classList.toggle('held', !!hit); $('#bar u').style.left = l.land ? l.land/l.len*100 + '%' : '-9px'; const b = $('#bar b'); b.hidden = !hit; if (hit) { b.style.left = hit[0]/l.len*100 + '%'; b.style.width = (hit[1] - hit[0])/l.len*100 + '%' } $('#hit').setAttribute('aria-pressed', !!hit); $('#hit').textContent = hit ? 'Let go' : 'This hits' }
function credit(x) { const s = songOf(x); $('#who').textContent = x.v?.who ?? (x.take ? 'Yours' : s.title); $('#song').textContent = x.v || x.take ? `${s.title}, ${s.by}` : s.by; for (const b of ['#prev-song', '#next-song']) $(b).hidden = !(x.v?.on.length > 1); $('#toss').hidden = !x.take; for (const b of $('#feels').children) b.classList.toggle('on', S.kept ? b.id === 'kept' : b.dataset.feel === x.feel) }
function titles(ms) { body.classList.add('titles'); clearTimeout(S.tt); S.tt = setTimeout(() => body.classList.remove('titles'), ms) }
function hint(text, ms) { const h = $('#hint'); if (h.classList.contains('on') && h.textContent === text) return; h.textContent = text; h.classList.add('on'); clearTimeout(S.ht); S.ht = setTimeout(() => h.classList.remove('on'), ms) }
function tell(k) { if (!S.told.has(k)) { S.told.add(k); localStorage.told = JSON.stringify([...S.told]) } $('#hint').classList.remove('on') }
function awake() { body.classList.add('awake'); clearTimeout(S.at); S.at = setTimeout(() => body.classList.remove('awake'), $('#ui').matches(':has(button:hover, label:hover)') ? 5000 : 2400) }

// ---------- what you do ----------
// Click when it hits you: from now on that is what repeats, the line and what follows it. Click again to let go.
function hit(x, y) {
  const it = now(), k = id(it), l = lineOf(it), t = M.place(), had = S.hits.has(k), ring = el('i', 'ring' + (had ? ' off' : '')); ring.style.left = x + 'px'; ring.style.top = y + 'px'; body.append(ring); setTimeout(() => ring.remove(), 900); tell('hit');
  if (had) { S.hits.delete(k); M.range(l.len); post({ do: 'unhit', what: k }) }
  else { let [from, to] = tight(l); if (l.v && t < l.hit - 1) from = Math.max(0, (l.spans.findLast(s => s.kind === 'voice' && s.at <= t + .3)?.at ?? l.hit) - .4); if (!l.land) { from = Math.max(0, Math.min(t - 6, l.len - 12)); to = from + 12 } to = Math.min(l.len, Math.max(to, t + 4)); S.hits.set(k, [from, to]); M.range(to); post({ do: 'hit', what: k, from: +from.toFixed(2), to: +to.toFixed(2), when: +t.toFixed(2) }) }
  bar(); count() }
function another(d) { const x = now(); if (!x.v || x.v.on.length < 2) return; const n = x.v.on.length, i = (x.v.on.indexOf(x.on) + d + n) % n; x.on = x.v.on[i]; S.pick[x.v.key] = i; post({ do: 'song', voice: x.v.key, pick: i }); show(S.i) }
function mix(m) { S.mix = Math.abs(m) < .06 ? 0 : clamp(m, -1, 1); $('#mix input').value = Math.round(S.mix*100); for (const r of M.rounds) r.line.mix = S.mix; clearTimeout(S.mt); S.mt = setTimeout(() => post({ do: 'mix', to: +S.mix.toFixed(2) }), 900) }
function pause() { body.classList.toggle('paused', M.playing); if (M.playing) return M.pause(); M.resume(); body.classList.add('waking'); clearTimeout(S.wt); S.wt = setTimeout(() => body.classList.remove('waking'), CLEAN) }
function toss() { const x = now(); if (!x.take) return; leave(); S.gone = x.take; S.takes = S.takes.filter(t => t !== x.take); post({ do: 'untake', id: x.take.id }); feed(); show(Math.min(S.i, S.feed.length - 1)); hint('Deleted. Ctrl+Z brings it back.', 6000) }
function untoss() { const take = S.gone; if (!take || S.mode !== 'flow') return; S.gone = null; leave(); S.takes.push(take); post(take); feed(); $('#hint').classList.remove('on'); show(S.feed.findIndex(x => x.take === take)) }
// Zoom all the way out: the whole talk or the whole song, from this second, with YouTube's own controls. Escape comes back.
function whole(src, t) { M.pause(); const w = $('#whole'), f = el('iframe'), x = el('button', '', 'Back'); f.src = `https://www.youtube-nocookie.com/embed/${src}?start=${Math.max(0, Math.floor(t))}&autoplay=1&rel=0&playsinline=1`; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; x.onclick = close; w.replaceChildren(f, x); w.hidden = false }
function close() { const w = $('#whole'); if (w.hidden) return false; w.replaceChildren(); w.hidden = true; M.resume(); return true }

// ---------- the wall ----------
// Zooming out: the edit you are in shrinks into its place among all the others and keeps playing there. Point at another one and it lands: first
// the song, because that is one video and quickly there, and from the next round on the voice as well.
function build() {
  $('#wall').replaceChildren(...S.feed.map((x, i) => { const b = el('button', 'tile'), p = el('i'); p.style.backgroundImage = `url("${frame(x)}")`; b.dataset.feel = x.feel; b.classList.toggle('hit', S.hits.has(id(x))); b.append(p, name(x));
    b.onpointermove = e => { if (S.over === i || !(e.movementX || e.movementY)) return; S.over = i; clearTimeout(S.hover); S.hover = setTimeout(() => point(i), 160) }; b.onpointerleave = () => { S.over = null; clearTimeout(S.hover) }; b.onfocus = () => b.matches(':focus-visible') && point(i); b.onclick = () => { clearTimeout(S.hover); if (S.i !== i) point(i); mode('flow') }; return b })); fit() }
// As large as they fit, in rows that are as even as they can be. In a small window they keep a size you can read, and the wall scrolls.
function fit() { const { width: w, height: h } = $('#wall').getBoundingClientRect(), n = S.feed.length; let best = [1, 0]; for (let c = 1; c <= n; c++) { const size = Math.min(w/c, h/Math.ceil(n/c)*16/9); if (size > best[1]) best = [c, size] } const small = best[1] < 150, cols = small ? Math.max(1, Math.round(w/165)) : best[0], rows = Math.ceil(n/cols), few = Math.floor(n/rows), full = n % rows*(few + 1); $('#wall').style.setProperty('--high', small ? `${w/cols*9/16}px` : `calc((100% - ${(rows - 1)*3}px)/${rows})`);
  [...$('#wall').children].forEach((t, i) => { const c = i < full ? few + 1 : few; t.style.setProperty('--wide', `calc((100% - ${(c - 1)*3 + 1}px)/${c})`) }) }
function name(x) { const s = songOf(x), t = el('span', '', x.v?.who ?? (x.take ? 'Yours' : s.title)); t.append(el('small', '', x.v || x.take ? s.title : s.by)); return t }
function point(i) { if (S.mode !== 'wall' || S.i === i) return; leave(); S.i = i; S.since = performance.now(); S.rounds = 0; const x = now(); body.classList.remove('live'); still(face(x)); nest(); const l = lineOf(x); M.play(l, Math.max(0, l.land - .05), rangeOf(x)[1]) }
function nest() { const tiles = [...$('#wall').children]; for (const t of tiles) t.classList.toggle('on', t === tiles[S.i]); const r = tiles[S.i].getBoundingClientRect(), w = innerWidth, h = innerHeight, k = Math.max(r.width/w, r.height/h), x = (w - r.width/k)/2, y = (h - r.height/k)/2, s = $('#screen').style, over = Math.max(0, $('#wall').getBoundingClientRect().top - r.y); s.transform = `translate(${r.x - x*k}px, ${r.y - y*k}px) scale(${k})`; s.clipPath = `inset(${y + over/k}px ${x}px ${y}px)`; const l = $('#label'), at = l.style; l.replaceChildren(name(now())); l.className = 'tile' + (S.hits.has(id(now())) ? ' hit' : ''); at.left = r.x + 'px'; at.top = r.y + 'px'; at.width = r.width + 'px'; at.height = r.height + 'px'; at.clipPath = `inset(${over}px 0 0)` }

function mode(m, silent) {
  if (m === S.mode) return; if (m === 'keys') leave(); const was = S.mode; S.mode = m; body.dataset.mode = m; for (const b of $('#modes').children) b.classList.toggle('on', b.dataset.mode === m); $('#hint').classList.remove('on'); clearInterval(S.next); clearTimeout(S.hover); S.over = null; body.classList.add('moving'); setTimeout(() => body.classList.remove('moving'), 520);
  if (was === 'keys') K.out(); if (m === 'wall') { S.kept = false; build(); $('#wall').children[S.i].scrollIntoView({ block: 'center' }); nest(); if (was === 'keys') { M.play(lineOf(now()), ...rangeOf(now())) } else M.range(tight(lineOf(now()))[1]) }
  else { $('#screen').style.transform = ''; $('#screen').style.clipPath = 'inset(0)' }
  if (m === 'keys') K.in(); else if (m === 'flow' && !silent) { if (was === 'keys' || !M.started) show(S.i); else { const r = M.now(); M.range(r.from > r.line.hit ? r.to : rangeOf(now())[1]); arrive(now()) } awake() } }

// ---------- start ----------
async function start() {
  cover(); const d = await (await fetch('/api/edits')).json(); Object.assign(E, d);
  for (const m of d.mine) { if (m.do === 'hit') S.hits.set(m.what, [m.from, m.to]); if (m.do === 'unhit') S.hits.delete(m.what); if (m.do === 'song') S.pick[m.voice] = m.pick; if (m.do === 'mix') S.mix = m.to; if (m.do === 'take') S.takes.push(m); if (m.do === 'untake') S.takes = S.takes.filter(t => t.id !== m.id) }
  feed(); $('#mix input').value = S.mix*100; for (const b of $('#modes').children) { b.classList.toggle('on', b.dataset.mode === 'flow'); b.onclick = () => { b.blur(); mode(b.dataset.mode) } }
  Deck.notice = src => E.media[src]?.notice ?? 0; M = window.M = new Mixer($('#decks'), 2, { fail, tick: ontick, shot: onshot, round: onround, next, begin, stopped: () => M.playing && pause() }); still(face(now())); credit(now()); ahead(true); const first = lineOf(now()).spans.filter(s => s.kind !== 'see').sort((a, b) => a.at - b.at)[0].src, look = setInterval(() => { if (M.decks.some(d => d.src === first && d.mode === 'parked')) { $('#door').classList.add('ready'); more() } if ($('#door').matches('.ready, .gone')) clearInterval(look) }, 100); setTimeout(() => $('#door').classList.add('slow'), 11000);
  const quiet = f => e => { e.currentTarget.blur(); f(e) }, enter = () => { const door = $('#door'); if (door.matches('.gone')) return; door.classList.add('gone'); door.blur(); show(S.i) };
  $('#door').onclick = enter; $('#touch').onclick = e => !M.playing ? pause() : S.mode === 'flow' && hit(e.clientX, e.clientY); $('#toss').onclick = quiet(toss); $('#hit').onclick = quiet(e => { if (S.mode === 'keys') return K.keep(); const r = $('#hit').getBoundingClientRect(); hit(r.x + r.width/2, r.y + r.height/2) });
  $('#who').onclick = quiet(() => { if (S.mode === 'keys') return whole(K.s.src, K.land().a); const x = now(), c = x.v?.cuts.find(c => c.hit); c ? whole(c.src, c.a - 6) : whole(songOf(x).src, landOf(x).a) }); $('#song').onclick = quiet(() => whole(S.mode === 'keys' ? K.s.src : songOf(now()).src, 0));
  $('#prev-song').onclick = quiet(() => S.mode === 'keys' ? K.song(-1) : another(-1)); $('#next-song').onclick = quiet(() => S.mode === 'keys' ? K.song(1) : another(1)); $('#mix input').oninput = e => mix(e.target.value/100); $('#mix input').onchange = e => e.target.blur();
  let turn = 0, rest, y0; const open = () => $('#door').matches('.gone') && $('#whole').hidden;
  addEventListener('wheel', e => { if (S.mode !== 'flow' || !open()) return; clearTimeout(rest); rest = setTimeout(() => turn = 0, 160); turn += e.deltaY; if (Math.abs(turn) > 50 && Math.abs(turn) < 1e5) { step(Math.sign(turn)); turn = 1e6*Math.sign(turn) } }, { passive: true });
  addEventListener('touchstart', e => y0 = e.touches[0].clientY, { passive: true }); addEventListener('touchend', e => { const dy = y0 - e.changedTouches[0].clientY; if (S.mode === 'flow' && open() && Math.abs(dy) > 60) step(Math.sign(dy)) }, { passive: true });
  addEventListener('pointermove', e => { if (e.movementX || e.movementY) awake() });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z') return untoss(); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, stop = () => e.preventDefault();
    if (k === 'Escape' && close()) return; if (!open()) { if ((k === ' ' || k === 'Enter') && $('#whole').hidden) { stop(); enter() } return } if (S.mode === 'keys' && K.key(e)) return stop();
    if (k === 'w' || k === 'Escape') return mode(S.mode === 'wall' ? 'flow' : 'wall'); if (k === 'f') return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (k === '[') return mix(S.mix - .15); if (k === ']') return mix(S.mix + .15); if (S.mode !== 'flow') return;
    if (k === ' ') { stop(); pause() } else if (k === 'ArrowDown' || k === 'PageDown') { stop(); step(1) } else if (k === 'ArrowUp' || k === 'PageUp') { stop(); step(-1) } else if (k === 'ArrowRight') another(1); else if (k === 'ArrowLeft') another(-1); else if (k === 'Enter' || k === 'h') { stop(); hit(innerWidth/2, innerHeight/2) } });
  $('#wall').onscroll = () => S.mode === 'wall' && nest();
  addEventListener('resize', () => { cover(); if (S.mode === 'wall') { fit(); nest() } }) }

// A video YouTube will not play here: use the song itself under the words, or go on to the next one.
function fail(src, code) {
  console.warn('YouTube refused', src, code); const l = M.line, songs = Object.values(E.songs); for (const s of songs) if (s.bed === src) { delete s.bed; for (const x of S.feed) delete x.line }
  if (!l || !l.spans.some(s => s.src === src && s.kind !== 'see') || S.mode === 'keys') return; if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything right now.', 1e6); if (l.spans.some(s => s.src === src && s.kind === 'bed')) return show(S.i); hint('YouTube will not play this one here.', 3000); S.busy = false; step(1) }
start();
