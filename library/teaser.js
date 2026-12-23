/* A cut as a short film without its picture or its sound: the replay graph runs back to the second, the line stands there word by word, and the light runs
   out from it over the whole talk. Who said it, where, and over which song is in the picture, and so is the way back here. */
{
  const INK = '#f6f4f1', GROUND = '#0b0a0a', ink = a => `rgba(246,244,241,${a})`, rose = a => `rgba(255,95,126,${a})`, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = x => 1 - (1 - clamp(x))**3, both = x => (x = clamp(x)) < .5 ? 4*x**3 : 1 - (-2*x + 2)**3/2, mix = (a, b, k) => a + (b - a)*k;
  const FONT = '"Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, sans-serif', clock = t => { const s = Math.floor(t), h = Math.floor(s/3600), r = `${String(Math.floor(s/60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`; return h ? `${h}:${r}` : r }, long = s => s >= 5700 ? `${Math.round(s/3600)} hours` : s >= 90 ? `${Math.round(s/60)} minutes` : `${Math.round(s)} seconds`, big = t => t && t[0].toUpperCase() + t.slice(1);
  // Phone and desktop: the ground line of the graph, how high it goes, and where the words above and the names below it stand
  const SHAPES = { phone: { W: 1080, H: 1920, pad: 72, base: 1180, tall: 330, head: 190, small: 42, need: 58, line: 122, text: 762, foot: 1270, step: 62 }, desktop: { W: 1920, H: 1080, pad: 110, base: 850, tall: 280, head: 124, small: 38, need: 60, line: 138, text: 492, foot: 922, step: 56 } };

  window.teaser = (d, shape) => {
    const L = SHAPES[shape], { W, H } = L, song = d.kind === 'song', b = song ? Math.min(d.b, d.a + 4.6) : d.b;
    // What stands there: the last words of the hit from the one you choose. A song has only its name, never its words.
    const words = !song && d.words.length ? d.words : song ? [[d.title, d.a]] : d.title.split(' ').map((w, i, all) => [w, d.a + (d.b - d.a)*i/all.length]), first = words[0][1], span = Math.max(.8, b - first), slow = song ? 1 : clamp(3.2/span, 1, 1.8);
    const T = { still: .5, back: 2.7, open: 3.5, out: 1.3 }; T.first = T.open + .25; T.land = T.first + (words.at(-1)[1] - first)*slow + (song ? .1 : .55); T.end = T.land + 5.2;
    const heat = [...d.curve ?? ''].map(c => parseInt(c, 36)/35), v = heat.length > 20 ? heat : Array(100).fill(.3), sorted = [...v].sort((a, b) => a - b), low = sorted[Math.floor(v.length*.05)], top = sorted[Math.floor(v.length*.96)], height = x => .1 + .9*clamp((x - low)/(top - low || 1))**.8;
    const high = t => { const k = clamp(t/d.dur*v.length - .5, 0, v.length - 1), i = Math.floor(k), f = k - i; return height(mix(v[i], v[Math.min(v.length - 1, i + 1)], f*f*(3 - 2*f))) };
    const wide0 = span*1.36, left0 = first - span*.13, home = d.dur*.965, name = song ? d.by : d.who, need = d.need || (song ? 'The second it opens up.' : `One line out of ${long(d.dur)}.`), head = song || d.need ? `${long(d.dur)} of ${name}` : name;
    let set;      // the line in as large a type as fits, broken where it has to be

    return { ...L, seconds: T.end, still: T.land + 2.2, draw(x, t) {
      const font = (w, s) => { x.font = `${w} ${s}px ${FONT}`; x.letterSpacing = `${-s*.018}px` }, wideOf = (s, w, size) => { font(w, size); return x.measureText(s).width }, rowsOf = (list, w, size, room) => { font(w, size); const gap = x.measureText(' ').width, rows = [[]]; let px = 0; for (const s of list) { const n = x.measureText(s).width; if (px && px + n > room) { rows.push([]); px = 0 } rows.at(-1).push([s, px]); px += n + gap } return rows };
      // As few lines as fit, and those as long as each other, so that no word is left alone on the last one.
      const even = (list, w, size) => { const room = W - 2*L.pad, n = rowsOf(list, w, size, room).length; let low = room/3, high = room; for (let i = 0; i < 9; i++) { const mid = (low + high)/2; rowsOf(list, w, size, mid).length > n ? low = mid : high = mid } return rowsOf(list, w, size, high) };
      // Names can be long. They get smaller first, and then an end.
      const say = (s, X, Y, a, w = 400, size = L.small, side = 'left', room = W - 2*L.pad) => { if (a <= 0 || !s) return; let n = size; while (n > size*.74 && wideOf(s, w, n) > room) n -= 1; if (wideOf(s, w, n) > room) { while (s.length > 4 && wideOf(s + '…', w, n) > room) s = s.slice(0, -1).trimEnd(); s += '…' } x.textAlign = side; x.fillStyle = ink(a); x.fillText(s, X, Y) };
      if (!set) { let size = L.line*(song ? 1.25 : 1), rows; const list = words.map(([w], i) => i ? w : big(w)), split = song ? list[0].split(' ') : list; do rows = rowsOf(split, 600, size, W - 2*L.pad); while (((rows.length - .25)*size*1.1 > L.text - L.head - 58 || rows.some(r => r.length === 1 && wideOf(r[0][0], 600, size) > W - 2*L.pad)) && (size -= 4) > 40); set = { size, rows: even(split, 600, size) }; let n = L.need, about; do about = rowsOf(need.split(' '), 400, n, W - 2*L.pad); while (about.length > 4 && (n -= 2) > 34); set.about = even(need.split(' '), 400, n); set.small = n }
      x.fillStyle = GROUND; x.fillRect(0, 0, W, H);
      // Where the needle stands, and how much of the talk is in sight
      const gone = t > T.land, zoom = both((t - T.back)/(T.open - T.back))*(1 - both((t - T.land - .15)/T.out)), heard = clamp((t - T.first)/slow + first, first - .1, b); let at = t < T.back ? mix(home, first - .1, both((t - T.still)/(T.back - T.still))) : gone ? b : heard; if (t > T.end - .9) at = mix(b, home, both((t - T.end + .9)/.9));
      const wide = Math.exp(mix(Math.log(d.dur), Math.log(wide0), zoom)), left = mix(0, left0, 1 - (wide - wide0)/(d.dur - wide0)), X = s => (s - left)/wide*W, back = both(t - T.end + 1), since = gone ? t - T.land : 0, wave = since*W*.85, x0 = X((first + b)/2);
      // The hill. After the last word light runs out from there. Close up the ground lifts, so that the words have something to fill where the graph is flat.
      const lift = .36*zoom, y = s => L.base - (lift + (1 - lift)*high(s))*L.tall*(1 + .06*Math.exp(-since*4)*(gone ? 1 : 0)); x.save(); x.beginPath(); x.moveTo(0, L.base); for (let px = 0; px <= W; px += 3) x.lineTo(px, y(left + px/W*wide)); x.lineTo(W, L.base); x.closePath(); x.clip();
      const g = x.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 48; i++) { const o = Math.abs(i/48*W - x0), k = gone ? clamp((wave - o)/160)*Math.exp(-Math.max(0, wave - o)/520) : 0; g.addColorStop(i/48, ink(.15 + .6*k*(1 - back))) } x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const [a, e] of [...d.hits].sort((p, q) => (p[0] === d.a) - (q[0] === d.a))) {
        const mine = a === d.a, l = X(a), w = Math.max(mine ? 9 : 5, (e - a)/wide*W), near = clamp(1 - Math.abs(at - a)/(d.dur*.012)), lit = gone ? clamp((wave - Math.abs(l - x0))/60)*(1 - back) : 0; if (l > W || l + w < 0) continue; if (!mine) { x.fillStyle = ink(mix(.34 + .4*near, 1, lit)*(1 - zoom)); x.fillRect(l, 0, w, H); continue }
        const seen = both(zoom*1.4 - .3); x.fillStyle = rose(mix(.55, 1, clamp((t - T.back + .35)/.35)*(1 - back))*(1 - seen)); x.fillRect(l, 0, w, H); if (seen <= 0) continue;
        words.forEach(([, s], i) => { const p = X(s), q = X(words[i + 1]?.[1] ?? b) - 5*seen, k = gone ? 1 : clamp((at - s)/((words[i + 1]?.[1] ?? b) - s)); x.fillStyle = ink(.2*seen); x.fillRect(p, 0, q - p, H); x.fillStyle = rose(seen); x.fillRect(p, 0, (q - p)*k, H) }) } x.restore();
      x.fillStyle = INK; x.fillRect(X(at) - 2, L.base - L.tall - 10, 4, L.tall + 10);
      // Above it: how long it is, what somebody has to know, then the line
      const top = Math.max(1 - both((t - T.back - .1)/.4), both((t - T.end + .8)/.7)), time = clock(at), side = wideOf('0:00:00', 400, L.small*1.12); say(head, L.pad, L.head, 1, 600, L.small*1.12, 'left', W - 2*L.pad - side - 40); say(time, W - L.pad, L.head, .7, 400, L.small*1.12, 'right');
      set.about.forEach((r, i) => say(r.map(w => w[0]).join(' '), L.pad, L.text - (set.about.length - 1 - i)*set.small*1.32, .95*top, 400, set.small));
      let i = 0; const leaves = 1 - both((t - T.end + 1.1)/.4); set.rows.forEach((r, n) => { for (const [w, px] of r) { const k = out((t - T.first - (words[song ? 0 : i][1] - first)*slow)/.16)*leaves; i++; if (k <= 0) continue; font(600, set.size); x.textAlign = 'left'; x.fillStyle = ink(k); x.fillText(w, L.pad + px, L.text - (set.rows.length - 1 - n)*set.size*1.1) } });
      // Below it: everybody who is in it, and the way back
      if (!gone) return; const f = both((since - .7)/.6)*leaves, from = song || d.who === d.by ? `${d.by}, ${clock(d.a)}` : `${d.who} on ${d.by}, ${clock(d.a)}`, over = d.over ? `over ${d.over.title} by ${d.over.by}` : '';
      if (shape === 'phone') { say(from, L.pad, L.foot, .72*f); say(over, L.pad, L.foot + L.step, .72*f); const y = L.foot + L.step*(over ? 2.75 : 1.75); say('Make your own', L.pad, y, f, 600, L.small*1.15); say(d.site, L.pad, y + L.step*1.05, f, 600, L.small*1.15) }
      else { const half = (W - 2*L.pad)*.56; say(from, L.pad, L.foot, .72*f, 400, L.small, 'left', half); say(over, L.pad, L.foot + L.step, .72*f, 400, L.small, 'left', half); say('Make your own', W - L.pad, L.foot, f, 600, L.small, 'right', half*.76); say(d.site, W - L.pad, L.foot + L.step, f, 600, L.small, 'right', half*.76) }
    } } };
}
