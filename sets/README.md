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
```

## A song

| Row | Means |
|---|---|
| `song` name video artist `\|` title | The name is short and yours to choose. The video is the 11 letters from its YouTube link. |
| `feel` | One to three feelings, the main one first: alive, love, loss, fight, calm, beyond, joy |
| `tags` | Other categories it belongs in, as many as you like: `rain, night drive` |
| `land` from-to second | The part that opens up, in seconds. The last number is where the version without the singer stands at that moment. |
| `bed` video | A version without the singer. An edit in which somebody speaks plays that one until the song opens up |
| `only` from-to | A part to play by itself, never in an edit |
| `beat` | How many beats a minute. In an edit the cuts go to it after the landing |
| `credit` | Who has to be named when it plays. For music that is free to use as long as its maker is named |
| `film` name second | Take the picture from another song, from that second on |

`free.txt` holds music for everybody who has no song that fits. A piece belongs in there when its page names a licence such as CC BY. Put the whole credit into its `credit` row, with ` | ` between the parts, and name where it comes from beside its maker: `Scott Buckley, from Audio Library`.

## A hit from a talk

| Row | Means |
|---|---|
| `voice` name feeling who | Who says it stands at the end and may have spaces |
| `title` | Two to seven words |
| `tags` | Other categories it belongs in: `reasoning, before a game`. In the app they stand as #reasoning and #before a game, and each one can be played by itself |
| `need` | What somebody has to know to feel it, in one short sentence |
| `.` video from-to | A piece that builds up to it |
| `*` video from-to | The words where it lands. There is exactly one, under a minute, best under 15 seconds. |
| `see`, `show`, `crop` | Finer things about the picture. Few sets need them. |

Pieces play in the order they are written. All together they stay under six minutes.

An older set can have rows `on nights 2` here: a song that lay under the words. Now every clip plays alone, so yours became collections, the words first and then the song. The rows still say what an edit made from the hit opens up with.

## An edit

A short upright video: a clip runs, the song opens up on the frame where somebody changes, and a line of text stands above it.

```
edit fall fight
title The fall
tags courage
text She fell on the *last lap*
then 200 metres to go
. g9rUUz8cMDM 65.6-67 x60
. g9rUUz8cMDM 69.7-73.4 x45
* g9rUUz8cMDM 77.6-79.9 z1.15
. g9rUUz8cMDM 89.4-93.4 x45
on unstoppable 1
on believer 2
```

| Row | Means |
|---|---|
| `edit` name feeling | The name is short and yours to choose |
| `text` | The line above the picture. `*Stars*` put words in colour |
| `then` | The line that takes its place when the song opens up |
| `.` video from-to | A piece. Behind it may stand `x60` `y40`, the point of the picture that is in the middle, in percent, `z1.2`, how much closer it is, and `loud` or `low`, when its own sound is heard |
| `*` video from-to | The piece that begins where the song opens up. There is exactly one |
| `on` name number | A song and which of its landings. Behind it may stand a small shift in seconds, like `+0.2`. The first row plays, the others wait behind the arrows |
| `shape` | `wide` or `full`. Square when the row is missing |
| `tone` | `dark`, `grey`, or `turn`: grey until the song opens up, then in colour |
| `words`, `strong`, `colour` | `words off` hides what is said. `strong` names words in colour. `colour` is the one of the text |

Instead of a video there may be the `@name` of a file on your computer. Such an edit plays only there, so leave it out of a set you share.

## A collection

Talks and songs in one line, to go sideways through them. They play in the order of the rows, each alone, and after the last one the first comes again.

```
collection beforeexam
title Before the exam
tags studying
goes on
step sugarcookie
step nights~2
or believer~1
or panda~1 plays
step kermit
```

| Row | Means |
|---|---|
| `collection` name | The name is short and yours to choose. `title` is what people read |
| `step` name | A cut. A song needs the number of its place: `nights~2` |
| `or` name | Another one that can play in this step. `plays` stands behind the one that does. Without it the step plays its own |
| `goes on` | Auto play: the next step comes by itself. Without the row each one repeats until somebody goes on |

## Headings and what waits

| Row | Means |
|---|---|
| `theme` heading `\|` categories | With thousands of cuts the categories stand under headings: `theme Hard times \| grief, regret, illness`. A category that is in no row goes where most of its cuts are. In the row of the heading `-` stand the ones that belong under none. A heading with nothing behind the line is empty so far |
| `talk` video length day kind labels `\|` people `\|` title `\|` channel | A talk that is known and nothing is cut from yet: `talk kOzmwGmiDHQ 4247 2024-05-31 debate god \| Alex O'Connor \| A title`. The kind is `debate`, `podcast`, `interview` or `speech`. What nobody knows is a `-` |
| `tune` video length day labels `\|` artist `\|` title `\|` landings | The same for a song: `tune UtF6Jej8yb4 190 - english, pop \| Avicii \| The Nights \| 35.7-86.5` |

Your own library is many files, so that no change touches much: `mine.txt` has your songs, `talks/` a file for every talk with the cuts from it, `collections.txt` what you keep together, and `catalogue.txt` what waits.

## What Recomposer writes itself

At the end stand rows it fills in: `video` (length, replay graph, channel, title), `level` (how loud it is, and black edges), `notice` (YouTube writes over the picture for that many seconds) and `board` (where the small previews are). You never have to write these. When they are missing, the app asks YouTube.

`node recomposer.mjs check sets/your-set.txt` says what cannot play, and why.
