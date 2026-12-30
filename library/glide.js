/* The empty space below the picture. Nothing stands there, and it stays like that until a hand holds it. Then everything around what plays lies under the finger: to the sides
   the chapters of this video, or the steps of the collection, like a strip of film, and up and down the other videos, or the other collections. The finger pulls them past,
   one by one when it is slow and faster the quicker it goes, and at the edge they go on by themselves. The one in the middle plays when it lets go. Back where it
   began nothing happens, and whoever only holds still and lets go gets the search. */
window.Glide = (() => {
  const { make } = Ways, limit = (x, a, b) => Math.min(b, Math.max(a, x)), calm = matchMedia('(prefers-reduced-motion: reduce)'), SOFT = 'cubic-bezier(.16, .8, .24, 1)', art = pic => `/frames/${encodeURIComponent(pic)}.jpg`, feel = what => window.Feel?.[what]();
  // So far the finger goes for the next one, so near to the edge they go on by themselves, and so far apart stand the lines of the column.
  const WAY = { x: 54, y: 48 }, EDGE = 34, ROW = 86;

  // o.across() is what lies to the sides and o.column() what lies up and down: { list, at }, each of them { title, says, pic, struck } and whatever o.go needs. at: the one that plays. across has a scale too, { svg, at(i): from where to where in percent },
  // and column may have more(): it is called near the end, and what has come by then stands at the end of the list. o.words() says what the two are called, o.go(it, way, d) plays one, o.to() is where its name belongs, and o.still() is the search.
  function on(box, o) {
    const film = make('div', 'film'), wheel = make('div', 'wheel'), scale = make('div', 'scale'), says = make('p'), glow = make('i'); box.append(glow, film, wheel, scale, says); let H = null, until = 0, off;
    const reel = (box, { list, at, ...more }) => ({ ...more, box, list, from: at, pos: at, shown: at, mid: at, speed: 0, cards: new Map() }), last = r => r.list.length - 1;

    // A picture is asked for when it stays for a moment. So somebody who hurries past a hundred of them does not load a hundred.
    function one(r, i) { const s = r.list[i], e = make('div', s.struck ? 'struck' : ''), img = new Image(), t = make('span'); Object.assign(img, { alt: '', draggable: false, onload: () => img.classList.add('there') }); t.append(make('b', '', s.title)); if (s.says) t.append(make('small', '', s.says)); e.append(img, t); if (s.pic) setTimeout(() => { if (e.isConnected) img.src = art(s.pic) }, r.speed > 5 ? 130 : 0); r.box.append(e); r.cards.set(i, e); return e }
    // Only what is in sight is there. The middle is bright, and what lies further away is smaller and darker.
    function paint(r, far, place) { const lo = Math.max(0, Math.floor(r.shown) - far), hi = Math.min(last(r), Math.ceil(r.shown) + far); for (const [i, e] of r.cards) if (i < lo || i > hi) { e.remove(); r.cards.delete(i) } for (let i = lo; i <= hi; i++) place(r.cards.get(i) ?? one(r, i), i - r.shown) }
    const px = x => x.toFixed(1) + 'px', put = (e, t, light) => { e.style.transform = t; e.style.opacity = light.toFixed(3) };
    function draw(h) {
      if (h.way !== 'y') { paint(h.x, 2, (e, d) => { const a = Math.abs(d); put(e, `translateX(${px(d*h.pitch*h.open)}) scale(${(1 - .16*Math.min(1, a)).toFixed(3)})`, limit(1.02 - .6*a, 0, 1)*h.open); e.lastChild.style.opacity = limit(1.2 - 1.5*a, 0, 1).toFixed(3) }); const s = h.x.scale; if (s) { const i = Math.floor(h.x.shown), f = h.x.shown - i, a = s.at(limit(i, 0, last(h.x))), b = s.at(limit(i + 1, 0, last(h.x))), u = scale.lastChild; u.style.left = a[0] + (b[0] - a[0])*f + '%'; u.style.width = a[1] + (b[1] - a[1])*f + '%' } }
      if (h.way === 'y') paint(h.y, h.far, (e, d) => { const a = Math.abs(d); put(e, `translateY(${px(d*ROW*h.open)}) scale(${(1 - .05*Math.min(2, a)).toFixed(3)})`, (a < 1 ? 1 - .5*a : limit(.5 - .2*(a - 1), 0, 1))*h.open) }) }

    // Every one that comes into the middle is a tick. Between two of them it rests a little on each, as a good dial does, and under a finger that stops it comes to rest right there.
    function count(h, r) { const n = Math.round(limit(r.pos, 0, last(r))); if (n === r.mid) return; r.mid = n; h.went = true; feel('tick'); if (r.more && last(r) - n < 12) r.more() }
    function frame(t) {
      const h = H; if (!h) return; const ms = limit(t - h.t, 1, 50), r = h[h.way]; h.t = t; if (r && h.run) { r.speed = Math.min(16, 3 + (t - h.ran)/1000*5); r.pos = limit(r.pos + h.run*r.speed*ms/1000, -.3, last(r) + .3); count(h, r) } else if (r && t - h.now[2] > 160) { h.rest = Math.min(1, h.rest + ms/240); r.fast = r.speed = 0 }
      for (const r of [h.x, h.y]) { const f = r.pos - r.mid, to = calm.matches ? r.mid : r.mid + Math.sign(f)*.5*(2*Math.min(.5, Math.abs(f)))**1.7*(1 - h.rest); r.shown = calm.matches ? to : r.shown + (to - r.shown)*(1 - Math.exp(-ms/60)) } h.open = calm.matches ? 1 : h.open + (1 - h.open)*(1 - Math.exp(-ms/75)); draw(h); requestAnimationFrame(frame) }

    const word = h => { const { x, y } = o.words(); says.textContent = h.went ? 'Let go to stay here' : +(localStorage.glided ?? 0) < 2 ? `Slide ${last(h.x) > 0 ? `sideways for ${x}, ` : ''}up or down for ${y}. Let go to search.` : 'Let go to search' }, turn = (h, way) => { h.way = way; h.run = 0; h.open = way === 'y' ? .5 : h.open; for (const r of [h.x, h.y]) r.pos = r.mid; box.dataset.way = way; word(h) };
    function clean() { clearTimeout(off); for (const r of [film, wheel, scale]) r.replaceChildren(); delete box.dataset.way; box.classList.remove('awake', 'lands') }
    function shut(ms = 200) { H = null; until = performance.now() + 200; box.classList.remove('awake'); clearTimeout(off); off = setTimeout(clean, ms) }
    // Its name goes up to where the name of what plays stands, and by then that one plays.
    function land(h, r) {
      const it = r.list[r.mid], way = h.way; r.shown = r.mid; h.open = 1; draw(h); const e = r.cards.get(r.mid), b = e.querySelector('b'), line = document.createRange(); line.selectNodeContents(b); const a = line.getBoundingClientRect(), to = o.to().getBoundingClientRect(); feel('land'); shut(320); box.classList.add('lands'); e.classList.add('this'); localStorage.glided = Math.min(9, +(localStorage.glided ?? 0) + 1);
      if (!calm.matches) { b.animate([{ transform: 'none', opacity: 1 }, { opacity: .9, offset: .5 }, { transform: `translate(${px(to.x - a.x)}, ${px(to.y - a.y + 8)})`, opacity: 0 }], { duration: 300, easing: SOFT, fill: 'forwards' }); for (const p of [e.firstChild, e.querySelector('small')]) p?.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-10px) scale(.96)', opacity: 0 }], { duration: 210, easing: 'ease-out', fill: 'forwards' }) } o.go(it, way, r.mid > r.from ? 1 : -1) }

    // It wakes under the hand and belongs to it until it lets go.
    function hold(x, y) {
      clean(); const r = box.getBoundingClientRect(), across = o.across(), high = limit(r.height - 142, 70, 118), w = Math.round(high*16/9), t = performance.now(), h = H = { x: reel(film, across), y: reel(wheel, o.column()), way: '', went: false, run: 0, ran: 0, rest: 0, open: calm.matches ? 1 : .35, t, pitch: w + 14, far: Math.ceil(r.height/2/ROW) + 1, from: [x, y], now: [x, y, t] };
      box.style.setProperty('--w', w + 'px'); box.classList.toggle('low', r.height < 200); if (across.scale) { scale.innerHTML = across.scale.svg; const had = make('u', 'had'), [at, wide] = across.scale.at(across.at); had.style.left = at + '%'; had.style.width = wide + '%'; scale.append(had, make('u')) } turn(h, ''); box.classList.add('awake'); draw(h); requestAnimationFrame(frame);
      const shine = (x, y) => glow.style.transform = `translate(${px(x - r.x)}, ${px(y - r.y)})`; shine(x, y);
      return {
        move(x, y) {
          if (H !== h) return; const t = performance.now(), [x0, y0] = h.from, [lx, ly, lt] = h.now; shine(x, y); if (!h.way) { if (Math.hypot(x - x0, y - y0) < (h.went ? 22 : 10)) return; h.now = [x, y, t]; return turn(h, Math.abs(x - x0) > Math.abs(y - y0) ? 'x' : 'y') }
          const flat = h.way === 'x', me = h[h.way], by = flat ? lx - x : ly - y, quick = Math.abs(by)/Math.max(6, t - lt); h.now = [x, y, t]; h.rest = Math.max(0, h.rest - Math.abs(by)/8); me.fast = ((me.fast ?? 0) + quick)/2; const gain = 1 + limit((me.fast - .35)*3, 0, 4.5); me.pos = limit(me.pos + by/WAY[h.way]*gain, -.3, last(me) + .3); me.speed = me.fast*1000/WAY[h.way]*gain; count(h, me);
          const run = flat ? (x < r.left + EDGE && x < x0 - 10 ? 1 : x > r.right - EDGE && x > x0 + 10 ? -1 : 0) : (y < r.top + EDGE && y < y0 - 10 ? 1 : y > innerHeight - EDGE && y > y0 + 10 ? -1 : 0); if (run !== h.run) { h.run = run; h.ran = t }
          // Back where the hand began, both ways are open again.
          if (me.mid === me.from && Math.hypot(x - x0, y - y0) < 14) turn(h, '') },
        drop() { if (H !== h) return; const me = h[h.way]; if (me && me.mid !== me.from) return land(h, me); shut(); if (!h.way && !h.went) setTimeout(o.still, 40) },
        stay() { if (H === h) shut() } } }
    return { hold, isOpen: () => !!H || performance.now() < until } }

  return { on };
})();
