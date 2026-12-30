// What you want from Claude, and the account that carries it from one device to the next.

// On the website: here when Claude can come in by itself, away when only the app on a computer of theirs can, no when nothing is connected yet.
const CLAUDE = document.documentElement.dataset.claude, letIn = () => (inFlow ? parent : window).location.href = '/account#claude';

// ---------- asking ----------
// On your computer Claude opens with your words in its box. On the website they are kept, and Claude does them as soon as it looks in there.
async function askClaude(text, about) {
  if (!text.trim()) return;
  try {
    const r = await post('/api/ask', { text, ...about });
    if (!SITE) { location.href = r.link; return say('Claude opens with your words in it. Press Enter there.', 'Copy them instead', () => navigator.clipboard.writeText(r.text).then(() => say('Copied. Paste it into Claude.'))) }
    if ($('#q').value.trim() === text.trim()) { $('#q').value = ''; $('#q').dispatchEvent(new Event('input')) } Wish.until = Date.now() + 900000; news(); r.claude ? say('Kept for Claude.', 'Open Claude now', () => window.open(r.link, '_blank', 'noopener')) : r.claude === 0 ? say('Kept for Claude on your computer.', 'Do it from here', letIn) : say('Kept. Claude does it once it is connected.', 'Connect Claude', letIn)
  } catch (e) { trouble(e) } }
// Claude's answers on top, then what is still open. seen are the answers this page has said out loud already.
const Wish = { until: 0, seen: null }, lately = a => Date.now() - Date.parse(a.at + 'Z') < 900000;
function wishes() {
  const { asks, answers } = L.data, box = $('#asked'), act = (text, f) => { const b = el('button', '', text); b.onclick = f; return b }, about = a => a.about?.title ? `“${a.about.title}”, ${a.about.who}` : a.part ? `In ${a.part}` : '', line = (cls, text, under, ...does) => { const p = el('p', cls), t = el('span', '', text); if (under) t.append(el('small', '', under)); p.append(t, ...does); return p };
  const mine = v => post('/api/mine', v).then(news).catch(trouble), play = a => { post('/api/mine', { do: 'read', id: a.id }).catch(() => {}); flow({ keys: a.keys.join(','), at: a.keys[0] }) };
  box.replaceChildren(...[...answers].reverse().map(a => line('done', a.said, `You asked: ${a.text}`, ...(a.keys.length ? [act('Play it', () => play(a))] : []), act('Fine', () => mine({ do: 'read', id: a.id })))),
    ...[...asks].reverse().map(a => line('', a.text, about(a), act('Take back', () => post('/api/asked', { id: a.id }).then(news).catch(trouble).then(() => say('Taken back.', 'Ask it again', () => mine({ do: 'ask', id: a.id, text: a.text, src: a.src, key: a.key, place: a.place }))))))); box.hidden = !box.children.length;
  if (asks.length) { const it = asks.length === 1 ? 'it' : 'them', these = asks.length === 1 ? 'this' : 'these', p = el('p', 'how'); p.append(el('span', '', !SITE ? `Claude has not done ${it} yet.` : CLAUDE === 'here' ? `Claude does ${these} as soon as you open it.` : CLAUDE === 'away' ? `Claude does ${these} when you open it on your computer and say “Do what I asked for in Recomposer”.` : `Claude does ${these} once it is connected.`), act(!SITE ? `Let Claude do ${it}` : CLAUDE === 'here' ? 'Open Claude' : CLAUDE === 'away' ? 'Do it from here' : 'Connect Claude', async () => { if (SITE && CLAUDE !== 'here') return letIn(); const w = SITE && window.open('', '_blank'); try { const r = await post('/api/ask', { waiting: true }); if (w) { w.opener = null; w.location = r.link; Wish.until = Date.now() + 900000 } else { location.href = r.link; say('Claude opens with the words in it. Press Enter there.') } } catch (e) { w?.close(); trouble(e) } })); box.append(p) }
  // One that came in while you look at something else
  const fresh = Wish.seen && answers.find(a => !Wish.seen.has(a.id)); Wish.seen = new Set(answers.map(a => a.id)); if (fresh && $('#list').hidden) say(fresh.said, fresh.keys.length ? 'Play it' : 'Fine', () => fresh.keys.length ? play(fresh) : mine({ do: 'read', id: fresh.id })) }

// ---------- the account ----------
// In the app on your computer: is it connected, does everything get there, and the way in. The website has its own page for this.
async function account() {
  const a = await get('/api/account').catch(() => null), box = $('#account'); if (!a?.site) return; let b = $('#list > header .account'); if (!b) { b = el('button', 'account'); $('#list > header').append(b) }
  b.textContent = !a.in ? 'Connect your account' : a.wrong ? 'Account needs a look' : 'Account'; if (a.said) say(a.said);
  b.onclick = async () => {
    const d = await get('/api/account').catch(() => a), does = el('div', 'does'), act = (text, f, cls = '') => { const x = el('button', cls, text); x.onclick = f; does.append(x); return x }, ago = d.at ? Math.round((Date.now() - d.at)/60000) : 0;
    if (d.in) {
      box.replaceChildren(el('h2', '', `Connected to ${d.name}`), el('p', '', d.wrong || (d.waits ? 'Something from here is still on its way there.' : 'Everything is the same there and here.')), el('p', 'hint', `Since ${new Date(d.since + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long' })}, last looked ${ago < 1 ? 'just now' : ago < 90 ? `${ago} min ago` : 'some hours ago'}. What you ask Claude for there reaches it here.`), does);
      act('Open my account', () => { box.close(); window.open(`${d.site}/account`, '_blank', 'noopener') }, 'main'); act('Disconnect', async e => { e.target.disabled = true; await post('/api/disconnect').then(() => { box.close(); say('Disconnected. Everything stays here, and in your account.'); account() }, trouble) })
    } else {
      box.replaceChildren(el('h2', '', 'Have it on every device'), el('p', '', `Connect this computer to your account on ${d.name}. Your songs, hits and marks are on your phone then too, and what you ask Claude for there, it does here.`), el('p', 'hint', 'What is saved here goes into the account: your set, what hit you, and what you come back to on YouTube. The words of talks and your own films stay on this computer.'), does);
      act('Connect', async e => { e.target.disabled = true; try { (inFlow ? parent : window).location.href = (await post('/api/connect')).to } catch (x) { e.target.disabled = false; box.close(); trouble(x) } }, 'main'); act('Not now', () => box.close()) }
    // What this device lets you feel and hear. On a phone it has a sheet of its own.
    if (window.Feel && !NARROW.matches) box.append(el('h3', '', 'Settings'), el('p', 'hint', 'For this device. Each one has its own.'), Feel.settings()); box.showModal() }; box.onclick = e => { if (e.target === box) box.close() } }
