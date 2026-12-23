# Join in

The best thing you can bring is a set: the hits of a show, a speaker, an artist or a feeling that you know better than anybody.

## Send a set

1. Make it on your computer, by marking hits in the library or with Claude: "Put the hits of this show into a set called Late Night Radio". It lands in `Recomposer/sets/late-night-radio.txt` in your home folder.
2. Listen to every hit once. The words may be right and the cut may still be bad.
3. Copy the file into `sets/` here and run `node recomposer.mjs check sets/late-night-radio.txt`.
4. Open a pull request. Say in a sentence who it is for.

What makes a hit good is written down in [skills/recomposer/SKILL.md](skills/recomposer/SKILL.md). In short: one line that is felt, three to ten seconds, with just enough before it to make it land. No advice, no explanations.

A set holds links, seconds, names and titles. Leave out lyrics, transcripts, pictures and anything about other people's private lives. Titles stay under eight words.

## Fix a landing

If a song lands too early or too late, change its `land` row and say in the pull request what you heard.

## Change the code

- No dependencies. Node 20, plain JavaScript, plain CSS. If something needs a library, talk about it in an issue first.
- `player/` is the first build, kept exactly as it was. What is new goes around it, in `flow/`.
- `npm test` needs no network and takes a few seconds. `test/*.live.mjs` ask YouTube, so run them one at a time and not often.
- Everything a person sees is written in plain words. Every error says what happened and what to do.
- Be gentle with YouTube: all requests go through `lib/net.mjs`, and nothing tries to get around a refusal.

| Folder | What is in it |
|---|---|
| `lib/` | reading YouTube, finding hits, sets, the app's server, Claude's tools |
| `player/`, `flow/` | the player, and the moves added around it |
| `library/` | the library, the page with the words, and the window for sharing |
| `skills/`, `.claude-plugin/`, `.mcp.json`, `manifest.json` | what Claude loads |
| `sets/` | the sets that come with it |
| `site/`, `make/` | the website, and the script that builds what is handed out |
