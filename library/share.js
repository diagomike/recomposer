/* Sharing a cut: a short film drawn from its graph and its line, and the words that name everybody in it. The real picture and sound stay on YouTube. */
const Share = { d: null, film: null, shape: 'phone', from: 0, since: 0, busy: false, back: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
{
  const q = (s, r = document) => r.querySelector(s), box = q('#share'), canvas = q('#share canvas'), save = q('#share .main'), state = q('#share-state'), MOST = 20;
  // Where the line starts by itself: after a sentence or a pause, or with a word that opens one. Never after "the" or "to".
  const OPENS = new Set('but because if so why how what when and then there you i we they you’re i’m'.replaceAll('’', "'").split(' ')), HANGS = new Set('a an the to of your my his her our their is are was in on for with and or but if i you we he she they it that not no very really just'.split(' ')), WEAK = new Set('on in of with to into at by from against as than is are was were be been has have had do does did which who whom that up out it’s it him them me us'.replaceAll('’', "'").split(' ')), bare = w => w.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}']/gu, '');
  function start(words) {
    let best = [Math.max(0, words.length - MOST), -99]; words.forEach(([w, t], i) => { const left = words.length - i, prev = words[i - 1]; if (left > MOST || (left < 4 && words.length > 4)) return;
      const pause = prev ? t - prev[1] - .1 - .06*prev[0].length : 1, s = (!prev || /[.?!…]["”’]?$/.test(prev[0]) ? 6 : /[,;:]$/.test(prev[0]) ? 3 : 0) + Math.min(4, Math.max(0, pause)*3.5) + (WEAK.has(bare(w)) ? -2.4 : OPENS.has(bare(w)) ? 1.6 : 0) - (prev && HANGS.has(bare(prev[0])) ? 4 : 0) - Math.abs(left - 9)*.25 - Math.max(0, 7 - left)*.6; if (s > best[1]) best = [i, s] }); return best[0] }

  Share.start = start;

  // On the website the video goes into the downloads, or, on a phone, straight into whatever it is shared with.
  const ON = !!document.documentElement.dataset.site, TOUCH = ON && matchMedia('(pointer: coarse)').matches && !!navigator.canShare; q('#share-claude').hidden = ON;
  const give = async (blob, d, shape) => { const name = `${d.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'cut'}-${shape}.mp4`, file = new File([blob], name, { type: 'video/mp4' }), down = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'It is in your downloads.' }; if (!TOUCH || !navigator.canShare({ files: [file] })) return state.replaceChildren(down());
    const b = document.createElement('button'); b.textContent = 'Send it'; b.onclick = () => navigator.share({ files: [file], text: q('#share-text').value }).catch(e => { if (e.name !== 'AbortError') state.replaceChildren(down()) }); state.replaceChildren('It is ready. ', b) };
  const make = () => { const d = Share.d; Share.film = teaser({ ...d, words: d.words.slice(Share.from), need: q('#share-need').value.trim() }, Share.shape); canvas.width = Share.film.W/2; canvas.height = Share.film.H/2; box.dataset.shape = Share.shape; Share.since = performance.now(); if (!Share.busy) { save.textContent = 'Save the video'; state.replaceChildren(`${Math.round(Share.film.seconds)} seconds, without sound`) } };
  function draw() {
    const d = Share.d; q('#share-name').textContent = d.title; for (const b of box.querySelectorAll('[data-shape]')) { b.setAttribute('aria-pressed', b.dataset.shape === Share.shape); b.onclick = () => { Share.shape = b.dataset.shape; draw() } }
    const n = d.words.length; q('#share-how').hidden = q('#share-words').hidden = n < 5; q('#share-words').replaceChildren(...d.words.flatMap(([w], i) => { const b = document.createElement('button'); b.textContent = w; b.className = i < Share.from ? 'off' : ''; b.disabled = n - i > MOST || n - i < 2; b.onclick = () => { Share.from = i; draw() }; return [b, ' '] })); make() }

  window.share = async (key, back = false) => {
    try { Share.d = await get('/api/share?of=' + encodeURIComponent(key)) } catch (e) { return trouble(e) } const d = Share.d; stop(); Share.back = back; Share.from = start(d.words); q('#share-need').value = d.need; q('#share-text').value = d.text;
    q('#share-real').textContent = `With the real picture and sound: open it in the YouTube app, then Share, Remix, Cut, from ${d.remix.from} to ${d.remix.to}. The Short you make names the video by itself.`; const a = document.createElement('a'); a.href = d.remix.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'open it in the YouTube app'; const t = q('#share-real'), [x, y] = t.textContent.split('open it in the YouTube app'); t.replaceChildren(x, a, y);
    draw(); if (!box.open) { box.append(q('#say')); box.showModal(); q('#share .shapes [aria-pressed=true]').focus({ focusVisible: false }) } if (d.films.length) done(d.films.at(-1).file, 'You saved it before.'); tick() };
  const done = (file, text) => { const name = file.split(/[\\/]/).pop(), b = document.createElement('button'); b.textContent = 'Show it'; b.title = file; b.onclick = () => post('/api/film', { show: name }).catch(trouble); state.replaceChildren(text + ' ', b) };
  let turning = false; function tick() { if (!box.open) return turning = false; if (turning) return; turning = true; const step = ms => { if (!box.open) return turning = false; const f = Share.film, x = canvas.getContext('2d', { alpha: false }), t = Share.calm ? f.still : Math.max(0, ms - Share.since)/1000 % f.seconds; x.setTransform(.5, 0, 0, .5, 0, 0); f.draw(x, t); requestAnimationFrame(step) }; requestAnimationFrame(step) }
  canvas.onclick = () => { Share.calm = false; Share.since = performance.now() };

  save.onclick = async () => {
    if (Share.busy) return; Share.busy = true; const { d, shape, film: f } = Share; state.textContent = ''; save.classList.add('busy');
    try { const body = await film(f, p => save.textContent = `Making it, ${Math.round(p*100)} %`); if (ON) return await give(body, d, shape); const r = await fetch(`/api/film?of=${encodeURIComponent(d.key)}&shape=${shape}`, { method: 'POST', headers: { 'Content-Type': 'video/mp4' }, body }).then(answer); done(r.file, 'Saved.') } catch (e) { state.textContent = e.message } finally { Share.busy = false; save.classList.remove('busy'); save.textContent = 'Save the video' } };
  let later; q('#share-need').oninput = () => { clearTimeout(later); later = setTimeout(make, 350) };
  q('#share-copy').onclick = async e => { const t = q('#share-text'), b = e.currentTarget; try { await navigator.clipboard.writeText(t.value) } catch { t.select(); document.execCommand('copy') } b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy them', 2200) };
  q('#share-claude').onclick = () => { const { d, shape } = Share; box.close(); askClaude(`Post my cut “${d.title}” (${d.key}) for me. Ask me where, and show me the post before it goes out. ${shape === 'phone' ? 'Phone size.' : 'Desktop size.'}`, { src: d.src, key: d.key }) };
  q('#share .shut').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close() }; box.onclose = () => { document.body.append(q('#say')); if (Share.back) { Share.back = false; back() } };
}
