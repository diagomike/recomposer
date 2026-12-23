# Recomposer

Your favourite songs and talks, down to the seconds that hit.

A line from a talk you love comes in over a song you love, and lands as the song opens up. Claude finds those seconds on YouTube. You put your headphones on.

## Get it

Paste this into a new session in the Code tab of the Claude app for Mac or Windows:

> Read https://diagomike.github.io/recomposer/agent.md and set up Recomposer for me. Then make my hits from the music and talks I love on YouTube.

By hand, with Node 20 or newer:

```
git clone https://github.com/diagomike/recomposer
node recomposer/recomposer.mjs
```

It opens at http://127.0.0.1:28793 with the set that comes with it, or says where when that address is taken.

To give Claude its tools, type this in Claude Code:

```
/plugin install recomposer --marketplace diagomike/recomposer
```

In the Claude app it is Customize, Plugins, Add marketplace, `diagomike/recomposer`. For a normal chat, open `recomposer.mcpb` from the website.

## Play

| | |
|---|---|
| Space | pause |
| ↓ ↑ | a different one, and back |
| Shift + → ← | the next hit in the same song or talk, and back |
| → ← | another song under the same words |
| 1 2 3 | the hit, what leads up to it, the whole thing |
| J L | back five seconds, on five seconds |
| Enter, or click the picture | this hits |
| , . | the song lands a little earlier, a little later |
| T | your categories |
| S | share this one |
| / | the library |
| ? | all keys |

Beside the feelings stand three dots: your own categories. Type a name, like #joy or #before a game, and put the cut you are in into it. A cut can be in as many as you like, and each one plays by itself.

**Share this one**, under the same three dots, makes a short video of a cut in phone or desktop size: the replay graph, the line word by word, and everybody who is in it. With it come the words for the post, naming every source with its link, and a link that opens exactly these seconds. The video has no picture and no sound of the talk or the song in it. Those stay on YouTube, whose own Remix can put them into a Short if their owner allows it.

In the library you search, choose a group and play only that. Open a talk to read its words, drag over what hits you, then over what leads up to it, and keep it. "Ask Claude" hands your wish to Claude.

## How it finds a hit

Two things only: YouTube's replay graph, which has 100 points and says where people go back to, and the words with their times, which say where to cut. For a song, the times of its lines come from YouTube's captions or from [lrclib.net](https://lrclib.net). Only the times are used. Words of songs are never kept or shown.

Measured against 25 songs whose landings were set by sound, 14 were within two seconds and the middle one was off by 1.3. The rest you move by ear with , and .

## What stays with you

Everything of yours is in one folder, `Recomposer` in your home folder: your set (`mine.txt`), what hit you (`marks.jsonl`) and what YouTube said about the videos you looked at. The app answers your own computer only. It asks YouTube for videos and searches there for songs by title and artist, and it asks lrclib.net for the times of a song's lines the same way. Nothing else leaves. If Claude reads your YouTube history for you, what it takes out of it stays in that folder too (`history.json`).

## Limits, said plainly

- It plays through YouTube's own player and downloads neither songs nor talks. The Flow view lays two players over each other and draws over them. YouTube's rules for its player ask for one that is not covered or changed, so treat this as something for yourself, and do not put the Flow view on a public website.
- YouTube does not offer the replay graph and the words officially. Recomposer reads them as a browser does. That can stop working any day, and YouTube may ask for a break when you look at a lot at once.
- A video whose owner does not allow playing outside YouTube cannot be in a set.
- Automatic captions mishear. Listen before you share a hit.

## Join in

See [CONTRIBUTING.md](CONTRIBUTING.md). A set is a text file, explained in [sets/README.md](sets/README.md).

The code is free to use under the MIT license. Songs, talks and their titles belong to the people who made them.
