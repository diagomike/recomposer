// Where a song or a talk hits, from two things only: the replay graph and the words.
//
// The graph has 100 points. In a song one point is two or three seconds, in a long talk it is a minute or two.
// So the graph says where to look, and the words say where to cut.

const median = list => { const s = [...list].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0 };
const near = (list, x) => list.reduce((best, y) => (best === null || Math.abs(y - x) < Math.abs(best - x) ? y : best), null);

// The places people go back to. Everybody replays the beginning and fewer people reach the end, so a place counts by how
// much it stands out from what is around it.
export function places(v, n = 8) {
  const h = v.heat; if (!h || h.length < 20) return [];
  const step = v.dur/h.length, first = Math.max(2, Math.round(h.length*.03)), out = [];
  for (let i = first; i < h.length - 1; i++) {
    const x = h[i][1], higher = [i - 2, i - 1, i + 1, i + 2].some(k => k > 0 && k < h.length && h[k][1] > x); if (higher) continue;
    const around = median(h.slice(Math.max(first, i - 9), i + 10).map(p => p[1])), over = x - around; if (over < .035) continue;
    const half = around + over*.5; let a = i, b = i;
    while (a > first && h[a - 1][1] > half) a--; while (b < h.length - 1 && h[b + 1][1] > half) b++;
    if (out.some(p => p.a <= h[b][0] && p.b >= h[a][0])) continue;
    out.push({ a: +h[a][0].toFixed(1), b: +Math.min(v.dur, h[b][0] + step).toFixed(1), at: h[i][0], heat: x, over: +over.toFixed(3) });
  }
  return out.sort((x, y) => y.over*(.4 + y.heat) - x.over*(.4 + x.heat)).slice(0, n);
}

// The parts of a song that come back: a run of lines that is sung more than once. Only times leave this function, never words.
export function parts(lines) {
  const plain = t => t.toLowerCase().replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const sung = lines.map(l => ({ a: l.a, b: l.b, k: plain(l.t) })).filter(l => l.k), times = new Map();
  for (const l of sung) times.set(l.k, (times.get(l.k) ?? 0) + 1);
  const back = sung.map(l => times.get(l.k) > 1 && l.k.length > 5), again = [];
  for (let i = 0; i < sung.length; i++) {
    if (!back[i]) continue; let j = i, miss = 0;
    while (j + 1 < sung.length && sung[j + 1].a - sung[j].b < 7 && (back[j + 1] || ++miss < 2)) j++;
    while (!back[j]) j--;
    if (sung[j].b - sung[i].a > 5) again.push([sung[i].a, sung[j].b]);
    i = j;
  }
  return { starts: sung.map(l => l.a), again };
}

// The seconds of a song to land on, best first. People click two or three seconds before the part they want, and a line is
// written down as sung a moment after the music has opened. "sure" says whether a line was found or only the graph spoke.
export function landings(v, sung, n = 3) {
  const step = v.dur/100, same = sung && Math.abs((sung.dur || v.dur) - v.dur) < 4, starts = same ? sung.starts : [], again = same ? sung.again : [];
  // Many films of a song tell a story first. A place people go back to in there has no song under it yet, so it lands where the singing comes in.
  const opening = a => starts.length && a < starts[0] - 8 ? (again.map(c => c[0]).concat(starts[0]).sort((x, y) => x - y).find(t => t >= starts[0] - 1 && t - a < 30) ?? null) : null;
  const seen = places(v, n + 2).map(p => {
    const want = p.a + Math.min(3, step), from = p.a - 5, to = Math.max(p.at + step, p.a + 6), inside = list => list.filter(t => t >= from && t <= to);
    const chorus = near(inside(again.map(c => c[0])), want), line = near(inside(starts).filter(t => t >= p.a - 1.5), want), at = chorus ?? line ?? opening(p.a);
    const a = Math.max(0, at === null ? p.a + Math.min(1, step/2) : at - .3), part = again.find(c => c[0] <= a + 1 && c[1] > a + 8);
    let b = part ? part[1] + .6 : Math.max(p.b, a + 24); b = Math.min(v.dur - 1, Math.max(a + 18, Math.min(b, a + 50)));
    return { a: +a.toFixed(2), b: +b.toFixed(1), sure: at !== null, heat: p.heat, over: p.over };
  }).filter(x => x.b - x.a >= 10).filter((x, i, all) => all.findIndex(y => Math.abs(y.a - x.a) < 12) === i).slice(0, n); if (seen.length > 1) return seen;
  // Some songs have no graph, and one that everybody hears from end to end has no hills in it. Then it is the first part that
  // comes back, and the last time it does.
  const come = again.filter(c => c[0] > 12 && c[1] - c[0] >= 8 && c[0] < v.dur - 14), more = (come.length > 1 && come.at(-1)[0] - come[0][0] > 40 ? [come[0], come.at(-1)] : come.slice(0, 1)).map(c => { const a = Math.max(0, c[0] - .3); return { a: +a.toFixed(2), b: +Math.min(v.dur - 1, Math.max(a + 18, Math.min(c[1] + .6, a + 50))).toFixed(1), sure: true, heat: 0, over: 0 } });
  return [...seen, ...more.filter(m => seen.every(s => Math.abs(s.a - m.a) > 25))].slice(0, Math.min(n, 2));
}
