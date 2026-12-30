# Recomposer

Your favourite songs and talks, down to the seconds that hit.

A line from a talk you love, then a song that feels like it, then the next line. Claude finds those seconds on YouTube. You put your headphones on.

## Get it

Paste this into a new session in the Code tab of the Claude app for Mac or Windows:

> Read https://recomposer.vercel.app/agent.md and set up Recomposer for me. Then make my hits from the music and talks I love on YouTube.

By hand, with Node 20 or newer:

```
git clone https://github.com/diagomike/recomposer
node recomposer/recomposer.mjs
```

It opens at http://localhost:28793 with the set that comes with it, or says where when that address is taken.

To give Claude its tools, type this in Claude Code:

```
/plugin install recomposer --marketplace diagomike/recomposer
```

In the Claude app it is Customize, Plugins, Add marketplace, `diagomike/recomposer`. For a normal chat, open `recomposer.mcpb` from the website.

## On your phone

Start it with `node recomposer.mjs serve --wifi`, and open the address of your computer on a phone in the same network, for example `http://192.168.0.10:28793`. Everybody in that network can open it then, so do this at home only. YouTube refuses many songs on a page whose address is a number. If your phone finds your computer by its name, `http://your-computer.local:28793`, it goes there by itself and they play. If it does not, they play on the website.

## Play

| | |
|---|---|
| → ← | the next chapter of the same video, or the next step of a collection, and back |
| ↓ ↑, or scroll | another video, or the next collection, and back |
| The three dots beside the title, or G | the detailed view: chapters, auto play, how much of it plays. Once more, and it is gone |
| 1 2 3 | the hit, its build-up, the full video. It goes on in the same player, so nothing loads again |
| Click, or Space | pause, and on |
| Click twice | this hits. The heart is lit, and it goes into the collection you used last |
| Enter | only the heart |
| Hold the picture, or P | what can be done with it: auto play, what comes next, another collection, share |
| Hold the heart | your collections come up under your hand: go to one and let go |
| A | auto play |
| E | where the cut begins and ends, moved by ear while it plays |
| J L | back five seconds, on five seconds |
| , . | a song begins a little earlier, a little later |
| T | where to: moods, topics, people, what you keep |
| M | more like this |
| S | share this one |
| / | the library |
| ? | all keys |

Every clip plays alone, in its own time, and what comes next is loaded before you get there. At first only what plays is there, and everything else is behind the three dots beside its title.

**The empty space below the picture** is for your thumb, on a phone. Hold it and slide slowly to the side, and the chapters go past with a picture and a name, one by one. Up and down go the other videos, or your other collections. The one in the middle plays when you let go. The quicker you slide, the further it goes, and at the edge it goes on by itself. Hold still and let go, and you can look for something by mood or topic.

You feel a light tick at each stop and hear a very soft one. **Settings** has a switch for the vibration, the sounds and the empty space: on your account page of the website, and in the app under your account, or behind the three dots of the library on a phone. iPhones do not let a page vibrate, so there you only hear it.

Above stand the few places you use most. Behind the dots at the end of that line are all of them: a field of moods from dark to bright and from still to wild, what things are about, the people, and what you keep. Every place plays as a feed of its own, each choice makes it smaller, and typing leads anywhere.

**Chapters** are what is cut from one video: a second and a name for each, and going to one is only a jump. The three dots beside the title bring all of them, and so does a press on the title itself.

**Collections** go sideways too. Talks and songs from anywhere stand in one line, with a picture each, in your order, and after the last one the first comes again. Down is the next collection, and each goes on where you left it. They lie above everything else: up from the very first cut leads into them, and down from the last one back out. With auto play, the loop beside the name, one goes on to the next by itself, and the ring around it says how far it is. That goes for chapters as well.

A step can have others to choose from: the small number opens them, and the dot is on the one that plays. Hold a step to put another one after it, beside it as a choice or in its place, or to take it out. What suits it is suggested from its categories, or you type what you look for. Until you choose one, you see its picture and its name, and nothing is loaded.

**Keeping.** Two clicks say that it hits you: the heart lights up, and the cut goes into the collection you used last. Hold the heart instead, and all of them come up under your hand: go to one and let go. A mouse and a finger do the same. The last row there leads to the categories (#before a game), and a cut can be in as many as you like. What you play together again and again is offered to you as a collection. "From one mood to another" makes a way on the spot, from loss to alive.

**Share**, where you hold the picture, makes a short video of a cut in phone or desktop size: the replay graph, the line word by word, and everybody who is in it. With it come the words for the post, naming every source with its link, and a link that opens exactly these seconds. The video has no picture and no sound of the talk or the song in it. Those stay on YouTube, whose own Remix can put them into a Short if their owner allows it.

The library shows a few of each kind first, and more when you go into it. Every way in says how much is behind it, so thousands of cuts stay easy to go through. On a phone it has five pages at the bottom, a row goes sideways, and what can be done with a place is behind the three dots on top.

## By hand, or with Claude

Everything Claude does in your library you can do yourself. Both go through the same functions, so what comes out is the same, and what you changed stays changed.

| | |
|---|---|
| Cut a talk | Open it. Drag over what hits you, then over what builds up to it, and keep it |
| Cut a song | Open it and let it play. H where it opens up, E where that ends |
| Move many cuts at once | Choose several, then Put them in a category or a collection |
| Sort your categories | Categories: make them, give them names, pull them onto another heading, delete them |
| A sequence in your order | Make a collection and pull its cuts to where they belong |
| Bring in a lot | Paste a list of songs or a playlist into the search |
| Say who is in a talk, when it was, what it is about | About this talk |
| Take something out | Delete. There is a way back every time |

"Ask Claude" hands your wish to Claude instead: one talk, one part of the library, or whatever you write.

## On your phone

The website plays your hits as well, on whatever you have in your hand. Sign in there with Google, then press Connect in the library of the app, or tell Claude: "Connect my Recomposer to my account." From then on your set, your marks and your categories are the same in both places, and the app still works when you are offline.

You can ask for things there too. Hold the title, press "Ask Claude to change it" and write "It begins too late". It waits in your account until Claude is open on your computer and you say "Do what I asked for in Recomposer." The answer stands where you asked, ready to play.

Claude can also come into your account by itself, in any chat and on your phone: [Add Recomposer to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Recomposer&connectorUrl=https%3A%2F%2Frecomposer.vercel.app%2Fmcp). Claude opens with everything filled in. Press Add, then Connect, and sign in with Google. From then on it changes a cut or does what you asked for wherever you are, without the app. To find new hits it needs YouTube in your browser, or the app on your computer.

## Edits

The short upright videos you know from TikTok: a clip runs, one line of text stands above it, and the song opens up on exactly the frame where somebody changes. Flow goes from one clip to the next, an edit is one short video of its own. They have a page of their own at the address `/edits`.

Paste a link to a clip there, say at which second the song opens up, and press Make it. Or paste the address of a hit as it stands in your browser in Flow. Every piece of an edit can be cut, moved, taken out or joined with one from another clip. Or tell Claude what you want: "Make edits like this one, about people who come back." Claude looks at the pictures, finds the second where it turns, chooses the song and writes the line. In Flow, E makes an edit out of the hit you are in.

| | |
|---|---|
| ↓ ↑ | another edit |
| → ← | another song under the same pictures |
| , . | the song opens up a little earlier, a little later in the clip |
| + - | closer, further away. Drag the picture to move it |
| T, or click the line | write it yourself |
| Space, or click the picture | pause |

"Make the video" makes a file out of it, 1080 by 1920, ready for TikTok, Reels or Shorts. That needs [ffmpeg](https://ffmpeg.org) and the clip itself on your computer: your own recording, or the film you have. Recomposer takes nothing from YouTube. If you do not have the song as a file, it says from which second you add it as the sound where you post.

## How it finds a hit

Two things only: YouTube's replay graph, which has 100 points and says where people go back to, and the words with their times, which say where to cut. For a song, the times of its lines come from YouTube's captions or from [lrclib.net](https://lrclib.net). Only the times are used. Words of songs are never kept or shown.

Measured against 25 songs whose landings were set by sound, 14 were within two seconds and the middle one was off by 1.3. The rest you move by ear with , and .

## Music that is free to use

Some of the songs come from people who give them away, most of them from the [Audio Library](https://www.youtube.com/channel/UCht8qITGkBvXKsR1Byln-wA). #free music plays them. An edit in which somebody speaks takes one of them when none of your songs can be had without its singer. The app names who made it, and a cut you share carries the whole credit.

## What stays with you

Everything of yours is in one folder, `Recomposer` in your home folder: your set (`mine.txt`), what hit you (`marks.jsonl`) and what YouTube said about the videos you looked at. The videos you make are in there under `made`. The app answers your own computer only. It asks YouTube for videos and searches there for songs by title and artist, and it asks lrclib.net for the times of a song's lines the same way. If Claude reads your YouTube history for you, what it takes out of it stays in that folder too (`history.json`).

Nothing else leaves, unless you connect an account. Then your set, your marks and `history.json` are kept there as well. What you asked YouTube about, your videos and your films stay on the computer. On your account page you can download all of it, disconnect a computer and delete the account.

## Limits, said plainly

- It plays through YouTube's own player and downloads neither songs nor talks. The Flow view fills the window with the picture and writes over it. YouTube's rules for its player ask for one that is not covered or changed, so treat this as something for yourself, and do not put the Flow view on a public website. The website plays with a page of its own instead, with one player in view and nothing over it.
- YouTube does not offer the replay graph and the words officially. Recomposer reads them as a browser does. That can stop working any day, and YouTube may ask for a break when you look at a lot at once. Until it gives the words of a talk out again you mark that talk by ear, and Claude's cuts wait in line. Both move to the exact words by themselves once those are here.
- A video whose owner does not allow playing outside YouTube cannot be in a set.
- Automatic captions mishear. Listen before you share a hit.

## Join in

See [CONTRIBUTING.md](CONTRIBUTING.md). A set is a text file, explained in [sets/README.md](sets/README.md). To run the website with accounts yourself, see [cloud/README.md](cloud/README.md).

The code is free to use under the MIT license. Songs, talks and their titles belong to the people who made them.
