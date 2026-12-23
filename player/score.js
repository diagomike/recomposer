/* Turns a voice and one of your songs into a line for the mixer.
   Under the voice: the song without its singer, low. On the last words it falls away. A breath of nothing. Then the song itself, at the second
   it lands. Levels come from what YouTube measured for every video, so a quiet hall and a loud studio sit at the same height. */
const LEAD = 2.6, GAP = .9, BREATH = .3;
const E = { songs: {}, voices: [], media: {} };

const loud = src => Math.min(-14, E.media[src]?.lkfs ?? -16);          // YouTube turns loud videos down to -14 and leaves quiet ones alone
const set = (src, want) => Math.min(1, db(want - loud(src)));
const level = src => Math.min(loud(src), -20);                         // where a voice ends up: -20, or as loud as it gets
const smooth = (x, a, b) => { x = clamp((x - a)/(b - a), 0, 1); return x*x*(3 - 2*x) };

// Cuts that touch play as one piece. at: where each piece starts, counted from the first word.
function pieces(cuts) { const out = []; let at = 0; for (const c of cuts) { const p = out.at(-1); if (p && p.src === c.src && Math.abs(p.b - c.a) < .06) p.b = c.b; else { if (p) at += GAP; out.push({ src: c.src, a: c.a, b: c.b, at }) } if (c.hit) out.hit = at; at += c.b - c.a } out.len = at; return out }
const roomOf = (song, land) => song.bed ? land.bed ?? land.a : land.a;    // how much music there is before the landing

function score(v, on, mix = 0) {
  const song = E.songs[on.song];
  if (!v) { const land = song.only[0], s = { kind: 'song', src: song.src, a: land.a, at: 0, to: land.b - land.a, tail: 1.8, fade: 1.6 }; return { on, song, mix, spans: [s], shot: () => s, gain: () => set(song.src, -15), len: s.to, land: 0, hit: 0 } }
  const land = song.lands[on.land], ps = pieces(v.cuts), total = ps.len + BREATH, lead = clamp(roomOf(song, land) - total, 1.2, LEAD);
  return compose({ v, on, song, land, mix, talk: ps.map(p => ({ kind: 'voice', src: p.src, a: p.a, at: lead + p.at, to: lead + p.at + p.b - p.a, hold: GAP + .2, crop: v.crop })), hit: lead + ps.hit, drop: lead + total, see: v.see, show: (on === v.on[0] && v.show) || song.film }) }

function compose({ v, take, on, song, land, mix, talk, hit, drop, see, show }) {
  const lead = talk[0].at, room = roomOf(song, land), late = Math.max(0, drop - room), len = drop + land.b - land.a, tail = lead + .4, own = !song.bed;
  const line = { v, take, on, song, mix, own, spans: [], shots: [], len, land: drop, hit }, { spans, shots } = line;
  const music = own ? { kind: 'song', src: song.src, a: Math.max(0, room - drop), at: late, to: len, tail, fade: 1.6 } : { kind: 'song', src: song.src, a: land.a, at: drop, to: len, tail, fade: 1.6 };
  if (!own) spans.push({ kind: 'bed', src: song.bed, a: Math.max(0, room - drop), at: late, to: drop - .05 }); spans.push(...talk, music);
  const film = (x, at, to, more) => { const s = { kind: 'see', src: E.songs[x.song].src, a: x.a, at, to, ...more }; spans.push(s); return s }, after = show ? film(show, drop, len, { tail }) : music;

  // the picture: their face, then what the words are about, their face again for the line, then the song
  if (!own) talk.at(-1).needs = [...new Set([music, after])];      // the last words wait for these
  const face = t => talk.findLast(s => s.at <= t + .05) ?? talk[0], away = lead + Math.min(6.5, (hit - lead)*.42);
  shots.push({ at: 0, s: 'tail' }, ...talk.map(s => ({ at: s.at - .1, s })), { at: drop, s: after });
  const under = hit - away < 3 ? null : see ? film(see, away, Math.min(hit, away + 12), { hold: drop - Math.min(hit, away + 12) }) : own && !song.film ? music : null;
  if (under) { const back = under === music ? hit : under.to; line.shots = shots.filter(x => x.at <= away || x.at >= back - .5).concat({ at: away, s: under }, { at: back - .1, s: face(back) }) }
  line.shots.sort((x, y) => x.at - y.at);
  line.shot = (t, n, from = 0) => { if (from && t < hit - .1 && from > away) return n ? 'tail' : face(t); const x = line.shots.findLast(x => t >= x.at - 1e-6); return x?.s === 'tail' ? (n ? 'tail' : null) : x?.s ?? null };

  // levels, in decibels around the voice
  const at = talk.reduce((n, s) => n + level(s.src), 0)/talk.length, full = at + 5 + .4*(-20 - at), open = at - 3, low = at - (own ? 12 : 10.5);
  line.gain = (i, t, lull = 0) => { const s = i.s, mix = line.mix, m = mix < 0 ? (1 + mix)**2 : 1; if (s.kind === 'see') return 0; if (s.kind === 'voice') return set(s.src, -20)*(mix > 0 ? (1 - mix)**2 : 1);
    const talking = Math.max(...talk.map(p => smooth(t, p.at - .7, p.at + .1)*(1 - smooth(t, p.to + .1, p.to + .9))))*(mix > 0 ? 1 - mix : 1)*(1 - lull);
    if (t >= drop - .02) return m*set(s.src, full - 9*talking*(t > drop + 1 ? 1 : 0));
    return m*set(s.src, open + (low - open)*talking - (mix > .6 ? 0 : 4*smooth(t, hit, drop - .5)))*(own ? 1 : 1 - smooth(t, drop - .6, drop - .2))*(late || !i.r.n ? smooth(t, s.at - .1, s.at + 1.6) : 1) };
  return line }
