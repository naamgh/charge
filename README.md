# Charge

A personal, run-aware strength app. Before each gym session it reads your last 72 hours of runs and rides from Strava, gives the day a traffic light, and adjusts the session to match.

- **Green:** full session. Weight goes up when you hit every rep at RPE 8 or easier.
- **Amber:** one set trimmed on big leg lifts, weight held, effort capped at RPE 7.
- **Red:** reset session. Calves, soleus, tibs, hip flexors, bodyweight Cossacks, plus any upper work.

No server, no account. Everything is stored on your phone.

## Put it on GitHub Pages

1. Create a new repo on GitHub, for example `charge`.
2. Copy every file in this folder into the repo and push:
   ```
   git add .
   git commit -m "Charge v1"
   git push
   ```
3. On GitHub: **Settings > Pages > Build and deployment**. Source: *Deploy from a branch*, branch `main`, folder `/ (root)`. Save.
4. After a minute it is live at `https://<your-username>.github.io/charge/`.
5. Open that link on your phone, then **Share > Add to Home Screen**. It now opens like an app and works offline.

## Connect Strava

Charge uses the same Strava app and Cloudflare Worker as Overlay Studio, set in `config.js`:

- `stravaClientId`: your Strava app's Client ID (public, safe in the repo)
- `tokenProxy`: your Worker, which holds the Client Secret and answers `POST /exchange` and `POST /refresh`

In the app: **Settings > Connect with Strava**, approve, done. Charge refreshes access by itself, so you only connect again if you disconnect or revoke access in Strava.

If Strava says the redirect is invalid, check **Authorization Callback Domain** at strava.com/settings/api matches the domain Charge lives on (your github.io domain). If the Worker refuses the request, make sure it allows requests from that same domain.

The Client Secret never goes in the repo or on the phone. Leave `tokenProxy` empty and Settings falls back to typing the Client ID and Secret.

## Posting to Strava (with muscle map)

When you finish a session, Charge uploads it to Strava as a Weight Training activity with every set attached (exercise, reps, weight). Strava uses those sets to draw its muscle map. The description also lists your sets in plain text, in case the map doesn't show.

- Turn it off under **Settings > Post sessions to Strava when I finish**.
- Any session can be posted (or retried) from **History**.
- If you connected before posting existed, Settings shows **Reconnect to allow posting**. Tap it once.
- If you also record gym sessions on your watch, stop doing that or you'll get two activities.

Each exercise in `routines.js` has a `fit` pair, like `['squat', 'barbellHackSquat']`. That is the name Strava sees. If a move lands on Strava as "Unknown" or lights the wrong muscles, swap the pair for a closer one from Garmin's FIT exercise list. Set durations are estimated at 3 seconds a rep, with rests filled in between.

## How the load score works

Each activity in the last 72 hours scores points, then fades with time.

| | Points |
|---|---|
| Run | 1 per minute |
| Run averaging above 155 bpm | x 1.4 |
| Run of 16 km or more | x 1.2 |
| Ride | 0.3 per minute (x 1.3 above 150 bpm) |

Fade: last 24h counts fully, 24 to 48h half, 48 to 72h a fifth.

**Under 60 = green, 60 to 139 = amber, 140+ = red.**

Then two checks can push it one step harsher: legs feeling 3/10 or lower (4/10 turns green into amber), and a key run tomorrow (turns green into amber). You can always override.

All thresholds live at the top of `engine.js` in `LOAD`.

## Why the programme looks like this

Research on distance runners shows heavy lifting (5 reps or fewer, about 80%+ of max) and plyometrics both improve running economy, and combining them looks best. Moderate 8 to 20 rep work and isometrics on their own don't. So each session runs: tendon prep, plyos while fresh, one heavy main lift (deadlift or hack squat), then single-leg, calf and hip work. Calves are trained heavy, straight and bent knee, because the soleus carries more load than any other muscle when you run. Plyos are dropped on amber and red days.

## Changing the programme

Everything is in `routines.js`:

- `EXERCISES`: sets, reps, weight step, rest time, and whether amber days trim it (`legs: true`).
- `ROUTINES`: which exercises go on which day. A is Tuesday, B is Wednesday.
- `RESET`: the red-day session.
- `WEEK.keyRunDays`: days with a key run (Saturday long run by default), used to tick "Key run tomorrow" automatically.

Isometric holds (`hold: true`) count seconds instead of reps. Tap **Start hold** and the app runs a 3 second lead-in, the hold, and for single-leg holds a 5 second switch to the other side, buzzing at each change. Holds grow by 5 seconds when you own them at RPE 8 or easier, then add weight once they reach their max.

**Swapping on the day:** open any exercise in a session and tap **Swap exercise** to pick a stand-in, for when equipment is taken or you want to mix it up. The swap only affects that session. Each exercise keeps its own history, so a swapped-in move progresses on its own numbers. The groups of interchangeable exercises live in `SWAPS` at the bottom of the exercise list; add an exercise to `EXERCISES` and to a group to make it swappable.

Blocks are 4 weeks: 3 build weeks then a deload (one set fewer, 10% lighter). Set the block start date in Settings.

## Sub-2 Half Plan

`plan.js` holds the Sub-2 Half Plan (37 weeks from 5 Oct 2026, Sydney Half on 2 May 2027, Parramatta after). Charge uses it to:

- show today's and tomorrow's run on the Today screen, and the whole plan on the **Plan** tab
- tick **Key run tomorrow** by itself before quality runs, gate runs, long runs and race day
- line the gym up with the plan: its lighter weeks become deload weeks, weeks 24 to 28 are maintenance (weights held, one set fewer on big leg lifts), and after week 28 there are no heavy legs

Turn it off under **Settings > Follow the Sub-2 Half Plan** to go back to plain 4-week blocks.

## Updating

Charge updates itself. Whenever you switch back to it, it checks `version.json` on GitHub. If there's a newer version it reloads straight away, unless you're mid-session or a Strava upload is running. In that case it shows an **Update ready** bar to tap when you're done (your session is kept either way).

When you change anything yourself, bump the version before you push:

```
sh bump-version.sh
git add . && git commit -m "Update" && git push
```

That updates `version.json`, `APP_VERSION` in `app.js`, the `?v=` numbers in `index.html` and `sw.js`, and the cache name, so phones never mix old and new files. GitHub Pages takes a minute or so to publish.

If Charge ever shows **Reload fresh copy**, tap it: it clears the app's cached files only, never your sessions.

## Rebuilding the FIT bundle

`fit.bundle.js` is `src/fit-src.js` packaged with Garmin's FIT SDK. You only need to rebuild it if you change `src/fit-src.js`:

```
npm i @garmin/fitsdk esbuild
npx esbuild src/fit-src.js --bundle --format=iife --global-name=ChargeFit --minify --outfile=fit.bundle.js
```

The FIT SDK is Garmin's, under `FIT-SDK-LICENSE.txt`.

## Files

| File | What it does |
|---|---|
| `index.html` | App shell |
| `config.js` | Strava app and Worker addresses |
| `routines.js` | Your programme |
| `plan.js` | The Sub-2 Half Plan |
| `engine.js` | Load scoring, progression, block weeks |
| `app.js` | Screens, logging, Strava connection |
| `styles.css` | Look and feel |
| `sw.js` | Offline support |
| `fit.bundle.js` | Builds the FIT file Strava reads (loaded only when posting) |
| `src/fit-src.js` | Source for the bundle |

## How to (3D demos)

Tap **How to** on any exercise in a session to see it in 3D: turn the body, slow it to half speed, switch between good form and the common mistakes, and light up one muscle at a time.

- `howto.js` maps each Charge exercise to a demo (`HOWTO_MAP`) and draws the sheet. A few have no exact demo and show the closest one, with a note.
- `howto/howto.bundle.js` is the 3D player. It only downloads the first time you open a demo.
- `howto/data` holds only Charge's exercises, on the male body (about 18 MB). Each demo downloads when you open it, and works offline after that.
- The demos come from [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises) (MIT), with gym machines from gym3d (MIT) and three.js (MIT). `howto/LICENSES.txt` has to stay with the files.
- To add a demo for a new exercise, find its id in TalktoFit's `data/catalog.json`, copy its `-male.bin` clip plus any rig and equipment it names into `howto/data`, add its entry to `howto/data/catalog.json`, and add a line to `HOWTO_MAP`.
