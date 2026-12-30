// One press, two, or a long one: what both players and the library hand over to library/press.js, on a clock that is turned by hand.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test'; import vm from 'node:vm';
const file = f => fs.readFileSync(path.join(import.meta.dirname, '..', 'library', f), 'utf8');
class Thing extends EventTarget { style = { setProperty() {} }; classList = { add() {}, remove() {}, toggle() {} }; closest() { return null } append() {} remove() {} blur() {} setPointerCapture() {} getBoundingClientRect() { return { x: 100, y: 200, width: 56, height: 56 } } }

function page() {
  let now = 1000, jobs = []; const window = new Thing(), tick = ms => { const end = now + ms; for (;;) { const next = jobs.filter(j => j.at <= end).sort((a, b) => a.at - b.at)[0]; if (!next) break; now = next.at; jobs = jobs.filter(j => j !== next); next.f() } now = end };
  const all = { window, Ways: { make: () => new Thing() }, matchMedia: () => ({ matches: false }), navigator: {}, performance: { now: () => now }, document: { body: new Thing() }, addEventListener: window.addEventListener.bind(window), setTimeout: (f, ms = 0) => { const j = { at: now + ms, f }; jobs.push(j); return j }, clearTimeout: j => { jobs = jobs.filter(x => x !== j) }, DOMRect: class {}, Math, Infinity };
  vm.runInNewContext(file('press.js'), all); const said = [], el = new Thing(), up = { move: (x, y) => said.push(`move ${x} ${y}`), drop: () => said.push('drop'), stay: () => said.push('stay') };
  // The window hears of everything first, as in a browser
  const fire = (type, x, y, more = {}) => { const e = Object.assign(new Event(type, { cancelable: true }), { clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse', detail: 1, ...more }); window.dispatchEvent(e); el.dispatchEvent(e); return e };
  const press = (x, y, ms = 40) => { fire('pointerdown', x, y); tick(ms); fire('pointerup', x, y); return fire('click', x, y) }, on = o => window.Press.on(el, { tap: (x, y, two) => { said.push(two ? 'two' : 'one') }, hold: (x, y) => { said.push(`hold ${x} ${y}`); return up }, ...o });
  return { said, tick, fire, press, on, out: () => said.splice(0) };
}

test('one press is one, a second right after it makes two, and the third begins anew', () => {
  const p = page(); p.on(); assert.equal(p.press(10, 10).defaultPrevented, true); p.tick(200); p.press(12, 11); p.tick(200); p.press(12, 11); assert.deepEqual(p.out(), ['one', 'two', 'one']);
  p.tick(1000); p.press(10, 10); p.tick(400); p.press(10, 10); assert.deepEqual(p.out(), ['one', 'one'], 'too long between them'); p.tick(1000); p.press(10, 10); p.tick(100); p.press(200, 10); assert.deepEqual(p.out(), ['one', 'one'], 'somewhere else') });
test('whoever keeps holding has the collections under the hand, and letting go is no press', () => {
  const p = page(); p.on(); p.fire('pointerdown', 10, 10); p.tick(390); assert.deepEqual(p.out(), []); p.tick(20); p.fire('pointermove', 14, 80); p.fire('pointerup', 14, 80); const e = p.fire('click', 14, 80); assert.deepEqual(p.out(), ['hold 10 10', 'move 10 10', 'move 14 80', 'drop']); assert.equal(e.defaultPrevented, true); p.tick(500); p.press(10, 10); assert.deepEqual(p.out(), ['one'], 'the next one counts again') });
test('a hand that moves away means something else, on a button it opens at once', () => {
  const p = page(); p.on(); p.fire('pointerdown', 10, 10); p.tick(100); p.fire('pointermove', 10, 40); p.tick(900); p.fire('pointerup', 10, 40); assert.deepEqual(p.out(), []); const b = page(); b.on({ pull: true, at: () => [128, 228] }); b.fire('pointerdown', 130, 230); b.tick(60); b.fire('pointermove', 130, 200); assert.deepEqual(b.out(), ['hold 128 228', 'move 130 200'], 'from the middle of the button') });
test('what belongs to the page goes on to it, and what is not meant is left alone', () => {
  const p = page(); p.on({ tap: () => false }); assert.equal(p.press(10, 10).defaultPrevented, false); const q = page(); q.on({ ok: () => false }); q.fire('pointerdown', 10, 10); q.tick(900); q.fire('pointerup', 10, 10); assert.equal(q.fire('click', 10, 10).defaultPrevented, false); assert.deepEqual(q.out(), []); const r = page(); r.on(); r.fire('pointerdown', 10, 10, { button: 2 }); r.tick(900); assert.deepEqual(r.out(), [], 'the other button of a mouse holds nothing') });
test('what came up stays when the browser takes the finger away, and when somebody presses again', () => {
  const p = page(); p.on(); p.fire('pointerdown', 10, 10); p.tick(500); p.fire('pointercancel', 10, 10); assert.equal(p.out().at(-1), 'stay'); p.tick(1000); p.fire('pointerdown', 10, 10); p.tick(500); p.fire('pointerdown', 60, 10, { pointerId: 2, isPrimary: false }); assert.equal(p.out().at(-1), 'stay') });
test('two graphs can stand on one page, each with an outline of its own', () => {
  const all = { window: {}, hill: () => 'M0 30' }; vm.runInNewContext(file('row.js'), all); const row = { dur: 100, curve: '0z0z', parts: [{ key: 'one', a: 10, b: 20 }] }, a = all.window.Row.strip(row, () => false), b = all.window.Row.strip(row, () => false, 'scale'); assert.match(a, /id="hill"/); assert.match(b, /id="scale"/); assert.doesNotMatch(b, /(id="|#)hill/) });
test('a list of cuts knows which of them hit, and finds one by what it is about', () => {
  const all = { window: {} }; vm.runInNewContext(file('row.js'), all); const { Row } = all.window, hit = Row.hit(new Map([['one > tune 1', [0, 5]], ['two > tune 2', [0, 5]], [' > alone 1', [0, 9]]])); assert.deepEqual(['one', 'two', 'three', 'alone', 'tune'].map(key => hit({ key })), [true, true, false, true, false]);
  const parts = [{ key: 'one', title: 'The cat’s move', who: 'Ada', feel: 'calm', tags: ['chess'] }, { key: 'two', title: 'Nothing at all', who: 'Ben', feel: 'loss' }], in_ = words => Row.within({ parts }, words).map(p => p.key).join(); assert.deepEqual(['', 'cats', '#chess ada', 'ben calm'].map(in_), ['one,two', 'one', 'one', '']) });
