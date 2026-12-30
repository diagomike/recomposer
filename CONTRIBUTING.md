# Join in

The best thing you can bring is a set: the hits of a show, a speaker, an artist or a feeling that you know better than anybody.

## Send a set

1. Make it on your computer, by marking hits in the library or with Claude: "Put the hits of this show into a set called Late Night Radio". It lands in `Recomposer/sets/late-night-radio.txt` in your home folder.
2. Listen to every hit once. The words may be right and the cut may still be bad.
3. Copy the file into `sets/` here and run `node recomposer.mjs check sets/late-night-radio.txt`.
4. Open a pull request. Say in a sentence who it is for.

What makes a hit good is written down in [skills/recomposer/SKILL.md](skills/recomposer/SKILL.md). In short: the words where a thought lands, best under fifteen seconds, with as much before them as it takes to get there. A talk gives one cut for every concept in it.

A set holds links, seconds, names and titles. Leave out lyrics, transcripts, pictures and anything about other people's private lives. Titles stay under eight words.

## Fix a landing

If a song lands too early or too late, change its `land` row and say in the pull request what you heard. The beat goes on the row `beat`.

## Change the code

- No dependencies. Node 20, plain JavaScript, plain CSS. If something needs a library, talk about it in an issue first.
- `player/` is the first build, kept exactly as it was. What is new goes around it, in `flow/`.
- By hand first. Whatever changes a library stands once in the table `DO` in `lib/do.mjs`: cuts, songs, categories, headings, collections, edits, what waits. A page reaches an entry as `POST /api/<name>`, and Claude's tools call the same function. Something new goes there first, then onto a page, then into a tool. `test/hands.test.mjs` fails when Claude can do something that nobody can do by hand.
- One press, two, or a long one: `library/press.js` does that for a mouse and a finger alike. How far a finger has to go for a swipe or a sheet stands there as well. Nothing is chosen by sliding a finger: what comes up by holding stays until somebody presses one of it, and a press leads there too. Where a cut belongs is chosen in one sheet, `library/keep.js`. Rose and the heart mean one thing everywhere: this hits.
- What goes sideways stands once in `library/steps.js`, for both players and for the page of a collection: the strip, the list with its choices, what comes up when somebody holds one, and the ring of collections. No buttons for any of it. Something new becomes a row there, and only if nothing says it already. The rows of pictures on a phone are `library/rows.js`.
- What stands in front are four words, Hit, Build-up, Full video and Repeat, and `library/loop.js` has them for both players: which of them is lit, which seconds somebody means who says "again", the strip with its two ends, and the two quick presses at the side that go back and on. How the picture gets there is the player's business.
- `npm test` needs no network, Node 22.13 or newer, and less than a minute. With ffmpeg on the computer it also makes a small video and measures it. `test/*.live.mjs` ask YouTube, so run them one at a time and not often.
- `test/reel.test.mjs` plays edits against a made-up YouTube, on a quick, a usual and a slow line, in a few seconds. Try changes to `edits/reel.js` there first: it shows every shot that comes late, and YouTube is not asked for anything.
- Everything a person sees is written in plain words. Every error says what happened and what to do.
- Be gentle with YouTube: all requests go through `lib/net.mjs`, and nothing tries to get around a refusal.

| Folder | What is in it |
|---|---|
| `lib/` | reading YouTube, finding hits, sets, the app's server, Claude's tools |
| `player/`, `flow/` | the player, and the moves added around it |
| `library/` | the library, the page with the words, the window for sharing, and what both players share |
| `edits/` | the page with the edits, and `lay.mjs`, which says where everything stands in one. The page and the file maker both use it |
| `skills/`, `.claude-plugin/`, `.mcp.json`, `manifest.json` | what Claude loads |
| `sets/` | the sets that come with it |
| `cuts/` | the page the website plays with: one player, made for a phone too |
| `cloud/`, `api/` | the website with accounts. `node cloud/local.mjs` runs it on your computer, and [cloud/README.md](cloud/README.md) says how to put it online |
| `site/`, `make/` | the pages of the website, and the scripts that build what is handed out |
