# 🎈 Globe Hopper: Maps & Flags Adventure

A world geography quiz game for kids (made with a 10-year-old in mind) that runs on iPhone as an
installable app. Poppy the hot-air balloon flies you around a 3D globe, cheers when you're right,
and reads out a fun fact about every country.

## What's in the game

| | |
|---|---|
| 🌍 **Map Quiz** | A country glows on a spinning 3D globe. Which one is it? (Drag to spin, pinch to zoom.) |
| 🚩 **Flag Quiz** | Whose flag is this? |
| 🔍 **Flag Finder** | "Find the flag of Brazil!" Pick the right flag from four. |
| 🎲 **Mix It Up** | All three question types mixed together. |
| 🗺️ **Explore** | Spin the globe and tap any country (or ocean) to hear its name, capital and a fun fact. |

**3 difficulty levels**

- 🐣 **Easy**: about 45 famous countries, 3 answer choices, and the wrong answers come from far away.
- 🦊 **Medium**: about 120 countries, 4 choices drawn from the same continent.
- 🦅 **Hard**: all 197 countries. The wrong answers are tricky: neighbouring countries, and look-alike flags such as Chad and Romania, Ireland and Ivory Coast, or Australia and New Zealand.

**Today or long ago.** Today's 197 countries are the default. Switch on **Long ago** (or **Both**) for
378 flags from the past. 77 of them come with a fun fact and a voice: the Soviet Union, Yugoslavia,
East and West Germany, Czechoslovakia, the Ottoman Empire, Austria-Hungary, Qing China, the Empire of Brazil,
the Kingdom of France, the Korean Empire, the Kingdom of Hawaii, the Republic of Texas, the West Indies
Federation, the Federal Republic of Central America, the Mali Federation, Gran Colombia, Persia, Siam, Burma,
Zaire, and old flags such as the first, 13-star and 48-star US flags and Canada's Red Ensign.
The other 301 are **quiet** entries: the flag, its name and years, capital and where it is today, but no facts
and no voice (facts and voice are kept for today's countries). They are 159 earlier flags of countries that
still exist (Afghanistan's, Albania's, Hungary's, Portugal's, Mexico's, Costa Rica's, most of the US star counts and
more) and 142 former states, among them the German Empire, Prussia, Bavaria, Saxony, Württemberg, the Republic of Venice,
the Kingdom of the Two Sicilies, the Dutch Republic, the Helvetic Republic, Sweden-Norway, the fifteen
Soviet republics, four Yugoslav republics, the Gold Coast, Malta and Cyprus as colonies, the British Raj, the
Orange Free State, Newfoundland, the Republic of Yucatán, the Saar, Moldavia and Wallachia, the Far Eastern
Republic, the Emirate of Transjordan and the Kingdom of Samoa.
Every flag has a map: 59 former states have their own border shape on the globe, built from Natural Earth's
countries and provinces; 242 show the country they belong to today (an old flag of Mexico shows Mexico, the
Ukrainian SSR shows Ukraine, the Free City of Danzig shows Poland). A quiet entry is never asked as a map question, and an
old flag is never offered next to its own country's flag or its other old flags, nor next to a flag that looks
almost the same (the Duchy of Brunswick's flag and Ukraine's, for example).
Only countries are included (no colonies' company flags, organisations or city banners), and flags that are
now mostly used as symbols of hate are left out.

**Other options** (all shown on the game's setup screen, with **Let's fly!** right after the level)

- **Regions**: play the whole world, or just Africa, the Americas, Asia, Europe or Oceania.
- **Game length**: 10, 20 or 30 questions, or ❤️❤️❤️ **Survival** (keep going until you've made 3 mistakes).
- **Timer**: Off, 20 s, 12 s or a 7 s lightning round. Faster answers score bonus points.
- **Helpers**: one ✂️ 50:50 and two 💡 hints per game.
- **Scoring**: points, streak bonuses 🔥, difficulty multipliers and 1–3 stars per game.

**Challenges** (🎯 on the home screen; in the iPhone and Android apps only. The website is the free
version: it gives one free Beat the Clock round a day; the rest comes with the Explorer Pass in the app.)

- ⏱️ **Beat the Clock**: a 1, 3 or 5 minute run of the Map Quiz or the Flag Quiz, always at the
  **Hard** level with all 197 countries. There are no fun facts, helpers or Next button: after a 3-2-1
  countdown each answer leads straight to the next question, and you answer as many as you can before
  time runs out (wrong answers just cost time and your streak). Stars come at 5, 10 and 15 right
  answers a minute. Each game and length has its own high-score board.
- 📍 **Pin Drop**: a pin lands somewhere in the world and the game says how far away the mystery
  country is, in km and miles ("Which country is 2,400 km from the pin?"). A dashed ring on the
  globe shows that distance all round the pin, and exactly one of the answers sits on it. The
  countries are the usual ones for the level (about 45 on Easy, 120 on Medium, all 197 on Hard), with
  3 or 4 answers as usual; the harder the level, the closer the wrong answers are to the ring.
  Distances are measured to the middle of the country, and the pin lands 400 to 6,000 km away so
  the whole ring fits on the visible side of the globe. Pin Drop has its own high-score boards.
- 🎨 **Flag Colours**: a pie chart shows how much of each colour a flag has ("Red 34%, Blue 33%,
  White 33%"), and you pick whose flag it is; then the real flag is shown. Only today's 197 flags are
  used. The percentages are measured from the flag pictures in the game
  (`node scripts/build-flag-colours.mjs` writes `src/data/flagColours.ts`). The harder the level, the
  more alike the wrong answers' colours are; two flags with the same colours in the same amounts
  (Indonesia and Monaco) are never offered together.
- 🏘️ **Neighbours**: a country lights up on the globe and you pick which of the answers shares a
  land border with it ("Which country is a neighbour of Uganda?"). Exactly one answer is a neighbour;
  the answer card then lists all of them. Only today's countries are used, and the 40 that have no
  land neighbour (islands such as Japan and Australia) are never the country shown. The borders are in
  `src/data/neighbours.ts`. Pairs joined only by a bridge, a tunnel, a far-away territory or a narrow
  strait (France and Brazil, Spain and Morocco) are never offered as wrong answers. On Hard the wrong
  answers are the nearest countries that do not touch.
- Flag Colours and Neighbours each have their own high-score boards, like Pin Drop.
- 🔄 **Rotate the map** (free): at the **Hard** level, any game with map questions has a "Rotate the map"
  switch. Each map then arrives turned a different way (never nearly upright), so north is not at
  the top. When the answer is shown, the map turns back the right way up.

**Players, scores and rewards**

- Several players on one device, each with an animal buddy and a colour. Progress is kept per player.
- **High scores** for every game type, level and length.
- 🛂 **Passport**: you collect a stamp for each country you get right.
- ⭐ **Sticker book**: 34 achievements, such as Hot Streak, Perfect Trip, Globe Trotter, Time Traveller and Tiny Places.
  At the top are your days played, your day streak and your perfect quizzes, and each has awards of its own
  (in all three editions, see `src/core/habits.ts`): 3, 10, 30 and 100 days played; 3, 7, 14 and 30 days in a row;
  1, 5, 10, 25 and 50 perfect quizzes. A day counts once a game is finished, and a streak lasts until a whole day
  is missed. A perfect quiz is every answer right in a quiz of 10 or more (not Survival).
- Countries a player keeps getting wrong come up more often, so they learn them.

**Sound and voice**

- Poppy's female voice was recorded ahead of time (about 6,700 lines), so it sounds the same on every device and works offline.
- In Settings you can switch to the phone's own voice, or turn the narrator off.
- Speech bubbles show what Poppy says, so kids can read along.
- Cartoon sound effects and cheerful background music are generated in code (no audio files), with confetti, fireworks, shakes and a stamp animation.

**Touch-free play**

- 🎤 **Answer with your voice** (Settings): every answer button has a colour, so you can just say
  "Red", "Yellow", "Green" or "Blue". You can also say the answer itself ("Brazil"), "one" to
  "four", "hint", "fifty", "repeat", and "next" to move on.
- ⏱️ **Countdown to the next question**: once Poppy has finished the fun fact, the game moves on by
  itself after 3 seconds (or 5, or 10, or only when you tap Next). Tap the card to stop the
  countdown and keep reading.

**Settings**: sound/music volumes, narrator voice and speed, read facts aloud, captions, voice
answers, the countdown, calm motion, bigger text, offline voice download, and a **grown-ups area**
(behind a grown-ups question in the kids' edition) to edit, reset or delete players and clear scores.
In the kids' edition the same question comes before voice answers are switched on, and before the
website's link to the grown-up edition, which has no such question of its own.

## Put it on an iPhone

Globe Hopper is a *Progressive Web App*. Installing it needs no App Store, Mac or developer account.

1. Host it (see below) and open the link in **Safari** on the iPhone.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Launch it from the new 🎈 icon. It runs full-screen like a normal app and works offline after the first launch.
   To have Poppy's voice offline everywhere, open ⚙️ Settings → **Save Poppy's voice for offline**.

> No sound? Check the silent switch (or Action button) on the side of the iPhone.

### Updates

The installed app updates itself, and it does so before play starts. Every time it is started, or
brought back to the front on the splash or home screen (phones keep an installed app alive in the
background for days), it asks the server for a newer version. If there is one it is downloaded
straight away behind a "Getting the newest version…" progress bar, and nothing can be tapped until
the app has switched over. Only files that changed are downloaded, so most updates take a moment.

It never keeps anyone waiting for the network: with no connection it opens at once, a check that
takes longer than 6 seconds is abandoned, and a download that fails or stalls lets the game open
on the version already installed and tries again next time. A game in progress is never
interrupted; an update found then is applied back on the home screen. Players, scores and stamps
are kept.

### Hosting it for free with GitHub Pages

1. On GitHub, open the repository → **Settings → Pages** → under *Build and deployment* choose **GitHub Actions**.
2. Push to `main`, or run the **Deploy to GitHub Pages** workflow from the *Actions* tab.
3. The site appears at `https://<your-user>.github.io/<repo-name>/`.

Any static host works too: `npm run build` produces a self-contained `dist/` folder.

## Developing

```bash
npm install
npm run dev        # http://localhost:5173 (also on your Wi-Fi network, for testing on a phone)
npm test           # quiz-logic and data checks (Vitest)
npm run build      # production build in dist/ (includes the offline service worker)
npm run build:test # the same build with the tests' switches, in dist-test/ (see below)
npm run test:e2e   # plays through the game in an emulated iPhone (Playwright); needs both builds first
```

### Project layout

```
src/
  main.ts               app start-up
  core/                 quiz engine, scoring, players/high scores (localStorage), stickers
  community/            world scoreboard, clubs and cloud backup (Supabase client)
  data/                 countries.ts (197 countries + facts), historical.ts, look-alike flags
  edition/              the grown-up edition's wording and line icons
  audio/                sound effects, music, Poppy's voice lines and player
  ui/                   globe (d3-geo on canvas), screens, effects, Poppy the mascot
  sw-template.js        offline service worker
public/
  data/                 world map (TopoJSON), country metadata, historical shapes
  flags/                flag SVGs (today's from flag-icons; historical ones hand-drawn or public domain)
  voice/                Poppy's pre-recorded clips (mp3) + manifest
  voice-atlas/          the grown-up edition's deeper voice (mp3) + manifest
supabase/migrations/    the community database (tables, rules and functions)
ios/                    the native iPhone app (Capacitor)
scripts/                data / icon / voice generators
tests/                  unit (Vitest) and end-to-end (Playwright) tests
```

### Pictures

The app makes its own pictures, so they always match the game:

- `node scripts/make-art.mjs [kids] [atlas] [bible]` photographs the game's own globe, flags and maps for the
  tiles on the home screens and the 27 journey thumbnails (`public/art/`). Run it after changing a map or its colours.
- `python3 scripts/make-land.py` draws the landscapes at the foot of the screens (`src/assets/land-*.svg`).
- `python3 scripts/make-world-relief.py` draws the mountains and valleys of Atlas's globe from heights of the ground.
- `python3 scripts/make-earth.py <folder of NASA pictures> public/earth` prepares the Earth behind Atlas.

`src/ui/picture.ts` shows one of these pictures, or an icon if it cannot be fetched. Each app carries only its
own edition's pictures (`unused` in `vite.config.ts`).

### Accessibility and security

`tests/e2e/access.spec.ts` keeps both in order. For accessibility it plays each edition with the keyboard
alone, runs axe-core (WCAG 2.1 AA) over the main screens, and checks that windows hold on to the focus and
give it back. When adding to the screens:

- use `button()`, `sheet()`, `segmented()` and the rest of `src/ui/components.ts`: names, focus, Escape and the
  arrow keys come with them. Never put a button inside another one.
- anything to tap is at least 44 px each way (40 for the small chips in long lists), and words have a contrast of at least 4.5 to 1.
  axe cannot judge words that sit on a picture or a gradient (the sky, a coloured tile), so measure those by
  hand: a faded tile or `opacity` on small words is how they slip under.
- every `sheet()` has a Close button of its own (top right), as well as Escape and a tap outside it.
- the phone's own Reduce Motion setting is followed whenever it is on (`followCalm` in `src/main.ts`); the
  Calm motion switch in Settings is for everyone else.
- the Explore globe and the Milk and Honey map take the keyboard (`keys: true`): arrows move, + and - zoom,
  Enter picks what is in the ring in the middle. In a game the keys 1 to 4 answer, alone and pressed once;
  Settings has a switch for them where there is a keyboard (people who dictate to their computer need it off).
- Windows High Contrast drops backgrounds and shadows: the `forced-colors` block at the end of
  `src/styles/main.css` gives buttons an edge and the chosen option the system's highlight. A new control
  that shows its state by a fill alone needs a line there.
- a phone held sideways shows a card asking for it to be turned upright, and the game under it is `inert`.
  The screens are laid out for an upright phone (a sideways phone layout does not exist yet); tablets and
  computers are not affected.

For security:

- The website's pages carry a content security policy, written at build time by `contentSecurity()` in
  `vite.config.ts`: only the site's own files may load or run. Something new from another address would have to
  be added there (and to the privacy policy).
- What a player types is only ever put on the screen as text, never as HTML.
- The workflows use actions pinned to an exact commit, and only the steps that need a secret or the right to
  publish have it. To update an action, change the commit and the version in the comment after it.
- `npm audit --omit=dev` must stay at zero. What remains without it is in build tools that only read our own files.

### Changing the content

- **Countries and facts** live in `src/data/countries.ts` and `src/data/historical.ts`.
  Run `npx tsx scripts/check-countries.ts` to validate.
- **Map data**: `npm run data` rebuilds `public/data/world.json`, `meta.json` and the flags.
  `npx tsx scripts/build-historical.ts` rebuilds the historical shapes.
- **Poppy's voice**: after editing any text, run `npm run voice:lines`, then
  `scripts/generate-voice.py` (instructions are at the top of that file). It uses the
  [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) text-to-speech model with the `af_bella`
  voice, and only re-records lines whose text changed. Any line without a recording falls back to the
  phone's own female voice.
- **The grown-up edition's voice** is a second, deeper recording (Kokoro's `am_onyx`, a little slower) in
  `public/voice-atlas`. It holds only the lines that edition says: questions that name a country, facts, and
  places in Explore (no guide's chatter, nothing about an answer), read without the exclamation marks.
  `npm run voice:lines` writes that list to `scripts/out/voice-lines-atlas.json`; record it with
  `scripts/generate-voice.py --lines scripts/out/voice-lines-atlas.json --out public/voice-atlas --voice am_onyx --speed 0.95`
  (plus `--model` and `--voices`). The pronunciation fixes are shared by both voices.
- **How Poppy says a word**: the speech model sometimes guesses wrong, for example reading "live"
  as in "alive" where "birds live here" was meant, or stumbling over a place name. Corrections go in
  `scripts/pronunciations.json`: `words` fixes a word everywhere, `lines` fixes it in one clip (or
  changes that clip's speed, pitch or excitement). Only the affected clips are re-recorded.

## iPhone app (App Store)

The `ios/` folder is a native iPhone app that wraps the same game (built with
[Capacitor](https://capacitorjs.com/)). Everything, including all of Poppy's voice clips, is inside
the app, so it works with no internet (each edition's app carries its own voice only: build with
`VITE_EDITION=kids` or `VITE_EDITION=grownup`, as `npm run ios:sync` and `npm run ios:sync:atlas` do). Voice answers use Apple's own speech recognition.

**Without a Mac:** the "TestFlight upload" workflow (`.github/workflows/testflight.yml`) builds,
signs and uploads the app to App Store Connect from GitHub. Add the four secrets listed at the top of
that file, then run it from *Actions → TestFlight upload → Run workflow*. The step-by-step guide to
publishing, with the store listing text, is in [`store/APP_STORE.md`](store/APP_STORE.md).

**With a Mac** (Xcode and an Apple Developer account):

```bash
npm install
```

```bash
npm run ios:sync
```

```bash
npm run ios:open
```

`ios:sync` builds the game and copies it into the Xcode project; run it again after every change.
In Xcode, pick your team under *Signing & Capabilities*, choose an iPhone and press Run.

- The bundle ID is `com.mikemadaniai.globehopper` (set in `capacitor.config.ts` and the Xcode
  project). Change it before the first upload if you want another: it cannot be changed afterwards.
- The app icon and launch picture are made by `node scripts/make-icons.mjs` from `scripts/assets/icon.svg`.
- The microphone and speech-recognition permission messages are in `ios/App/App/Info.plist`.
- The app is iPhone-only for version 1 (iPads run it in iPhone mode). For a proper iPad layout later, set
  `TARGETED_DEVICE_FAMILY` back to `"1,2"` and add iPad screenshots.
- Apple's privacy manifest is `ios/App/App/PrivacyInfo.xcprivacy`; keep it in step with `public/privacy.html`.

Every push also compiles the app on a Mac in GitHub Actions (`.github/workflows/ios.yml`, "iPhone
app build"). That build is unsigned and for the iOS Simulator only: it proves the project builds in
Xcode, and the zipped app can be downloaded from the run and dragged onto a Simulator. A build for a
real phone or the App Store has to be signed with your Apple Developer account.

**Check on a real iPhone before submitting** (these can't be tested in a browser): the microphone
starting while Poppy is talking, sound coming back after a phone call or Siri, the ring/silent
switch, and the layout around the notch and home bar.

**App Store notes for a children's game**: Apple's Kids category requires a privacy policy, no
third-party analytics or advertising, and a parental gate in front of anything that leaves the app
or creates an account. The game already keeps sign-in, clubs, account deletion and grown-up settings behind
the grown-ups gate (a multiplication question written in words, such as "fourteen times seven"),
collects nothing by default, and offers in-app account deletion.

**Privacy policy**: `public/privacy.html`, one page for all three apps, published at
<https://michaelnmadani.github.io/WorldMap-Flags/privacy.html>. Use this link in App Store Connect and
Google Play (`store/APP_STORE.md` does). If the site moves to a domain of its own (see "Website
hosting"), change the link in both stores at the same time. Each app shows the same page inside
*Settings → About*, in its own colours, so nobody is sent out of the app. Update it whenever what is
stored or sent changes (for example if the community is switched on).

## Android apps

The `android/` folder makes three Android apps from the same game: **Globe Hopper**, **Atlas** and **Lands of Milk and Honey**.
Each carries its own edition only and plays with no internet.

**To try them on a phone:** open the newest green run of *Actions → Android test apps* (signed in to GitHub) and,
under *Artifacts*, download `GlobeHopper.apk`, `Atlas.apk` or `MilkAndHoney.apk`. Open the file on the phone and
allow the browser or file app to install it when Android asks. No Play Store account is needed. A newer file
installs over the older one and keeps the players and scores. They need Android 7 or later.

These are test apps:

- They are signed with a public test key (`android/app/test-signing.keystore`), so Google Play will not take them,
  and their IDs end in `.test`, so they can sit beside the real apps later.
- Nothing can be bought in them: the Explorer Pass button opens the pass at once (`VITE_TEST_BUILD`), so that the
  Challenges can be tried too.

Every push builds all three (`.github/workflows/android.yml`), then starts each one on an Android emulator and
plays a little (`scripts/android-smoke.mjs`): a game, the awards, the Back button, going to the background and
coming back. Screenshots are kept with the run.

**On your own computer** (Android Studio, or the Android SDK with Java 21): build and copy in one edition, then
make its app.

```bash
npm run android:sync
```

```bash
cd android && ./gradlew assembleKidsDebug
```

For the others use `android:sync:atlas` with `assembleAtlasDebug`, and `android:sync:milkhoney` with
`assembleMilkhoneyDebug`. The names, IDs and colours are in `android/app/build.gradle` and
`android/app/src/<app>/res/values/app.xml`; the icons are made by `node scripts/make-android-icons.mjs`.

What Android does differently, and where:

- **Back button** (`src/ui/androidBack.ts`): closes what is open, asks before leaving a game, goes back a screen,
  and on the home screen puts the app away.
- **The phone's own voice** (`src/audio/androidSpeech.ts`): an Android app's web view has none, so a plugin speaks.
- **Voice answers** (`src/audio/listen.ts`): Android's listener stops after a short silence and is started again.
- Lands of Milk and Honey asks for no microphone or payment permission: it uses neither.

**Before Google Play:** a Play Console account, a private signing key, the Explorer Pass set up as a product in
Google Play (`explorer_pass`, `atlas_explorer_pass`), a build without `VITE_TEST_BUILD`, and a store listing.

## Website hosting

The website is built to be served from Vercel as the project **mike-madani-ai**
(<https://mike-madani-ai.vercel.app/>). `vercel.json` holds the build settings, so setting it up is:
Vercel → *Add New… → Project* → import `michaelnmadani/WorldMap-Flags` → name it `mike-madani-ai`
→ *Deploy*. Every push to the default branch then updates the site. A custom domain can be added
later under the project's *Settings → Domains*. GitHub Pages keeps deploying too, as a backup.

## Website and apps

`src/core/platform.ts` decides what each version offers:

| | Website (free) | iPhone and Android apps |
| --- | --- | --- |
| Everyday games on Easy, Medium and Hard, today's countries and Long ago, every region, Explore, Passport, Stickers | ✅ | ✅ |
| One Beat the Clock round a day | ✅ | ✅ |
| Explorer Pass: every Beat the Clock round, Pin Drop, Flag Colours, Neighbours | Described only | One-time purchase |
| Community | Switched off for now | Switched off for now |

The browser tests try the app's screens by setting `window.__GH_APP__` (see `asApp` in
`tests/e2e/game.spec.ts`), and the Explorer Pass with `window.__GH_PASS__` (`withPass`).

**These switches are not in the real thing.** They exist only in a build made for the tests
(`npm run build:test`, which sets `VITE_TEST_HOOKS=1` and writes to `dist-test/`) and while developing
(`npm run dev`); see `src/core/hooks.ts`. The website and the apps are built without them, and without the
community database's address, so nothing typed into a browser's console can open the paid games, stand in
for a purchase or bring the community back. `tests/e2e/release.spec.ts` runs against the real build in
`dist/` and checks exactly that.

## Two editions: kids and grown-up

There are two editions of the maps-and-flags game, built from the same code (a third app from the same
code, Lands of Milk and Honey, has a section of its own below):

| | Kids' edition | Grown-up edition |
| --- | --- | --- |
| Name | Globe Hopper | Globe Hopper Atlas ("Atlas" on the home screen; a working title, set in `src/core/edition.ts`) |
| Website | `index.html` | `atlas.html` |
| Look | Sky, clouds, Poppy the balloon, chunky colourful buttons, confetti | Deep-blue space with stars and a large Earth turning slowly behind the screens; dark see-through panels, a serif for headings, line icons, no mascot, no confetti |
| Words | "Let's fly!", "Balloon-tastic!" | "Start", "Correct" |
| Sound | Music and Poppy's voice on; Poppy cheers or says the answer | Starts quiet: no music, narration off (both can be switched on). A right or wrong answer gets a short sound of its own (a two-note chime, two soft notes down) and is never answered by a voice |
| Voice | Poppy: a bright female voice (`public/voice`) | A deep male voice of its own (`public/voice-atlas`), heard once narration is switched on; the phone-voice option also picks a deeper voice |
| Facts | A fun fact after every answer | Off to begin with; switch on "Show a fact after each answer" on the quiz's setup screen or in Settings → Game |
| A player's picture | An animal | The first letter of their name |

**The same in both:** the quiz engine, every country, flag and fact, the scoring, the levels and
challenges, the Explorer Pass rules, and the community back end.

**Shared:** players, progress (stamps, awards, statistics) and every scoreboard. Both editions read and write
the same save, so a game played in one shows on the high scores in the other. On the website they are two pages
of one site, and Settings → About in each links to the other. Only the settings (sound, narration, display) are
kept per edition.

How an edition is chosen, in order: a browser test asks (`window.__GH_EDITION__`, test builds only), the page says so
(`atlas.html` carries `data-edition="grownup"`), or the app was built as one (`VITE_EDITION=grownup`).

Where the grown-up edition lives:

- `src/core/edition.ts`: which edition is running, the brand names, and `tx()` / `ed()` for wording.
- `src/edition/grownupText.ts`: every reworded line (kids' wording → grown-up wording) and the tidy-up rules.
  A unit test fails if a kids' line is reworded without its twin being updated.
- `src/edition/grownupIcons.ts`: the line icons.
- `src/styles/grownup.css`: the whole theme, scoped to `html.edition-grownup`, so the kids' edition is untouched.
- `src/ui/globe.ts` (`LOOKS`): the globe's colours for each edition.
- `src/ui/relief.ts`: the mountains and valleys on Atlas's globe (Explore, the quizzes and the country cards), shaded
  from real heights and laid over the coloured countries by the graphics chip. Without WebGL the globe stays flat. A
  switch in Settings turns them off. The kids' globe never has them. The pictures are in `public/relief`.
- `src/ui/backdrop.ts`: the stars and the turning Earth. The map is painted once and wrapped round a ball by the
  graphics chip (WebGL), so turning it costs the phone almost nothing; without WebGL a still Earth is shown.
  It turns once in three minutes, stands still when *Reduce motion* is on, and steps aside
  (and stops drawing) while a game or Explore shows its own globe.

**As a second iPhone app.** `npm run ios:sync:atlas` builds the grown-up edition and gives the Xcode project its
own name ("Atlas"), bundle ID (`com.mikemadaniai.globehopper.atlas`), icon and launch picture
(`scripts/ios-edition.mjs`; undo with `git checkout -- ios`). The "iPhone app build" workflow compiles both
apps on every push, and the "TestFlight upload" workflow uploads either one: choose **Atlas (grown-up)** under
"Which app to upload" (it needs its own app record in App Store Connect with that bundle ID first).
On the website it also installs on its own: open `atlas.html` in Safari → Share → Add to Home Screen.
It opens on its own launch picture (the line globe on deep blue), as Lands of Milk and Honey opens on its
honey pin: `public/launch/`, made by `node scripts/make-launch-images.mjs`, which also lists them in
`atlas.html` and `bible.html` (one picture per iPhone screen size; they are not part of the offline download).
Things to know before shipping it:

- It is a separate app on the App Store, with its own listing, screenshots and review. It is not a Kids
  Category app, so it has no grown-ups gate.
- It sells its own Explorer Pass (`atlas_explorer_pass`): App Store product IDs cannot be shared between apps,
  so a pass bought in one app does not open the other.
- **Two apps on one iPhone do not share scoreboards yet.** Each app has its own storage. The website editions
  do share, because they are one site. To share between the two apps, the save has to move to an App Group
  (both apps under the same Apple developer team) or go through the online community sign-in.

## Third edition: Lands of Milk and Honey

A quiz and map of the places and journeys of the Bible, for all ages. It is on the website at `bible.html`
(it installs on its own from Safari → Share → Add to Home Screen as "Milk & Honey"). It is an Android test app
too (see "Android apps"), but not an iPhone app yet.

- **What it covers:** 170 places and 27 journeys: Abraham, Jacob, Joseph, the Exodus, Joshua, Ruth, David, Elijah,
  the exile and return, the birth and ministry of Jesus, the early church and Paul's three journeys and his voyage
  to Rome. Every game, list and journey can be kept to the **Old Testament**, the **New Testament**, or **Both**.
- **Games:** Place Quiz (name the highlighted place), Find the Place (pick the right pin), Story Quiz
  (an event, then where it happened), Journey Quiz (name a journey from its route, or its next stop), and Mixed.
  Easy, Medium and Hard; 10, 20, 30 questions or Survival; an optional timer of 90, 60 or 30 seconds.
- **No question gives its answer away:** a journey whose title names a place on its route ("Paul's voyage to Rome")
  has a second name for questions (`ask` in `journeys.ts`: "Paul's voyage as a prisoner"). The full title comes back
  after the answer, and everywhere else. A unit test checks every journey.
- **The scripture** can be shown below the choices while a question is open: a verse with its reference, and a gap
  where it names the answer. The whole verse comes with the answer. It is off until switched on, on the set-up screen or
  in Settings. Where the book's own name would be the answer (Ephesians for Ephesus), the reference is kept back too.
- **The verses** are the Berean Standard Bible (BSB), which is in the
  [public domain](https://berean.bible/terms.htm), word for word. `verse-choice.ts` holds the verse chosen by hand for
  each line; `npx tsx scripts/make-verses.ts <folder of BSB .usj files>` puts the words in `verses.ts`. They ship with
  the app, so they work offline. Other translations (NIV, ESV and so on) are under copyright and need a licence.
- **Also:** a journeys viewer that follows a route stop by stop, an Explore map, the places collected, scoreboards
  and 32 awards. On the Explore map a journey can be chosen, and its route is drawn over the places.
- **The lie of the land:** every map shows mountains, valleys, plains and deserts, shaded from real heights and named,
  with the smaller rivers of the Holy Land. In a quiz a name that shares a word with a choice is left off. A button on
  the Explore map, or a switch in Settings, turns them off and on. `scripts/make-relief.py`
  draws the pictures and traces the rivers; the names are in `src/bible/data/features.ts`.
- **The writing:** every line is in plain words of our own, with the chapter and verse. Every reference is checked against the King James Version by `npx tsx scripts/check-bible.ts <folder of
  KJV text>`. The telling is neutral, the map has no modern borders, and places whose site is not known for sure
  say so.
- **Sound:** off to begin with. Narration uses the phone's own voice, if it is switched on.
- **Price:** the games, journeys, Explore, places, awards and the basic scores kept on the device are free and will
  stay free. A $2.99 one-time pass is planned for the features still to be added: community scores (scoreboards shared
  online with other players) and the challenges. None of that is built yet, so nothing is locked today.
- **Its own save** (`globe-hopper.bible.save.v1`): players are made afresh, and its scores are its own.

Where it lives: `src/bible/` (data in `src/bible/data/`, screens in `src/bible/screens/`, the parchment map in
`src/bible/map.ts`), `src/styles/bible.css`, `bible.html`, `public/bible.webmanifest` and
`public/data/bible-map.json` (the coastlines, rivers and lakes). The page loads the Bible code only when it is the
Bible edition, so the other two editions do not download it.

**Its look:** morning in "a land flowing with milk and honey" (Exodus 3:8). Land: the hills, olive trees, goats and
clay beehives along the bottom of every screen (`scripts/make-land.py`). Milk: creamy panels with dark brown words.
Honey: the buttons, the drip at the top of the screens and the awards, which are cells of honeycomb that fill as they
are earned. Headings are in Young Serif. The colours are at the top of `src/styles/bible.css`; the app's icon is
`scripts/assets/bible-icon.svg` (then run `make-bible-icons.mjs`, `make-launch-images.mjs` and `make-android-icons.mjs`).

**Its first name** was "Footprints in the Scriptures". Some things nobody sees keep the old name or simply say
"bible" on purpose, because changing them would lose people's progress or their Home Screen icon: the page address
`bible.html`, the save, and the Android app ID (`…globehopper.footprints`).

## Explorer Pass (the paywall)

`src/core/pass.ts` holds everything about it. It is a **non-consumable** in-app purchase with the
product ID `explorer_pass`, bought through Apple's own StoreKit on the phone (the
[`@capgo/native-purchases`](https://github.com/Cap-go/capacitor-native-purchases) plugin), so there is
no payment server and no third-party service, which keeps the app within the Kids category rules.

- Tapping anything locked opens the pass screen (`src/ui/screens/pass.ts`). Buying and "Restore
  purchase" are behind the grown-ups question; the pass is also under *Settings → Explorer Pass*.
- At launch the app asks StoreKit what this Apple Account owns, so refunds lock it again and Family
  Sharing and "Ask to Buy" unlock it when they come through. The answer is remembered on the device.
- To give the pass away, use Apple's promo codes for in-app purchases (App Store Connect → the
  Explorer Pass → Promo Codes). Never sell the pass on the website: Apple does not
  allow unlocking with something bought outside the App Store.
- To change what the pass opens, edit `challengeLocked`, `freeClockLeft` and `PASS_PERKS` in `src/core/pass.ts`.
- On Android a purchase can be reported before it is paid for (cash at a shop, or waiting for a parent's
  approval). `paidFor()` in `src/core/pass.ts` opens the pass only once Google Play says it is paid.

## Community (switched off)

**Switched off for version 1**, on the website and in the apps, so the app collects no data and its
App Store privacy label can say "Data Not Collected". The code is kept: `COMMUNITY_ON` in
`src/community/config.ts` (and its twin in `vite.config.ts`) switches it back on. Until then the
database's address and key are left out of everything that is built, and the pages are not allowed
to reach it. Before switching it on, add the community back to
`public/privacy.html`, `ios/App/App/PrivacyInfo.xcprivacy` and the App Store privacy answers. While it is
on, a grown-up's account can also unlock the Explorer Pass for free (`accountUnlocked()`, the
`gh_unlocks` table).

**To settle before switching it on** (from the December 2026 security review; none of it matters while it is off):

- `gh_join_club` has no limit on wrong club codes: add one, so codes cannot be guessed by trying them all.
- `gh_leaderboard` gives any club's board to whoever knows the club's id, without checking membership. It is
  revoked from everyone for now (`20261223000000_tighten.sql`); add the check before granting it again.
- Scores are whatever the app reports, up to a cap. Fine for a family board; not proof against cheating.
- The online backup holds the whole player, including the name a child typed. The privacy policy says a
  child's typed name never leaves the device: either leave the name out of the backup or change the policy,
  and ask for a parent's consent.
- The sign-in creates an account for any email address that asks for a code. Check the project's email
  rate limits (and consider a CAPTCHA) under *Authentication* in Supabase.
- The Supabase project is shared with other apps, so its sign-in settings affect them too.

A world scoreboard, private clubs (joined with a 6-letter code) and cloud backup, stored in
[Supabase](https://supabase.com/). The connection is set in `.env.production`; without that file
the Community screen says "Coming soon" and the rest of the game is unaffected.

Built for children:

- A grown-up signs in with a code sent by email (in the apps only). Children never have accounts.
- One sign-in covers every player on the device, children and grown-ups: the grown-ups' page lists
  them all, each with their own nickname (up to 8 per account), and can add the whole family to a
  club. On a new phone, signing in with the same email brings the players back.
- Deleting a player in Settings also deletes their nickname, scores and backup online.
- **Free unlocks**: an account listed in the `gh_unlocks` table has Challenges for free (the
  family's own account, testers, gifts). Add one in the Supabase SQL editor:
  `insert into public.gh_unlocks (owner, reason) select id, 'gift' from auth.users where email = '…';`
  The app checks it when the grown-up signs in or opens the grown-ups' page, and remembers it
  offline; signing out or deleting the account removes it from the device.
- Nothing a child types is ever shown to others. Nicknames ("Brave Otter 42") and club names
  ("The Golden Puffins") are put together by the database from fixed word lists, and the picture
  must be one of the game's own. There is no chat.
- Other players see only a nickname, picture, colour and scores.
- Every table has row level security; scores the game could not produce are refused.
- "Delete account" removes the account and everything stored for it.

The Supabase project can be shared with other small games. Everything of Globe Hopper's is named
`gh_…` (tables `gh_explorers`, `gh_scores`, `gh_clubs` and the `gh_…` functions), so another game
only has to pick its own prefix. What cannot be separated is the sign-in: one project has one list
of accounts, so a grown-up's email is the same account in every game there, and "Delete account"
removes that account for all of them.

To connect a different project:

1. Create a Supabase project and run `supabase/migrations/*.sql` in it.
2. In *Authentication → Emails*, put `{{ .Token }}` in the Magic Link and Confirm Signup
   templates, so the email contains a 6-digit code rather than only a link.
3. Put the project's URL and publishable key in `.env.production` (both are safe to publish):

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_KEY=sb_publishable_...
   ```

4. Build and deploy as usual.

Supabase's built-in email only delivers to members of the Supabase organisation, a few messages an
hour. For other families to sign in, connect an email service under *Authentication → SMTP Settings*.

The browser tests never call the real database: they answer the community's requests themselves.

## Credits

- The mountains and valleys on Atlas's globe: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), from GMTED2010 and SRTM (U.S. Geological Survey) and ETOPO1 (NOAA).
- The Earth and the city lights behind Atlas: NASA Visible Earth (public domain), from the copies packaged in [three-globe](https://github.com/vasturiano/three-globe).
- Map data: [Natural Earth](https://www.naturalearthdata.com/) (public domain), via [world-atlas](https://github.com/topojson/world-atlas) and [us-atlas](https://github.com/topojson/us-atlas).
- Flags of today's countries: [flag-icons](https://github.com/lipis/flag-icons) (MIT).
- Historical flags: most are drawn for this project. Ten with detailed emblems (Siam, Persia, the Empire of Brazil,
  Qing China, the Korean Empire, the Kingdom of Laos, Sarawak, Abyssinia, the Kingdom of Portugal and the Kingdom of
  Afghanistan) are adapted from public-domain artwork on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Historical_flags).
  The choice of flags was checked against Commons and [flaglog.com](https://flaglog.com/historical).
  The 301 quiet flags are public-domain or CC0 artwork from Wikimedia Commons, each listed with its source in
  [docs/historical-flags.md](docs/historical-flags.md) (most were converted to 640×480 WebP), plus 16 drawn for this
  project where Commons only has share-alike artwork (simple designs such as Chile's 1817 tricolour, the Far Eastern
  Republic and Peru's 1822 flags).
  Their maps use [Natural Earth](https://www.naturalearthdata.com/) admin-1 provinces (public domain), extracted by
  `scripts/extract-admin1.ts`.
- Poppy's voice and the grown-up edition's voice: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) text-to-speech (Apache 2.0).
- Fonts (all SIL Open Font License, via Fontsource): Fredoka and Nunito in Globe Hopper; Inter and Source Serif 4
  in Atlas; Inter, Source Serif 4 and Young Serif in Lands of Milk and Honey.
- The licence texts that have to travel with the apps are in `public/licences.txt`, linked from
  *Settings → About* in each app.
- Lands of Milk and Honey: place positions from the [OpenBible.info Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data) (CC BY 4.0); scripture from the [Berean Standard Bible](https://berean.bible) (public domain); references checked against the King James Version (public domain); heights from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/): SRTM and GMTED2010 (U.S. Geological Survey), ETOPO1 (NOAA) and EU-DEM (produced using Copernicus data and information funded by the European Union); Source Serif 4 and Inter fonts (SIL Open Font License).
- Globe rendering: [d3-geo](https://github.com/d3/d3-geo) and [topojson-client](https://github.com/topojson/topojson-client).
