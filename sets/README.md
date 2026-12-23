# What a set looks like

A set is a text file. One row holds one fact, so two people can change the same set and their changes still fit together. Rows that start with `#` are notes.

```
set Late Night Radio

song nights UtF6Jej8yb4 Avicii | The Nights
feel alive, beyond
bed 8emAyxbeYGk
land 35.7-86.5 34.2
land 146.2-183.1

voice sugarcookie fight Admiral McRaven
title Some days you are a sugar cookie
tags discipline
need A morning in Navy SEAL training, wet and covered in sand.
. yaQZFhrW0fU 430.1-441.7
* yaQZFhrW0fU 441.7-447.9
on nights 2
```

## A song

| Row | Means |
|---|---|
| `song` name video artist `\|` title | The name is short and yours to choose. The video is the 11 letters from its YouTube link. |
| `feel` | One to three feelings, the main one first: alive, love, loss, fight, calm, beyond, joy |
| `tags` | Other categories it belongs in, as many as you like: `rain, night drive` |
| `land` from-to second | The part that opens up, in seconds. The last number is where the version without the singer stands at that moment. |
| `bed` video | A version without the singer, to lie under a voice |
| `only` from-to | A part to play by itself, never under a voice |
| `credit` | Who has to be named when it plays. For music that is free to use as long as its maker is named |
| `film` name second | Take the picture from another song, from that second on |

## A hit from a talk

| Row | Means |
|---|---|
| `voice` name feeling who | Who says it stands at the end and may have spaces |
| `title` | Two to seven words |
| `tags` | Other categories it belongs in: `reasoning, before a game`. In the app they stand as #reasoning and #before a game, and each one can be played by itself |
| `need` | What somebody has to know to feel it, in one short sentence |
| `.` video from-to | A piece that leads up to it |
| `*` video from-to | The line that hits. There is exactly one, under 24 seconds. |
| `on` name number | The song it plays over, and which of its landings. Leave it out and Recomposer picks some that feel the same. |
| `see`, `show`, `crop` | Finer things about the picture. Few sets need them. |

Pieces play in the order they are written. All together they stay under 170 seconds.

## What Recomposer writes itself

At the end stand rows it fills in: `video` (length, replay graph, channel, title), `level` (how loud it is, and black edges), `notice` (YouTube writes over the picture for that many seconds) and `board` (where the small previews are). You never have to write these. When they are missing, the app asks YouTube.

`node recomposer.mjs check sets/your-set.txt` says what cannot play, and why.
