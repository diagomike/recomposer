/* What the hand feels and the ear hears: a light tick at every stop, something firmer when one lands, and two beats for the heart. Android lets a page shake the phone
   a little, an iPhone does not. The sounds are made right here, very softly, so there is no file for them. What somebody wants of it is kept on this device.
   Nothing needs this file: without it everything works the same, only without a word from the phone. */
window.Feel = (() => {
  const finger = matchMedia('(any-pointer: coarse)').matches, can = finger && typeof navigator.vibrate === 'function', first = { buzz: 'light', sound: finger ? 'on' : 'off', hold: 'on' };
  const kept = () => { try { return JSON.parse(localStorage.feel ?? '{}') } catch { return {} } }, how = k => kept()[k] ?? first[k], set = (k, v) => localStorage.feel = JSON.stringify({ ...kept(), [k]: v });

  // ---------- to feel ----------
  // So many thousandths of a second, and between two beats a rest.
  const BUZZ = { tick: [9], hold: [13], land: [18], beat: [13, 80, 22] }, buzz = what => { const h = how('buzz'); if (can && h !== 'off') navigator.vibrate(h === 'strong' ? BUZZ[what].map((ms, i) => i % 2 ? ms : ms*2) : BUZZ[what]) };

  // ---------- to hear ----------
  // One stroke falls from one height to another and is gone. What makes them rests when nothing was heard for a while, because it costs power.
  let A = null, rests; function stroke(from, to, secs, loud, late = 0) {
    A ??= new (window.AudioContext ?? window.webkitAudioContext)(); if (A.state !== 'running') A.resume().catch(() => {}); clearTimeout(rests); rests = setTimeout(() => A.suspend(), 4000);
    const t = A.currentTime + .003 + late, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + secs); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + secs); o.connect(g).connect(A.destination); o.start(t); o.stop(t + secs + .02) }
  const SOUND = { tick: () => stroke(1500, 950, .03, .05), hold: () => stroke(310, 430, .1, .045), land: () => { stroke(640, 420, .12, .07); stroke(1280, 860, .05, .02) }, beat: () => { stroke(190, 72, .13, .2); stroke(165, 60, .18, .24, .17) } }, sound = what => { if (how('sound') === 'on') try { SOUND[what]() } catch { /* a browser without it */ } };

  // Somebody who hurries through a hundred hears and feels a purr, and not a wall.
  let last = 0; const does = what => () => { const t = performance.now(); if (what === 'tick' && t - last < 34) return; last = t; buzz(what); sound(what) };

  // ---------- what they want of it ----------
  const make = (tag, text) => { const e = document.createElement(tag); if (text != null) e.textContent = text; return e }, ON = [['off', 'Off'], ['on', 'On']];
  const ROWS = [
    ...(finger ? [['buzz', 'Vibration', can ? 'A light tick at every stop, and two beats for the heart.' : 'This phone does not let a page do that.', can ? [['off', 'Off'], ['light', 'Light'], ['strong', 'Strong']] : []]] : []),
    ['sound', 'Sounds', finger ? 'The same to hear, very softly.' : 'Two soft beats for the heart.', ON],
    ...(finger ? [['hold', 'Hold the empty space', 'Below the picture: slide through chapters and videos, or let go to search.', ON]] : [])];
  // The rows of it, for the page or the sheet that has a place for them. What somebody chooses can be felt or heard at once.
  function settings() {
    const box = make('div'); box.className = 'feel'; box.append(...ROWS.map(([k, name, says, all]) => {
      const row = make('div'), of = make('div'); row.append(make('b', name), make('small', says)); if (!all.length) return row; of.setAttribute('role', 'radiogroup'); of.setAttribute('aria-label', name); const draw = () => [...of.children].forEach((b, i) => { const on = all[i][0] === how(k); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1 });
      of.append(...all.map(([v, text]) => { const b = make('button', text); b.type = 'button'; b.setAttribute('role', 'radio'); b.onclick = () => { set(k, v); draw(); if (k === 'buzz') buzz('beat'); if (k === 'sound') sound('beat') }; return b }));
      of.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = [...of.children].indexOf(document.activeElement), b = d && of.children[(i + d + all.length) % all.length]; if (!b) return; e.preventDefault(); e.stopPropagation(); b.click(); b.focus() }; draw(); row.append(of); return row })); if (!finger) box.append(make('p', 'On your phone there is more here: vibration, and what the empty space below the picture does.')); return box }

  return { how, set, settings, tick: does('tick'), hold: does('hold'), land: does('land'), beat: does('beat') };
})();
