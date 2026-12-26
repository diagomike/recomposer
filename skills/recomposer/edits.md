# Edits

An edit is a short upright video. A clip runs on black, one line of text stands above it, and a song opens up on exactly the frame where somebody changes: the child who ran away turns round and grabs the goose, the runner who fell gets up. That frame is the edit. What comes before it shows what is at stake, what comes after it lets it ring.

The line is the thought, the clip is the proof, the song is the feeling. When one of the three is missing, it is only a clip with music.

In Flow every clip stands alone, words or music. An edit lays the two together, led by a picture. Take one when what moves somebody can be seen.

## Three kinds

Ten edits were measured, with 35 thousand to 17 million views. They come in three kinds:

- **One line.** One clip, one sentence that stays, nobody speaks. The song opens up as the person changes. 15 to 30 seconds, 4 to 14 of them before the landing. The simplest kind, and often the strongest.
- **A scene, then the song.** Somebody speaks and the words stand on the picture one by one. Half a second of nothing, then the song, and from there a new picture every second or so. 20 to 60 seconds.
- **Voices.** Several people say one thing from several sides, over dark pictures, with the music low all the way. That is nearly Flow, so make hits of it, unless they want the pictures.

## The order of work

1. `library` shows the songs with their landings, and what hit them.
2. Decide on the change first: who, from what to what. Then find the clip that shows it, then the song.
3. `look` at the clip: may it play outside YouTube, how long is it, what is it called.
4. `watch` all of it, then again with `from` and `to` around the second where it turns. For a YouTube video the pictures are a second or more apart. The exact frame you find in a browser, see below.
5. `save_edits`, then `open` with the room edits and `at`, so that they see it at once.
6. Look at the landing yourself if you have a browser: is the change on that frame, is the person in the picture? Then change it with its `key` and only what changes.
7. They want to post it: `make_video`.

## The second it lands on

Take the first frame of the new state, not the result: the hand that closes, the first step, the head that comes up, the door that opens. A second too late feels like a mistake, half a second early feels like fate.

- Before it, 6 to 14 seconds. Begin in the middle of the trouble, because the first second decides whether anybody stays. No logos, no way there.
- After it, 8 to 20 seconds. In the one line kind the shot may simply run on. Otherwise short pieces of 1 to 4 seconds, each one a step further, and the strongest face at the end.
- A piece that begins where the one before ends is no cut. The shot runs on, and the picture glides to where the new piece looks, so it can follow somebody. On the landing it jumps there: a zoom of 1.1 to 1.3 makes the landing stronger.
- Do not jump forward inside one shot by less than about two seconds. It looks like a fault.
- After the landing the cuts go to the beat of the song by themselves, when its set knows the beat.

## The line

Two to nine words that say what cannot be seen: what is at stake, who they are to each other, how long it has been. "She fell on the last lap." "One year after they set him free." Not what everybody sees anyway, not advice, and never the ending.

- One word in colour, with *stars*. `then` takes its place on the landing, only when it says something new.
- Check every fact in it before you save it: names, years, who won. A line that is wrong spoils a true story. If you cannot check it, write a line that claims nothing.
- Real people keep their dignity. No line that laughs at somebody or says what they felt when nobody knows.

## The clip

- From whoever owns it: the studio, the federation, the person who filmed it. Compilations have been cut before and have music on them.
- No writing burnt into the picture, no frame around it. Look at it with `watch` before anything else, because the title does not say so.
- YouTube lays its title over the first seconds of every video, so begin after second 5 where you can. Before second 1.2 the picture is blurred at first.
- `shape`: square is the usual one and shows a little more than half of a wide picture. `x` says which part, 0 left to 100 right. wide shows all of a film when two people stand far apart. full is for clips that were filmed upright.
- `tone`: turn is grey until the landing and then in colour. dark takes the shine off a cheerful recording.
- `sound`: off, unless what is said or heard is the point. loud needs words from YouTube, or subtitles beside a file, so look with `read` first. low is good for a crowd, or an engine.

## The song

It has to open up the way the person does. Drums for somebody who gets up, a wide warm one for somebody who comes back. Give two or three, the best one first, with the number of the landing: `believer 2`. The last landing of a song is often wider than the first. They go through them with the arrows, and what they choose tells you what to take next time.

If the song is not there, `save_songs` first. Do not write out what it sings, not even in the line.

## The exact frame

In the built-in browser, open the clip on youtube.com and run this in the page. It steps through the video, silent and paused, and lays the frames out with their seconds. If an advert is on, wait until it is over. Then take a screenshot.

```js
window.frames_ = async (from, to, step = .2, across = 6) => {
  const v = [...document.querySelectorAll('video')].find(v => v.videoWidth), n = Math.min(48, Math.round((to - from)/step) + 1), W = Math.floor(innerWidth/across), H = Math.round(W*v.videoHeight/v.videoWidth);
  v.muted = true; v.pause(); const c = document.getElementById('sheet_') ?? document.createElement('canvas'), g = c.getContext('2d'); c.id = 'sheet_'; c.width = W*across; c.height = H*Math.ceil(n/across);
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;background:#000'; document.documentElement.append(c);
  for (let i = 0; i < n; i++) {
    const t = from + i*step, x = i % across*W, y = Math.floor(i/across)*H;
    await new Promise(ok => { v.addEventListener('seeked', () => setTimeout(ok, 60), { once: true }); setTimeout(ok, 2500); v.currentTime = t });
    g.drawImage(v, x, y, W, H); g.fillStyle = '#000'; g.fillRect(x, y, 48, 16); g.fillStyle = '#ffd23e'; g.font = '600 13px Arial'; g.fillText(t.toFixed(1), x + 3, y + 12);
  }
}; frames_(62, 68); 'wait five seconds, then take a screenshot'
```

The seconds are the ones `save_edits` takes. `document.getElementById('sheet_').remove()` takes the sheet away.

## A video file

The page plays everything through YouTube's own player. A file can only be made from what they have on their computer: a recording, a film, a track. Never take one from YouTube, and do not tell them how to.

- `add_files` gives a file a @name. With `link` it says that the file is the same as a YouTube video, so an edit that is saved already can be made into a file as it is. Subtitles beside a film come with it.
- The song: when they have the track, it goes in. When they do not, `make_video` makes the video without it and says from which second they add it as the sound where they post it.
- `make_video` tells you when a file is too short, or when a track opens up at another second than the one on YouTube. Do what it says and make it once more.
- Songs with a `credit` are free to use when their maker is named. For everything else, say once in half a sentence that the clip and the song belong to somebody, and leave it to them.

## When they ask

- **"Make an edit of this hit"**: in Flow the key E does it. From here: `save_edits` with the piece that leads up to it and the hit, both `sound: "loud"`, and a third piece from somewhere else that lands.
- **"It lands too late"**: move `from` of the piece that lands and `to` of the one before it, together. In the app it is the row Drops, and under it stand the pieces: there they cut, move, add and take out every one of them by themselves.
- **"Something like this one"** with a link to somebody's edit: see what makes it work (which kind, where it lands, what the line does), then make another one with other people in it. Do not copy it.
- **"More of these"**: look at the ones they kept and which song they left on. Same feeling, another world: from sport to animals, from a film to a street.
