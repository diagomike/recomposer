/* What the library page is made of: small tools, the lines it says, and the graph. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
const BROKE = 'The connection broke off.', broke = () => { throw new Error(BROKE) }, answer = async r => { const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? (r.ok ? BROKE : 'That did not work. Try it once more.')); return j };
const get = u => fetch(u).then(answer, broke), post = (u, v = {}) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).then(answer, broke);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), clock = (t, fine) => { const k = fine ? Math.round(t*10) : Math.floor(t)*10, s = Math.floor(k/10), h = Math.floor(s/3600), m = Math.floor(s/60) % 60, r = String(s % 60).padStart(2, '0') + (fine ? '.' + k % 10 : ''); return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}` };
const long = s => s >= 3600 ? `${Math.floor(s/3600)} h ${Math.round(s % 3600/60)} min` : s >= 90 ? `${Math.round(s/60)} min` : `${Math.round(s)} s`, many = (n, one, more = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : more}`, big = t => t[0].toUpperCase() + t.slice(1);
const SITE = !!document.documentElement.dataset.site, PLAY = SITE ? 'Play it' : 'Play it in Flow', finger = matchMedia('(pointer: coarse)').matches;
const inFlow = parent !== window, before_ = (() => { try { const u = new URL(document.referrer); return u.origin === location.origin && !/^\/(library|video|account|connect|enter)/.test(u.pathname) } catch { return false } })();
const flow = q => { if (inFlow && !/^\/edits/.test(parent.location.pathname)) return parent.postMessage({ play: Object.fromEntries(Object.entries(q).filter(([, v]) => v)) }, location.origin); const u = (SITE && inFlow ? '/flow?' : '/?') + new URLSearchParams(Object.entries(q).filter(([, v]) => v)); (inFlow ? parent : window).location.href = u };
// How many steps into the library somebody is, so that the way back to what plays is one press from anywhere
const deeper = () => ({ n: (history.state?.n ?? 0) + (inFlow ? 0 : 1) });
// The page says by itself, without any of this, that it is taking a while. It stops once there is something to see.
const arrived = () => $('#say').classList.remove('late');
let sayT; function say(text, act, does) { const s = $('#say'); arrived(); s.replaceChildren(text); if (act) { const b = el('button', '', act); b.onclick = () => { s.classList.remove('on'); does() }; s.append(b) } s.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => s.classList.remove('on'), act ? 9000 : 4000) }
const trouble = e => say(e.message), stuck = e => { say(e.message, 'Load it again', () => location.reload()); clearTimeout(sayT) };

// A graph with its hits: [{ a, b, cls }] in seconds
const graph = (curve, dur, lit, least = .5) => `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path class="hill" d="${hill(curve)}"/><clipPath id="c${++graph.n}"><path d="${hill(curve)}"/></clipPath><g clip-path="url(#c${graph.n})">${lit.map(p => `<rect class="${p.cls}" x="${(p.a/dur*100).toFixed(2)}" width="${Math.max(least, (p.b - p.a)/dur*100).toFixed(2)}" height="30"${p.i == null ? '' : ` data-i="${p.i}"`}/>`).join('')}</g></svg>`; graph.n = 0;
// Letters alone, for comparing what is typed with what is there
const plain = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f#]/g, ''), hash = tags => tags.map(t => '#' + t).join(' ');
