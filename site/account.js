const $ = s => document.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }, many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`, say = t => $('#say').textContent = t;
const post = (u, v = {}) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? 'That did not work. Try it once more.'); return j });
const day = t => new Date(t + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });

// ---------- letting something in ----------
if ($('#yes')) $('#yes').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Connecting…'; try { location.replace((await post('/connect', { query: location.search.slice(1) })).to) } catch (x) { say(x.message); e.target.disabled = false; e.target.textContent = 'Connect' } };

// ---------- the account ----------
if (document.body.dataset.page === 'account') {
  const show = async () => {
    const me = await fetch('/api/me').then(r => r.json()); if (!me.in) return location.replace('/enter?to=/account');
    const { songs, hits, struck, past } = me, bits = [songs && many(songs, 'place in your songs', 'places in your songs'), hits && many(hits, 'line from talks', 'lines from talks'), struck && `${struck} that hit you`].filter(Boolean); $('#has').textContent = (bits.length ? `${bits.join(', ')}.` : 'Nothing is saved yet. Press “This hits” on something you hear, or connect the app and let Claude look at what you love.') + (past ? ` Claude knows ${many(past.songs, 'song')} and ${many(past.talks, 'talk')} you come back to.` : '');
    $('#who').textContent = `Signed in with Google as ${me.email}, here since ${day(me.since)}.`; $('#address').textContent = location.origin + '/mcp';
    $('#keys').replaceChildren(...me.keys.map(k => { const li = el('li'), b = el('button', '', 'Disconnect'); b.onclick = async () => { await post('/api/take', { id: k.id }).catch(x => say(x.message)); show() }; li.append(el('b', '', k.app), el('span', '', k.last === k.since ? `since ${day(k.since)}` : `since ${day(k.since)}, last here ${day(k.last)}`), b); return li })); if (!me.keys.length) $('#keys').append(el('li', 'none', 'Nothing yet.')); $('#how').className = me.keys.length ? 'more' : ''; $('#how').open = !me.keys.length };
  show().catch(x => say(x.message)); const out = u => () => post(u).then(() => location.replace('/'), x => say(x.message)); $('#leave').onclick = out('/api/leave'); $('#everywhere').onclick = out('/api/everywhere'); $('#really').onclick = out('/api/forget'); $('#forget').onclick = () => { $('#sure').hidden = false; $('#keep').focus() }; $('#keep').onclick = () => { $('#sure').hidden = true; $('#forget').focus() } }
