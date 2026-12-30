/* What stands in a line, for both players and for the page of a collection in the library: its steps in their order, or everything that is cut from one talk. It is there as a
   strip and as a list in the room the picture leaves free, and what can be done with one of them comes up when somebody holds it. All of it is names and
   pictures. A video is opened when its turn comes, or when somebody chooses it. */
window.Steps = (() => {
  const { make, num } = Ways, limit = (x, a, b) => Math.min(b, Math.max(a, x)), calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 860px)'), OUT = 'cubic-bezier(.16, .8, .24, 1)';
  const get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error('That did not work. Try it once more.'))), clock = t => [t/3600 | 0, (t/60 | 0) % 60, t % 60 | 0].map((n, i) => String(n).padStart(i ? 2 : 1, 0)).join(':').replace(/^0:0?/, '');
  const art = pic => `/frames/${encodeURIComponent(pic)}.jpg`, tell = (b, set) => { for (const k in set) b.setAttribute(k, set[k]); return b };

  // ---------- the strip ----------
  // Each one as wide as it is long, only that a whole speech does not push the others away. The bright one is where you are, and rose is what hits.
  const lay = steps => { const long = steps.map(s => Math.sqrt(limit(s.long || 12, 4, 120))), gap = Math.min(1.2, 40/steps.length), all = long.reduce((a, b) => a + b, 0), room = 100 - gap*(steps.length - 1); let x = 0; return steps.map((s, i) => { const w = long[i]/all*room, at = x; x += w + gap; return { s, at, w } }) };
  const strip = (steps, key, struck) => `<svg viewBox="0 0 100 34" preserveAspectRatio="none" class="steps">${lay(steps).map(({ s, at, w }) => `<rect x="${at.toFixed(2)}" y="13" width="${w.toFixed(2)}" height="8" class="${s.key === key ? 'here' : ''}${struck(s) ? ' struck' : ''}" data-key="${s.key}"/>`).join('')}</svg>`;
  // The one that lies nearest to a hand. x: from 0 to 1 along the strip
  const under = (steps, x) => { const far = p => Math.max(p.at - x*100, x*100 - p.at - p.w, 0); return lay(steps).reduce((m, p) => far(p) < far(m) ? p : m).s };

  // ---------- one of them, to look at ----------
  // Below its title stands who it is. A talk says which one it is as well, and a song that hits in several places where this one begins.
  const says = s => ({ at: s.many ? clock(s.a) : '', who: s.kind === 'talk' && s.from && s.from !== s.title ? `${s.who}, ${s.from}` : s.who });
  function below(s, tag = 'small') { const { at, who } = says(s), e = make(tag, 'below', who); if (at) e.prepend(make('time', '', at + ' ')); return e }
  // The picture is as large as YouTube asks for where a press on it plays a video: 120 by 70 at least.
  function card(s) { const b = make('button', 'to'), i = new Image(), t = make('span'); Object.assign(i, { loading: 'lazy', alt: '', draggable: false, src: art(s.pic) }); t.append(make('b', '', s.title), below(s)); b.append(i, t); return b }

  // ---------- what else can play in a step ----------
  // How many there are to choose from stands beside it. A press on that opens them below it: a ring at each, and one dot that goes to the one somebody picks.
  // shown: the steps that are open, each known by the first one in it.
  const name = s => s.all?.[0].key, place = s => s.all.findIndex(a => a.key === s.key);
  function others(s) { const ul = tell(make('ul', 'or'), { role: 'radiogroup', 'aria-label': 'What can play here' }); ul.style.setProperty('--at', place(s)); ul.append(...s.all.map(a => { const li = make('li'), b = tell(card(a), { role: 'radio', 'aria-checked': a.key === s.key }); li.dataset.or = a.key; li.append(b); return li })); return ul }
  function choices(li, s, shown) { if (!s.all) return li; const open = shown.has(name(s)); li.append(tell(make('button', 'n', num(s.all.length)), { 'aria-expanded': open, 'aria-label': `${s.all.length} to choose from` })); if (open) li.append(others(s)); return li }
  function dot(li, s) { const ul = li.querySelector('.or'); if (!ul) return; ul.style.setProperty('--at', place(s)); s.all.forEach((a, i) => ul.children[i]?.firstChild.setAttribute('aria-checked', a.key === s.key)) }
  function unfold(li, s, shown) { const k = name(s), had = shown.delete(k); if (!had) shown.add(k); li.querySelector('.n').setAttribute('aria-expanded', !had); const ul = li.querySelector('.or') ?? li.appendChild(others(s)), full = ul.offsetHeight, a = calm.matches ? null : ul.animate([{ height: 0, opacity: 0 }, { height: full + 'px', opacity: 1 }], { duration: 200, easing: OUT, direction: had ? 'reverse' : 'normal' }); if (had) setTimeout(() => ul.remove(), a ? 190 : 0); else ul.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'instant' : 'smooth' }) }

  // ---------- auto play ----------
  // One button that looks like what it does: a loop as long as each one comes round again, and a ring around a lit one when it goes on by itself.
  const AUTO = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="track" cx="20" cy="20" r="12"/><circle class="run" cx="20" cy="20" r="12" pathLength="100"/><path class="tip" d="M30.4 6.5v6.4h-6.4"/><circle class="disc" cx="20" cy="20" r="0"/><path class="go" d="M16.7 14.6v10.8a1 1 0 0 0 1.5.9l8.4-5.4a1 1 0 0 0 0-1.7l-8.4-5.4a1 1 0 0 0-1.5.8z"/></svg>';
  function auto(on, turned, title = 'Auto play, A') { const b = tell(make('button', 'auto'), { role: 'switch', 'aria-label': 'Auto play', 'aria-checked': !!on, title }); b.innerHTML = AUTO; b.onclick = () => { b.blur(); turned(b.getAttribute('aria-checked') !== 'true', b) }; return b }

  // ---------- chapters ----------
  // A line from a talk begins with what leads up to it, as far as that runs straight into it. cuts: all of its pieces
  const opening = cuts => { let i = cuts?.findIndex(c => c.hit) ?? -1; if (i < 0) return null; let { a, src } = cuts[i]; while (i-- > 0 && cuts[i].src === src && cuts[i].a < a && a - cuts[i].b < 8) a = cuts[i].a; return a };
  // Which chapter it is at t: the one that is being said, or the next one as soon as what leads up to it has begun, or else the last one that was said. The one they are in (key) stays from where it begins to
  // its last word, and only gives way when another one is said in the middle of it. since: from that second on nobody has jumped. opens(p): where one begins.
  function chapter(parts, t, opens, key, since = t) {
    const said = parts.reduce((m, p) => p.a <= t + .3 && !(m?.a > p.a) ? p : m, null), up = parts.reduce((m, p) => p.a > t + .3 && opens(p) <= t + .5 && !(m?.a < p.a) ? p : m, null), at = up && (!said || (t >= said.b && opens(up) >= said.a)) ? up : said, on = parts.find(p => p.key === key);
    return on && on !== at && t > opens(on) - .5 && t < on.b && !(at?.a > since && at.a <= t + .3) ? on : at }

  // ---------- everything else ----------
  // What plays stands alone. Whatever there is besides lies behind its own edge, where one line says what is in there and how far one is in it. A press has it come up from there, and one on the same spot
  // has it go down again.
  const edge = turned => { const b = tell(make('button', 'unfold'), { 'aria-expanded': false, 'aria-controls': 'steps', title: 'Everything in here, G' }); b.append(make('b'), make('small'), make('i')); b.onclick = () => { b.blur(); turned() }; return b };
  // What it says: the steps of a line, or what is in this video, and at which of them one is. Where there is only this one it names what comes after that. Nothing yet while nobody knows.
  function inside({ steps, row, key, run, many }) { const all = steps ?? row?.parts, i = all?.findIndex(p => p.key === key); return !all ? null : all.length < 2 ? [steps ? 'Collections' : 'Next videos', ''] : [steps ? run ? 'In this collection' : 'In here' : row.kind === 'song' ? 'Parts' : 'Chapters', i < 0 ? num(all.length) : `${num(i + 1)} of ${many && steps ? 'many' : num(all.length)}`] }

  // ---------- the list ----------
  // Two kinds of lines look different and are called different. What is cut from one video are its chapters: a second and a name, and going to one is only a jump. The steps
  // of a collection come from anywhere and have pictures. It lies over nothing, and what plays goes on beside it. It is shut until somebody
  // presses its edge, and the page puts that where the list ends. o.what(): { name and note (what the line is called, and what kind it is), steps or row, run and many (it is a collection, and there is more of it
  // than is here), key (of the one that plays), need (what somebody has to know to feel it), struck, goes (one goes on to the next by itself), after (cards of what comes when this is over) }.
  // o.go(key) plays one, o.pick(of, to) moves the dot, o.goes(on) is the button for auto play (reach(at) tells it how far it is to the next one, from 0 to 1), o.on(card) goes to one of those after it, and
  // o.turned(open) makes room for it. On a phone (o.phone() says so) it is rows of pictures instead, which o.rows() has, and the list is one step further in: turn it
  // over with all().
  // Whatever comes after it is named at the lower end, however long the list is, and stands there with its picture when one gets there.
  const LONG = 12, FEW = 3, KIND = { song: 'Next song', talk: 'Next talk', line: 'Next collection' };
  // Which place of a song people go back to most, by its replay graph
  const most = ({ curve: v = '', dur, parts }) => { if (v.length < 20 || parts.length < 2) return null; const high = parts.map(p => Math.max(...[...v.slice(Math.floor(p.a/dur*v.length), Math.ceil(p.b/dur*v.length) + 1)].map(c => parseInt(c, 36)))), top = Math.max(...high); return high.filter(h => h === top).length === 1 ? parts[high.indexOf(top)] : null };
  const chapters = r => { const n = r.parts.length, one = r.kind === 'song' ? 'part' : 'chapter'; return `${num(n)} ${one}${n === 1 ? '' : 's'}${r.kind === 'talk' && r.by && r.by !== r.who ? `, from ${r.by}` : ''}` };
  function list(box, o) {
    const head = make('div', 'head'), name = make('div', 'name'), loop = auto(false, on => o.goes(on)), roll = make('div', 'roll'), find = make('input'), ol = make('ol'), then = make('ol', 'then'), over = make('button', 'over'), mark = make('i', 'mark'), shown = new Set(), button = edge(() => swap()), back = tell(make('button', 'back'), { 'aria-label': 'Back' }), near = make('div', 'near'), few = window.Rows?.on(near, loop), short = () => !deep && !!o.phone?.();
    let open = false, deep = false, was = null, home = null, on = null, next = null, way, far = 0; tell(find, { type: 'search', placeholder: 'Find something in here', 'aria-label': 'Find something in here', autocomplete: 'off', spellcheck: 'false', maxlength: 80 }); name.append(make('b'), make('small')); head.append(back, name, loop); over.append(make('small'), make('b')); roll.append(find, ol, over, then, mark); box.append(head, roll, near);
    function step(s) { const li = make('li'); li.dataset.key = s.key; li.append(card(s)); return choices(li, s, shown) }
    // A part of a song has no name of its own, so it says where it is.
    function cut(p, row, folk, top) { const li = make('li', 'cut'), b = make('button', 'to'), t = make('span'), sung = row.kind === 'song'; li.dataset.key = p.key; t.append(make('b', '', sung ? `${clock(p.a)} to ${clock(p.b)}` : p.title)); if (folk) t.append(make('small', '', p.who)); if (p === top) t.append(make('small', '', 'Replayed most')); if (!sung) b.append(make('time', '', clock(p.from ?? p.a))); else li.classList.add('sung'); b.append(t); li.append(b); return li }
    // The one that plays in a step has changed: its name goes up, and the dot glides over.
    function paint(li, s) { if (li.dataset.key === s.key) return; li.dataset.key = s.key; li.firstChild.replaceWith(card(s)); dot(li, s) }
    function draw() {
      const w = o.what(), says = inside(w); if (says) says.forEach((text, i) => { if (button.children[i].textContent !== text) button.children[i].textContent = text }); if (!open) return; loop.hidden = !o.goes; loop.setAttribute('aria-checked', !!w.goes); box.classList.toggle('few', short());
      if (short()) { few.draw(o.rows()); const moves = on !== null && on !== w.key; on = w.key; if (moves && w.goes) hop(); return } if (loop.parentNode !== head) head.append(loop); const { steps, row, after = [] } = w, from = row?.src ?? (steps ? w.name : null), first = from !== home; if (first) { home = from; was = on = null; find.value = '' } const words = find.value.trim(), all = steps ?? (row ? Row.within(row, words) : []), sign = JSON.stringify([!!steps, row?.src, words, all.map(s => s.all?.map(a => a.key) ?? (s.all === undefined && steps ? s.key : [s.key, s.title, s.a]))]);
      name.firstChild.textContent = w.name; name.lastChild.textContent = w.note ?? ''; find.hidden = !row || row.parts.length <= LONG;
      if (sign !== was) { const folk = row?.kind === 'talk' && new Set(row.parts.map(p => p.who)).size > 1, best = row?.kind === 'song' ? most(row) : null, top = roll.scrollTop; was = sign; ol.replaceChildren(...all.map(s => steps ? step(s) : cut(s, row, folk, best))); if (!all.length && (steps || row)) ol.append(make('p', '', words ? 'Nothing in here goes by that.' : 'Nothing is in here yet.')); roll.scrollTop = words ? 0 : first ? ol.offsetTop : top } else if (steps) all.forEach((s, i) => paint(ol.children[i], s));
      for (const li of ol.querySelectorAll(':scope > [data-key]')) { const here = li.dataset.key === w.key, says = here && w.need || '', had = li.querySelector('.need'); li.classList.toggle('on', here); li.firstChild.toggleAttribute('aria-current', here); li.classList.toggle('struck', !!w.struck(li.dataset.key)); if (!says) had?.remove(); else if (!had) li.querySelector('.to > span').append(make('small', 'need', says)) }
      const names = after.map(s => s.key).join(' '); if (names !== next) { next = names; over.firstChild.textContent = KIND[after[0]?.kind] ?? 'Next'; over.lastChild.textContent = after[0]?.title ?? ''; then.replaceChildren(...after.map((s, i) => { const li = make('li'); li.dataset.next = i; li.append(card(s)); return li })) } over.hidden = !after.length; fill();
      const moves = on !== null && on !== w.key, there = !!playing(); if (there && on !== w.key) { on = w.key; follow(moves); if (moves && w.goes) hop() } place(moves) }
    // How far it is to the next one, and that one has gone on
    function reach(at) { if (Math.abs(at - far) < .003) return; far = at; loop.style.setProperty('--at', at.toFixed(3)) }
    const hop = () => calm.matches || loop.querySelector('.go').animate([{ translate: '0', opacity: 1 }, { translate: '7px', opacity: 0, offset: .4 }, { translate: '-7px', opacity: 0, offset: .45 }, { translate: '0', opacity: 1 }], { duration: 440, easing: 'ease-in-out' });
    // What comes next takes the room that is left, and no more, so that a short list is all there to see and nothing in it has to be moved. Below a long one there
    // are a few.
    function fill() { const room = roll.clientHeight - ol.offsetHeight - ol.offsetTop - over.offsetHeight, n = room < 0 ? FEW : Math.floor(room/85); [...then.children].forEach((li, i) => li.hidden = i >= n); then.hidden = !then.children.length || !n; roll.classList.toggle('all', room >= 0) }
    // The one that plays comes into view by itself, and nothing moves while it is there. The mark goes along to it.
    const playing = () => ol.querySelector(':scope > .on');
    function follow(slow) { const li = playing(); if (!li) return; const a = li.offsetTop, b = a + li.firstChild.offsetHeight; if (a >= roll.scrollTop && b <= roll.scrollTop + roll.clientHeight) return; roll.scrollTo({ top: Math.max(ol.offsetTop, a - roll.clientHeight*.3), behavior: slow && !calm.matches ? 'smooth' : 'instant' }) }
    function place(slow) { const li = playing(); mark.hidden = !li; if (!li) return; mark.style.transitionDuration = slow ? '' : '0s'; mark.style.transform = `translateY(${li.offsetTop}px)`; mark.style.height = li.firstChild.offsetHeight + 'px' }
    { const o = new ResizeObserver(() => { if (open) { fill(); place() } }); o.observe(ol); o.observe(roll) } new IntersectionObserver(all => over.classList.toggle('there', all.at(-1).isIntersecting), { root: roll, rootMargin: '0px 0px -50px' }).observe(then);
    // It comes up out of its edge and goes down into it again, and the rows of a phone come one after the other.
    function slide(back) {
      if (calm.matches) return null; if (short()) { if (back) return box.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 24px' }], { duration: 150, easing: 'ease-in', fill: 'forwards' }); [...near.children].forEach((e, i) => e.animate([{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }], { duration: 320, delay: i*50, easing: OUT, fill: 'backwards' })); return null }
      const low = { opacity: 0, transform: 'translateY(24px)', clipPath: 'inset(55% 0 0)' }, up = { opacity: 1, transform: 'none', clipPath: 'inset(0)' }; return box.animate(back ? [up, low] : [low, up], { duration: back ? 160 : 320, easing: back ? 'ease-in' : OUT, fill: back ? 'forwards' : 'none' }) }
    // The back key of a phone goes one step back, from the list to the rows, and closes them then.
    const watch = () => { if (!window.CloseWatcher) return; way = new CloseWatcher(); way.onclose = () => { way = null; if (!deep) return turn(false); all(false); watch() } };
    function turn(to, gone) {
      if (to === open) return; open = to; button.setAttribute('aria-expanded', to); way?.destroy(); way = null; if (to) { watch(); find.value = ''; was = home = on = next = null; deep = false; box.classList.remove('deep'); box.hidden = false; o.turned(true); few?.fresh(); draw(); follow(); slide(); return }
      if (box.contains(document.activeElement)) document.activeElement.blur(); const a = gone ? null : slide(true), off = () => { a?.cancel(); if (!open) { box.hidden = true; o.turned(false) } }; a ? setTimeout(off, 160) : off() }
    // Where somebody is just setting where a cut begins and ends, that is over then.
    const swap = () => { if (window.Trim?.isOpen()) Trim.shut(); turn(!open) };
    // From the rows of a phone to all of it, and back
    function all(to = true) { if (!open || to === deep) return; deep = to; box.classList.toggle('deep', to); find.value = ''; was = home = on = next = null; draw(); follow(); if (!calm.matches) (to ? roll : near).animate([{ opacity: 0, translate: `${to ? 28 : -28}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 240, easing: OUT }) }
    back.onclick = () => all(false); find.oninput = draw; find.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); find.value ? (find.value = '', draw()) : turn(false) } else if (e.key === 'Enter') ol.querySelector('.to')?.click() };
    ol.onclick = e => {
      const li = e.target.closest('.roll > ol > li'), b = e.target.closest('button'); if (!li || !b) return; const s = o.what().steps?.find(s => s.key === li.dataset.key), or = e.target.closest('[data-or]'); if (or) return or.dataset.or !== s.key && o.pick(s.key, or.dataset.or); if (!b.classList.contains('n')) return b.blur(), o.go(li.dataset.key); was = null; unfold(li, s, shown) };
    over.onclick = () => { over.blur(); o.on(0) }; then.onclick = e => { const li = e.target.closest('li'); if (li) { e.target.closest('button')?.blur(); o.on(+li.dataset.next) } };
    // On a phone whoever pulls it down when it stands at its top puts it away.
    window.Press?.pull(box, gone => turn(false, gone), () => narrow.matches || !!o.phone?.());
    return { button, draw, reach, all, close: () => turn(false), turn: swap, isOpen: () => open, rise: () => { if (open && short()) { few.fresh(); draw(); slide() } }, step: key => o.what().steps?.find(s => s.key === key || s.all?.some(a => a.key === key)) } }

  // ---------- what comes up under the hand ----------
  // One sheet for what can be done and for choosing another one. On a phone it stands below the picture, so that one still sees what it is about. at: where the
  // hand is, and below: where the picture ends.
  let D = null;
  function sheet(kind, { below = 0 }, wide) {
    if (!D) { D = tell(make('dialog', 'ways'), { id: 'hand' }); document.body.append(D); D.onclick = e => { if (e.target === D) D.close() }; for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) D.addEventListener(w, e => e.stopPropagation(), { passive: true }); window.Press?.pull(D); D.addEventListener('close', () => { until = performance.now() + 200; D.replaceChildren() }) }
    D.className = `ways ${kind}`; D.style.setProperty('--wide', wide + 'px'); D.style.setProperty('--below', Math.min(below, innerHeight - 300) + 'px'); return D }
  let until = 0;
  // Below the hand or above it when it fits there, and otherwise beside it.
  function raise(d, { x, y }) { if (!d.open) d.showModal(); const { offsetWidth: w, offsetHeight: h } = d, low = y + 14 + h <= innerHeight - 12, high = y - 14 - h >= 12, left = low || high ? x - 60 : x + 22 + w <= innerWidth - 12 ? x + 22 : x - 22 - w; d.style.setProperty('--x', limit(left, 12, Math.max(12, innerWidth - w - 12)) + 'px'); d.style.setProperty('--y', Math.max(12, low ? y + 14 : high ? y - 14 - h : innerHeight - h - 12) + 'px') }
  // rows: { text, does, on, is, n, stays }, or null for a gap. on is true or false for what is switched, is for the one that holds out of several, n how much is behind
  // it, or how it stands now. stays: the sheet goes on to something else. A mouse can stay down, go to one of them and let go there. So this gives back what Press wants to know about it.
  function menu(o) {
    const d = sheet('do', o, 290), rows = make('div', 'rows'); d.onkeydown = e => { e.stopPropagation(); const all = [...rows.querySelectorAll('button')], i = all.indexOf(document.activeElement), by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); all[(i + by + all.length) % all.length].focus() } }; tell(rows, { role: 'menu', 'aria-label': o.name || 'What to do' });
    rows.append(...o.rows.map(r => { if (!r) return make('hr'); const b = tell(make('button', '', r.text), { role: r.is != null ? 'menuitemradio' : r.on == null ? 'menuitem' : 'menuitemcheckbox' }); if (r.is != null) b.setAttribute('aria-checked', !!r.is); if (r.n) b.append(make('small', '', typeof r.n === 'number' ? Ways.num(r.n) : r.n)); if (r.on != null) { const i = make('i', 'auto'); i.innerHTML = AUTO; b.append(i); b.setAttribute('aria-checked', r.on) } b.onclick = () => { if (r.on != null) { b.setAttribute('aria-checked', !r.on); setTimeout(() => d.close(), calm.matches ? 0 : 420) } else if (!r.stays) d.close(); r.does(!r.on) }; return b }));
    d.replaceChildren(...(o.name ? [make('p', 'about', o.name)] : []), rows); raise(d, o); document.activeElement?.blur?.(); let at = null, went = false;
    return { move(x, y) { if (Math.hypot(x - o.x, y - o.y) > 26) went = true; const b = went ? document.elementFromPoint(x, y)?.closest?.('#hand .rows button') : null; if (b === at) return; at?.classList.remove('at'); at = b; if (b) { b.classList.add('at'); window.Feel?.tick() } }, drop() { at?.classList.remove('at'); at?.click(); at = null }, stay() { at?.classList.remove('at') } } }

  // ---------- another one ----------
  // as: next (after this step), or (could play here too), swap (in the place of it). run, of: which step. put(key) and take(key) do it. What suits it comes from
  // its categories, each of them can be pressed to see only that, and whoever types looks through everything.
  const SAYS = { next: t => `After “${t}”`, or: t => `Could play instead of “${t}”`, swap: t => `In the place of “${t}”` };
  function find(o) {
    const d = sheet('find', o, 420), top = make('div', 'top'), field = tell(make('input'), { type: 'search', placeholder: 'Search your library', 'aria-label': 'Search your library', autocomplete: 'off', spellcheck: 'false', maxlength: 80, enterkeyhint: 'search' }), shut = tell(make('button', 'shut', '×'), { 'aria-label': 'Close' }), words = make('div', 'words'), ol = make('ol'), did = new Set(); let tag = '', nth = 0, t, at = -1; shut.onclick = () => d.close(); top.append(field, shut);
    const mark = () => [...ol.children].forEach((li, i) => { const had = did.has(li.dataset.key); li.classList.toggle('did', had); li.classList.toggle('at', i === at); li.firstChild?.setAttribute?.('aria-pressed', had) });
    async function choose(k) { if (o.as === 'swap') { d.close(); return o.put(k).catch(() => {}) } const had = did.has(k); had ? did.delete(k) : did.add(k); mark(); await (had ? o.take(k) : o.put(k)).catch(() => { had ? did.add(k) : did.delete(k); mark() }) }
    async function look() {
      const me = ++nth, q = field.value.trim(), r = await get('/api/fit?' + new URLSearchParams(Object.entries({ run: o.run, of: o.of, as: o.as === 'next' ? 'next' : 'or', q, tag }).filter(x => x[1]))).catch(() => null); if (me !== nth || !d.open) return; if (!r) return void ol.replaceChildren(make('p', '', 'That did not work. Try it once more.')); at = q ? 0 : -1;
      words.replaceChildren(...(q ? [] : [...new Set([...tag ? [tag] : [], ...r.tags])].map(name => { const b = tell(make('button', name === tag ? 'on' : '', '#' + name), { 'aria-pressed': name === tag }); b.onclick = () => { tag = tag === name ? '' : name; look() }; return b })));
      ol.replaceChildren(...r.rows.map(s => { const li = make('li'), b = card(s); li.dataset.key = s.key; b.onclick = () => choose(s.key); li.append(b); return li })); ol.scrollTop = 0; if (!r.rows.length) ol.append(make('p', '', q ? 'Nothing goes by that.' : 'Nothing like it is in your library yet. Search for something, or ask Claude for more.')); mark() }
    field.oninput = () => { clearTimeout(t); t = setTimeout(look, 140) }; d.onkeydown = e => { e.stopPropagation(); const n = ol.querySelectorAll('li').length, by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by && n) { e.preventDefault(); at = limit(at + by, 0, n - 1); mark(); ol.children[at].scrollIntoView({ block: 'nearest' }) } else if (e.key === 'Enter' && e.target === field && n) { e.preventDefault(); choose(ol.children[Math.max(0, at)].dataset.key) } };
    d.replaceChildren(make('p', 'about', SAYS[o.as](o.name)), top, words, ol); raise(d, o); if (matchMedia('(pointer: coarse)').matches) document.activeElement?.blur?.(); else field.focus(); look() }

  // ---------- what can be done with one ----------
  // It comes up where somebody holds the screen, or a line in the list, and on a phone it stands below the rows as well (can). In a collection something can go in
  // beside it, into it, or into its place, and every change can be taken back. o: run() is the collection that is open, name(key) what one is called. goes() and goOn(on) are for auto play, where there is one. into(q) opens another place and
  // renew(q) this one as it is now, lines() what there is of them. more(key, spot): what else can be done here, as rows.
  function hands(o) {
    const wrong = e => o.hint(e.message, 4000);
    // What plays goes on. If it is the one that went, what stands in its place now plays.
    async function change(v, says) { let r; try { r = await Keep.collect({ key: o.run().key, ...v }) } catch (e) { wrong(e); throw e } await (r.n ? o.renew({ run: r.key }) : o.into({})); o.lines(); if (says) o.hint(says, 7000, 'Undo', () => Keep.collect({ do: 'back', ...r.back }).then(() => { o.lines(); return o.run()?.key === r.key ? o.renew() : o.into({ run: r.key }) }, wrong)) }
    // Several can go in one after the other. Each one comes after the last.
    function choose(as, of, spot) { const did = []; find({ ...spot, as, of, run: o.run().key, name: o.name(of), take: async k => { await change({ do: 'take', keys: [k] }); did.splice(did.indexOf(k), 1) }, put: async k => { await change(as === 'next' ? { do: 'put', keys: [k], after: did.at(-1) ?? of } : as === 'or' ? { do: 'or', of, keys: [k] } : { do: 'swap', of, to: k }, as === 'swap' ? 'Replaced.' : ''); did.push(k) } }) }
    const steps = (of, spot) => { const to = (text, as) => ({ text, stays: true, does: () => choose(as, of, spot) }); return o.run() ? [to('Add next', 'next'), to('Add as an alternative', 'or'), to('Replace', 'swap'), { text: 'Take it out', does: () => change({ do: 'take', keys: [of] }, 'Taken out.').catch(() => {}) }] : [] };
    const can = (of, spot) => [...o.more(of, spot), ...steps(of, spot)], pop = (of, spot) => { const own = steps(of, spot); return menu({ ...spot, name: o.name(of), rows: [...(o.goes() == null ? [] : [{ text: 'Auto play', on: o.goes(), does: o.goOn }, null]), ...own, ...(own.length ? [null] : []), ...o.more(of, spot)] }) };
    return { pop, can, change } }

  // ---------- from one collection to another ----------
  // They stand one above the other: what hit somebody, then their collections, and everything else after the last one. The order holds for as long as they stay, and
  // each goes on where they last were in it (spots). The one beside this one is asked for beforehand, so that its first clip can stand ready too. One that was made
  // up on the spot has another one of its kind below it. o.q() is what is open, o.place(q) brings another one, and o.bring(d) takes in what came with it.
  const MADE = /^([a-z]+>[a-z]+)(?:~(\d+))?$/, address = l => Ways.address(l.q);
  function ring(o) {
    let all = []; const near = new Map(), spots = new Map(), here = () => Ways.address(o.q());
    async function load() { const d = await get('/api/collections').catch(() => null); if (!d) return; const had = all.map(address), there = new Map(d.lines.map(l => [address(l), l])), hit = l => l.q.hit ? 0 : 1; all = [...d.lines.filter(l => !had.includes(address(l))), ...had.filter(a => there.has(a)).map(a => there.get(a))].sort((a, b) => hit(a) - hit(b)) }
    function line(d) {
      const q = o.q(), m = MADE.exec(q.run ?? ''); if (m) { const n = (+m[2] || 0) + d; return n < 0 ? null : { q: { ...q, run: n ? `${m[1]}~${n}` : m[1] } } }
      const lines = [...all, { q: {} }], i = lines.findIndex(l => address(l) === here()); return i < 0 ? lines[d > 0 ? 0 : lines.length - 1] : lines[(i + d + lines.length) % lines.length] }
    function coming(d) { const l = line(d); if (!l || address(l) === here()) return null; const at = address(l); if (!near.has(at)) { const x = { q: l.q, at, d: null }; near.set(at, x); x.got = o.place(l.q).then(d => { o.bring(d); return x.d = d }, () => { near.delete(at); return null }) } return near.get(at) }
    // Where one comes in: at the one they were at last, or at the first.
    const entry = x => { const order = x?.d?.order ?? [], last = spots.get(x?.at); return order.includes(last) ? last : order[0] };
    // What comes below this one, as cards: up to so many of them. And all of them as they stand one above the other.
    const face = l => ({ key: address(l), q: l.q, title: l.title, who: l.q.hit ? `${num(l.n)} ${l.n === 1 ? 'hit' : 'hits'}` : `Collection of ${num(l.n)}`, pic: l.pic, kind: 'line' }), cards = () => all.filter(l => l.pic).map(face);
    function after(most) { const lines = [...all, { q: {} }], i = lines.findIndex(l => address(l) === here()), out = []; for (let k = 1; k < lines.length && out.length < most; k++) { const l = lines[(i + k + lines.length) % lines.length]; if (l.pic) out.push(face(l)) } return out }
    return { load, coming, entry, after, cards, spots, clear: () => near.clear() } }

  return { strip, lay, most, under, says, below, card, clock, chapters, choices, unfold, dot, auto, edge, inside, opening, chapter, list, menu, find, hands, ring, close: () => D?.open && D.close(), isOpen: () => !!D?.open || performance.now() < until };
})();
