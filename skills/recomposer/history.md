# What they come back to

A like is one click. A history says what somebody plays again on eighteen different days, which talks they watch to the end, and which they begin and leave. Read it once, hand the songs and talks over with `history`, and every later conversation knows it too.

It is private. It shows only in a browser where they are signed in, and only reading is allowed: never clear, pause, like, subscribe or change anything. Songs, talks, interviews and films are what you take out of it. Everything else in there is theirs: do not mention it, do not write it down, do not draw conclusions from it.

## In the browser

Open `https://www.youtube.com/feed/history` in a tab of its own and leave that tab in front. A tab in the background reads ten times slower and may fall asleep. Then run this in the page:

```js
window.H = {
  all: [], wait: ms => new Promise(r => setTimeout(r, ms)), secs: t => t.split(':').reduce((s, n) => s*60 + +n, 0),
  take(leave = 0) {
    const days = [...document.querySelectorAll('ytd-item-section-renderer:not([data-done])')];
    for (const s of days.slice(0, days.length - leave)) {
      const day = s.querySelector('ytd-item-section-header-renderer')?.innerText.trim() ?? '';
      for (const e of s.querySelectorAll('yt-lockup-view-model, ytd-video-renderer')) {
        const l = e.innerText.split('\n').map(x => x.trim()).filter(Boolean), t = l.find(x => /^\d+(:\d\d)+$/.test(x)); if (!t) continue;
        const title = e.querySelector('h3')?.innerText.trim() || l[l.indexOf(t) + 1], bar = e.querySelector('[class*=WatchedProgressBarSegment], #progress');
        this.all.push({ id: e.querySelector('a[href*="/watch?v="]')?.href.match(/v=([\w-]{11})/)?.[1], day, title, by: l[l.indexOf(title) + 1] ?? '', dur: this.secs(t), seen: parseInt(bar?.style.width) || 0 });
      }
      s.dataset.done = 1; s.style.display = 'none';
    }
  },
  async more(seconds = 25) {
    const end = Date.now() + seconds*1000; let still = 0, n = 0;
    while (Date.now() < end && still < 25) {
      document.querySelector('ytd-continuation-item-renderer')?.scrollIntoView(); await this.wait(350); scrollBy(0, -200); await this.wait(100);
      const now = document.querySelectorAll('ytd-item-section-renderer').length; still = now === n ? still + 1 : 0; n = now; this.take(40);
    }
    if (still >= 25) this.take(); return { read: this.all.length, back: this.all.at(-1)?.day, end: still >= 25 };
  },
  key(x) {
    const words = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), bare = x.title.replace(/\s*[([|].*$/, '').replace(/\s(ft|feat)\.?\s.*$/i, '').replace(/\b(official|lyrics?|audio|music video|video|hd|4k)\b/gi, ' ');
    return [...new Set(words(/\s[-–—:]\s/.test(x.title) ? bare : `${bare} ${x.by}`).split(' '))].sort().join(' ');
  },
  group(ok, key) { const m = new Map(); for (const x of this.all.filter(ok)) { const k = key(x), g = m.get(k) ?? { ...x, days: new Set() }; g.days.add(x.day); g.seen = Math.max(g.seen, x.seen); m.set(k, g) } return [...m.values()] },
  songs(page = 0) { return this.group(x => x.dur >= 75 && x.dur <= 600, this.key).filter(g => g.days.size > 1).sort((a, b) => b.days.size - a.days.size).slice(page*95, page*95 + 95).map(g => `${g.days.size} | ${g.title.slice(0, 90)} | ${g.by.slice(0, 40)} | youtu.be/${g.id}`) },
  talks(page = 0, word = '') { return this.group(x => x.dur > 480 && x.dur < 43200 && `${x.title} ${x.by}`.toLowerCase().includes(word.toLowerCase()), x => x.title).sort((a, b) => b.days.size - a.days.size || b.dur*b.seen - a.dur*a.seen).slice(page*95, page*95 + 95).map(g => `${g.days.size} | ${g.seen} | ${Math.round(g.dur/60)} | ${g.title.slice(0, 100)} | ${g.by.slice(0, 40)} | youtu.be/${g.id}`) }
}; await H.more()
```

Then `await H.more()` again and again until it says `end: true` or it has gone back about two years, and `H.take()` once at the end. Shorts are left out. One round takes 25 seconds, so send several at once if you can.

- `H.songs()`, `H.songs(1)` and so on: `days | title | channel | link`, the most played first. Two uploads of one song count as one.
- `H.talks()`, `H.talks(1)`: `days | percent | minutes | title | channel | link`. Two pages are usually enough. It lists everything that is long, so take only the talks, interviews, sermons and films out of it. `H.talks(0, 'name')` is only what has that word in its title or channel.

Copy the lines you want into `history` as they are: `songs`, `talks`, and `since` for how far back you came. Then `https://www.youtube.com/feed/channels` lists the channels they follow; the ones with music, talks or films go into `channels`.

If the page has changed and this finds nothing, scroll and read it as text. The titles with their channels are enough for everything that follows.

## Without a browser

They can have the whole history as a file: takeout.google.com, only YouTube, only the history, as JSON. It comes by mail after a while. `history` with `file` counts it and shows you what they played on more than one day. They can sort it themselves too: in the library under Waiting, You come back to, Read a history file.

## What it tells

- **Played on many days**: this is what they love, whatever they liked. These songs come first. Three or four days are a lot for a talk.
- **A talk they finished more than once**: read it whole, the line they come back for is in there.
- **Begun and left early**: they wanted it and it was too long. That is what hits are for. Cut these before you look for anything new.
- **Short films and interviews with strangers watched to the end**: somebody who is moved by people, not by advice.
- **The same speaker on many channels**: find the original talk. Compilations often have music under the voice, which spoils the song that is laid over it.

Then say in two sentences what you understood, and go on. Do not hand them a portrait of themselves.
