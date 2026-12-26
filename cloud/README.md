# The website with accounts

A person signs in with Google and has their folder here: their set, their marks, their categories, and what they asked Claude for. The app on their computer and their Claude reach the same folder with a key they gave them on this site.

It is one function, [`api/index.mjs`](../api/index.mjs), some files that need nobody, and a small SQLite database. No packages. The site never looks into YouTube. That stays with the app on each person's own computer.

## Try it on your computer

```
node make/build.mjs online
node cloud/local.mjs site.db
```

It opens at http://localhost:28796. Instead of Google, a page asks who you want to be. Leave out `site.db` and it forgets everything when it stops.

## Put it online

About twenty minutes, once. You need a GitHub, a Vercel and a Google account.

**1. The site.** On [vercel.com/new](https://vercel.com/new), import this repository and press Deploy. Change nothing: `vercel.json` says the rest. When it is done, the project page shows your address under Domains, like `https://recomposer.vercel.app`. The site plays already. Nobody can sign in yet.

**2. The database.** In the project, open Storage, Create Database, choose Turso and its free plan. The region is Ireland, because that is where `vercel.json` lets the site run. If you want another one, change it in both places, so that they stay beside each other. Connect it to the project for Production only, and leave the prefix empty. Vercel now knows `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. The tables are made when the first person comes in.

**3. Signing in.** On [console.cloud.google.com](https://console.cloud.google.com), make a project, then open Google Auth Platform:

- Branding: a name for the app and an email address people can write to. Home page: your address. Privacy policy: your address with `/privacy` behind it. Authorized domain: your address without `https://`. Leave out the logo, or Google wants to look at everything first.
- Audience: External, then Publish app. Google opens that button once Branding is complete. The site only asks who somebody is, so there is nothing to check first.
- Clients: Create client, Web application. Under Authorized redirect URIs add your address with `/enter/back` behind it, like `https://recomposer.vercel.app/enter/back`. Nothing else.

Google shows a client ID and a client secret.

**4. The keys.** In Vercel, open Settings, Environment Variables and add these for Production. They count from the next deployment on. So push something, or open Deployments and choose Redeploy on the last one, where Vercel may ask for a code.

| Name | What goes in |
|---|---|
| `GOOGLE_CLIENT_ID` | the client ID |
| `GOOGLE_CLIENT_SECRET` | the client secret. Mark it as sensitive. It belongs nowhere else, least of all in this repository |
| `RECOMPOSER_FLOW` | may stay out. The email address of your own Google account, if Flow and Edits should open for you on the site too. See below |

**5. Tell the app.** The app offers accounts once it knows where they are:

```
node make/address.mjs https://recomposer.vercel.app
git commit -am "The website has an address"
git push
```

From now on every push puts the new version online.

**6. See whether it works.** Sign in on the site. On your computer, open the library and press Connect your account. Mark something on your phone, and look for it on the computer. Then press Add Recomposer to Claude on your account page, and ask in a new chat what is in your Recomposer.

## If something does not work

- **"Signing in is not set up on this site yet"** names the keys that are missing. They count from the next deployment on.
- **Google says `redirect_uri_mismatch`**: the address in the client is not letter for letter the one of the site, with `https://` in front and `/enter/back` behind.
- **"Something went wrong"**: the reason stands in Vercel under Logs. It never holds anything a person saved.

## Flow and Edits on the site

The app's own Flow and Edits run several YouTube players at once and draw over them. YouTube asks for one player, in view and uncovered, on a page for everybody. So the site plays with a page of its own, and these two open only for the accounts named in `RECOMPOSER_FLOW`: one or more email addresses, with commas between them. `all` opens them for everybody who is signed in. Whoever runs the site answers for that. It has nothing to do with signing in: everybody does that the same way and finds their things in their own account.

## What is kept

`people` holds the number Google knows a person by, and no name or address. `files` holds their folder, one row for each file, with its version and how it was the day before. `keys` holds the computers and Claudes they connected, as prints that open nothing. On their account page people download all of it, disconnect a computer, sign out everywhere, and delete everything.

## What it costs

Nothing for a small circle. Vercel's Hobby plan is free as long as the site earns nothing, and it pauses when a month's share is used up. Turso's free plan holds far more than this needs: a folder with 80 talks cut whole, 1,500 songs and thousands of videos that wait is under 2 MB, and no folder can pass 12 MB.

If you run it for others, put your own name and a way to write to you into `site/privacy.html`.
