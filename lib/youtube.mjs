// What YouTube tells anyone who opens a page: the replay graph, the words, how loud it is, the small previews.
// Never the video or the sound. Those only ever play in YouTube's own player.
import { ask, Offline, Rest, rest, Trouble } from './net.mjs';
import { readCut } from './set.mjs';
import { lines, sharpen, words } from './words.mjs';

const WEB = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'SOCS=CAI' };
const APP = { agent: 'com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip', client: { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 30, osName: 'Android', osVersion: '11', hl: 'en', gl: 'US' } };   // the only one that is handed the words
const SITE = { client: { clientName: 'WEB', clientVersion: '2.20261222.00.00', hl: 'en', gl: 'US' } };
export { Trouble };

export function videoId(link) {
  link = String(link).trim(); if (/^[\w-]{11}$/.test(link)) return link; const cut = readCut(link); if (cut) return cut.src;      // somebody shared a cut
  let u; try { u = new URL(link.includes('//') ? link : 'https://' + link) } catch { return null }
  const id = u.hostname === 'youtu.be' ? u.pathname.slice(1, 12) : /(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname) ? u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1] : null;
  return /^[\w-]{11}$/.test(id ?? '') ? id : null }
export function listId(link) { return String(link).match(/[?&]list=([\w-]+)/)?.[1] ?? (/^(PL|UU|OL|RD|FL)[\w-]{8,}$/.test(link) ? link : null) }

const post = async (what, body, head = WEB) => JSON.parse((await ask(`https://www.youtube.com/youtubei/v1/${what}?prettyPrint=false`, { method: 'POST', headers: { ...head, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).body.toString());

// A JSON object that stands inside a page
function inside(html, name) {
  const i = html.search(new RegExp(name + '\\s*=\\s*\\{')); if (i < 0) return null; const from = html.indexOf('{', i); let depth = 0, text = false;
  for (let k = from; k < html.length; k++) { const c = html[k]; if (text) { if (c === '\\') k++; else if (c === '"') text = false } else if (c === '"') text = true; else if (c === '{') depth++; else if (c === '}' && !--depth) return JSON.parse(html.slice(from, k + 1)) } return null }
export function* every(o, key) { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (k === key) yield v; yield* every(v, key) } }
const say = x => typeof x === 'string' ? x : x?.simpleText ?? x?.content ?? x?.runs?.map(r => r.text).join('') ?? '';
const secs = t => /^\d+(:\d+)+$/.test(t ?? '') ? t.split(':').reduce((s, x) => s*60 + +x, 0) : 0;
const count = t => { const m = String(t ?? '').replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/i); return m ? Math.round(m[1]*({ K: 1e3, M: 1e6, B: 1e9 }[m[2]?.toUpperCase()] ?? 1)) : 0 };

// The videos in any answer, whichever way YouTube wraps them this year
function videos(o) {
  const out = new Map(), add = v => v.id && v.title && !out.has(v.id) && out.set(v.id, v);
  for (const kind of ['videoRenderer', 'compactVideoRenderer', 'playlistVideoRenderer', 'playlistPanelVideoRenderer']) for (const v of every(o, kind)) add({ id: v.videoId, title: say(v.title), by: say(v.ownerText ?? v.shortBylineText ?? v.longBylineText), dur: secs(say(v.lengthText)), views: count(say(v.viewCountText ?? v.videoInfo?.runs?.[0]?.text)) });
  for (const v of every(o, 'lockupViewModel')) { if (!/VIDEO/.test(v.contentType ?? '')) continue; const m = v.metadata?.lockupMetadataViewModel, row = [...every(m?.metadata, 'metadataParts')].flat().map(p => say(p.text)), badge = [...every(v.contentImage, 'text')].map(say).find(t => /^\d+(:\d+)+$/.test(t)); add({ id: v.contentId, title: say(m?.title), by: row[0] ?? '', dur: secs(badge), views: count(row.find(t => /view/i.test(t))) }) }
  return [...out.values()] }

export async function search(query, n = 10) { return videos(await post('search', { context: SITE, query })).slice(0, n) }
// A title with its artist, the way a list of likes shows it, is enough to find the video again.
export async function named(text) {
  const split = t => [...new Set(t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' '))].filter(Boolean), want = split(text); if (!want.length) return null;
  const best = (await search(text, 10)).map(v => { const has = split(`${v.title} ${v.by}`); return { ...v, fit: Math.round(want.filter(w => has.includes(w)).length/want.length*10) } }).sort((a, b) => b.fit - a.fit || b.views - a.views)[0]; return best?.fit >= 7 ? best.id : null }
// A link, an id, or a title with its artist
export async function found(t) { t = String(t ?? '').trim(); const id = videoId(t); if (id) return id; if (!t || /^\S*[./:]\S*$/.test(t)) throw new Trouble(`"${t}" is not a link to a YouTube video.`); const v = await named(t); if (!v) throw new Trouble(`YouTube shows nothing that is called "${t}". Give its link, or its title with the artist.`); return v }
export async function list(id, n = 100) {
  const out = new Map(); let r = id.startsWith('RD') ? await post('next', { context: SITE, playlistId: id }) : await post('browse', { context: SITE, browseId: 'VL' + id });
  for (;;) { const seen = out.size; for (const v of videos(r)) out.set(v.id, v); const more = [...every(r, 'continuationCommand')].map(c => c.token).filter(Boolean).at(-1); if (out.size >= n || out.size === seen || !more || id.startsWith('RD')) return [...out.values()].slice(0, n); r = await post('browse', { context: SITE, continuation: more }) } }

// The page of a video, and what stands on it for everybody
async function page(id) {
  const html = (await ask(`https://www.youtube.com/watch?v=${id}&hl=en&gl=US`, { headers: WEB })).body.toString(), player = inside(html, 'ytInitialPlayerResponse'), d = player?.videoDetails, why = say(player?.playabilityStatus?.reason);
  if (/not a bot/i.test(why)) throw rest(); if (!d) throw new Trouble(why ? `YouTube says about ${id}: ${why}` : `YouTube has no video ${id}.`);
  const loud = html.match(/"trackAbsoluteLoudnessLkfs":(-?[\d.]+)/) ?? html.match(/"perceptualLoudnessDb":(-?[\d.]+)/);
  return { html, player, plain: { id, title: d.title, by: d.author, dur: +d.lengthSeconds, views: +d.viewCount || 0, music: player.microformat?.playerMicroformatRenderer?.category === 'Music', embeds: player.playabilityStatus?.playableInEmbed !== false, loud: loud ? Math.round(loud[1]*10)/10 : null, notice: /"paidContentOverlayRenderer"/.test(html) ? 23 : 0 } } }       // YouTube writes over a paid promotion for that long
const small = id => post('player', { context: { client: APP.client }, videoId: id, contentCheckOk: true, racyCheckOk: true }, { 'User-Agent': APP.agent });
// Whether it plays outside YouTube: the address YouTube has for exactly that question.
export async function embeds(id) { try { return JSON.parse((await ask(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`)).body.toString()) } catch (e) { if (e instanceof Rest || e instanceof Offline) throw e; return null } }
// Its title and who made it, from the same address. That is all the website asks YouTube.
export async function titled(id) { const o = await embeds(id); if (!o) throw new Trouble('YouTube does not let this one play outside its own page. Take another upload of it.'); return { id, title: o.title, by: o.author_name, embeds: true, music: / - Topic$|VEVO$/.test(o.author_name) || /\b(official|lyrics?|music|audio)\b.*\b(video|audio)\b|\blyrics?\b/i.test(o.title) } }
export async function plain(id) {
  const p = await small(id), d = p.videoDetails, why = say(p.playabilityStatus?.reason), loud = p.playerConfig?.audioConfig?.trackAbsoluteLoudnessLkfs; if (/not a bot/i.test(why)) throw rest(); if (!d) throw new Trouble(why ? `YouTube says about ${id}: ${why}` : `YouTube has no video ${id}.`);
  return { id, title: d.title, by: d.author, dur: +d.lengthSeconds, views: +d.viewCount || 0, embeds: p.playabilityStatus?.status === 'OK' && p.playabilityStatus.playableInEmbed !== false, loud: loud == null ? null : Math.round(loud*10)/10, notice: 0 } }
const tracks = p => (p.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []).map(t => ({ lang: t.languageCode, auto: t.kind === 'asr', url: t.baseUrl.replace(/&fmt=\w+/, '') }));
// Everything about one video: 100 points of the replay graph, its loudness, where its previews are, what YouTube puts next to it.
// For a song the page is enough. Where its words are is asked only when they are needed, since every question less is a break less.
export async function video(id, kind) {
  const graph = data => [...every(data, 'macroMarkersListEntity')].map(e => e.markersList).find(m => m?.markerType === 'MARKER_TYPE_HEATMAP')?.markers ?? [];
  const { html, player, plain } = await page(id), data = inside(html, 'ytInitialData'); let heat = graph(data);
  if (!heat.length && plain.views > 5e5) heat = graph(inside((await page(id)).html, 'ytInitialData'));       // so many people watched it, so the graph was only left out this time
  const song = kind ? kind === 'song' : plain.music && plain.dur < 900, app = song && player.storyboards ? null : await small(id);
  const spec = (app?.storyboards ?? player.storyboards)?.playerStoryboardSpecRenderer?.spec, chapters = [...every(data, 'macroMarkersListItemRenderer')].map(c => [c.onTap?.watchEndpoint?.startTimeSeconds ?? 0, say(c.title)]).filter((c, i, all) => c[1] && all.findIndex(x => x[0] === c[0]) === i);
  return { ...plain,
    heat: heat.map(m => [Math.round(m.startMillis/100)/10, Math.round(m.intensityScoreNormalized*1000)/1000]), chapters, previews: spec ? previews(spec) : null, tracks: app && tracks(app),
    next: videos(data?.contents?.twoColumnWatchNextResults?.secondaryResults).slice(0, 12), got: new Date().toISOString().slice(0, 10) } }

// The previews are sheets of small pictures. address(n) is sheet n.
function previews(spec) { const [base, ...kinds] = spec.split('|'), [w, h, n, cols, rows, every, name, sign] = kinds.at(-1).split('#'); return { w: +w, h: +h, n: +n, cols: +cols, rows: +rows, every: +every/1000, url: base.replace('$L', kinds.length - 1).replace('$N', name) + '&sigh=' + sign } }

// The words with their times. English first when there is a choice, or the language it is spoken in.
export async function spoken(v, want = 'en') {
  v.tracks ??= tracks(await small(v.id)); const own = v.tracks.filter(t => !t.auto), auto = v.tracks.filter(t => t.auto), pick = own.find(t => t.lang.startsWith(want)) ?? auto.find(t => t.lang.startsWith(want)) ?? auto[0] ?? own[0]; if (!pick) return { kind: 'none', lines: [] };
  const hear = async t => { const r = (await ask(t.url + '&fmt=json3', { headers: { 'User-Agent': APP.agent } })).body.toString(); if (!r) throw new Trouble(`${v.id}: YouTube did not hand over the words just now.`); return words(JSON.parse(r)) };
  const ear = pick.auto ? null : auto.find(t => t.lang.split('-')[0] === pick.lang.split('-')[0]), [ws, heard] = await Promise.all([hear(pick), ear ? hear(ear).catch(() => null) : null]), sharp = heard ? sharpen(ws, heard) : ws;
  return { kind: pick.auto ? 'automatic' : 'written', timed: pick.auto || sharp !== ws, lang: pick.lang, lines: lines(sharp) } }
