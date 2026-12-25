// The field in which you look for a mood: from dark to bright, and from still to wild. The feeling of a cut says most about where it lies, and the categories it
// is in pull it a little to their side. That is said by words and not measured, so it is a way to find something, and no judgement of anybody's feeling.
const AT = {
  loss: [-.8, -.5], calm: [.2, -.9], beyond: [.1, -.1], love: [.6, -.3], joy: [.85, .45], alive: [.6, .9], fight: [-.35, .8],
  grief: [-.9, -.6], death: [-.7, -.6], loneliness: [-.8, -.6], lonely: [-.8, -.6], regret: [-.7, -.4], heartbreak: [-.8, 0], illness: [-.8, -.3], suffering: [-.8, 0], evil: [-.8, .5], hell: [-.8, .7], divorce: [-.7, 0], failure: [-.6, 0], fear: [-.6, .6], worry: [-.6, .4], anger: [-.6, .8], storm: [-.5, .8], doubt: [-.4, 0], slavery: [-.7, .3], war: [-.7, .8], comparison: [-.3, .1], 'being underestimated': [-.2, .8], 'growing old': [-.2, -.6],
  rest: [.3, -.9], sleep: [.2, -1], prayer: [.3, -.7], patience: [.2, -.7], acceptance: [.2, -.6], enough: [.3, -.6], silence: [0, -.9], faith: [.3, -.3], meaning: [.3, -.1], wonder: [.6, .3], miracles: [.5, .3], childhood: [.3, -.2], forgiveness: [.4, -.5], gratitude: [.8, -.4], kindness: [.8, -.3], mothers: [.5, -.4], family: [.6, -.2], marriage: [.6, -.1], friends: [.8, .1], children: [.7, .1], hope: [.8, .2], worth: [.5, .1], dreams: [.6, .5], purpose: [.5, .4], 'starting over': [.3, .4], 'late start': [.2, .4], work: [.1, .4], discipline: [.1, .7], courage: [.4, .8], dating: [.6, .4], dance: [.9, .9], party: [.9, .9], 'before a game': [.2, 1], night: [-.1, -.4], rain: [-.3, -.6],
};
export const WHERE = Object.fromEntries(['loss', 'calm', 'beyond', 'love', 'joy', 'alive', 'fight'].map(f => [f, AT[f]]));
// The field is seven wide and five high, so that a finger finds every part of it. The first column is the darkest, the first row the wildest.
export const WIDE = 7, HIGH = 5; const step = (x, n) => Math.max(0, Math.min(n - 1, Math.floor((x + 1)/2*n))), cells = new Map();
export const cellOf = ([x, y]) => [step(x, WIDE), step(-y, HIGH)];
export function cell(feel, tags = []) {
  const k = `${feel} ${tags.join()}`; let c = cells.get(k); if (c) return c; let n = 3, [x, y] = (AT[feel] ?? [0, 0]).map(v => v*3); for (const t of tags) if (AT[t]) { x += AT[t][0]; y += AT[t][1]; n++ }
  if (cells.size > 20000) cells.clear(); cells.set(k, c = cellOf([x/n, y/n])); return c }
// A part of the field in an address: mood=1-3,0-2 are the columns one to three and the rows nought to two.
export function region(text) { const m = /^(\d)(?:-(\d))?,(\d)(?:-(\d))?$/.exec(text ?? ''); if (!m) return null; const [a, b, c, d] = [m[1], m[2] ?? m[1], m[3], m[4] ?? m[3]].map(Number); return { x: [Math.min(a, b), Math.max(a, b)], y: [Math.min(c, d), Math.max(c, d)] } }
export const within = (r, [x, y]) => x >= r.x[0] && x <= r.x[1] && y >= r.y[0] && y <= r.y[1];
// The part somebody means who says it in words: dark and still, bright, wild
export function meant(text) { const has = w => new RegExp(`\\b${w}`, 'i').test(text ?? ''), x = has('dark') ? '0-2' : has('bright') ? '4-6' : '', y = has('wild') ? '0-1' : has('still') || has('quiet') ? '3-4' : ''; return x || y ? `${x || '0-6'},${y || '0-4'}` : null }
// What such a part is called, in words
export function called(r) { const x = (r.x[0] + r.x[1])/2/(WIDE - 1), y = (r.y[0] + r.y[1])/2/(HIGH - 1), a = x < .34 ? 'dark' : x > .66 ? 'bright' : '', b = y < .34 ? 'wild' : y > .66 ? 'still' : ''; return a && b ? `${a} and ${b}` : a || b || 'in between' }
