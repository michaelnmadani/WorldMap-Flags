# Publishing Globe Hopper on the App Store

This file has the steps to publish, in order, and the text to paste into App Store Connect.

## 1. Apple account setup (one time)

1. **Join the Apple Developer Program** ($99 a year) at developer.apple.com/programs. Enrol as an
   individual unless you have a company with a D-U-N-S number. Approval takes 1–2 days.
2. In **App Store Connect → Business**, sign the **Paid Apps Agreement** and add your bank and tax
   details. In-app purchases do not work, even in TestFlight, until this is done and shows "Active".
3. Optional but worth it: apply for the **App Store Small Business Program**
   (developer.apple.com/app-store/small-business-program). Apple then keeps 15% instead of 30%.

## 2. Create the app

1. **developer.apple.com → Certificates, IDs & Profiles → Identifiers → +**: App ID, bundle ID
   `com.mikemadaniai.globehopper`, name "Globe Hopper". Turn on **In-App Purchase** (on by default).
2. **App Store Connect → Apps → + → New App**: platform iOS, name **Globe Hopper**, primary language
   English (U.S.), the bundle ID above, SKU `globehopper`, full access.
   If the name is taken, use **Globe Hopper: Maps & Flags**.

## 3. Create the Explorer Pass

App Store Connect → your app → **Monetization → In-App Purchases → +**

| Field | Value |
| --- | --- |
| Type | **Non-Consumable** |
| Reference name | Explorer Pass |
| Product ID | `explorer_pass` (must match `PASS_PRODUCT` in `src/core/pass.ts`) |
| Price | $2.99 (Tier for USD 2.99; other countries follow automatically) |
| Family Sharing | **Turn on** |
| Display name | Explorer Pass |
| Description (≤55 chars) | Unlimited Beat the Clock and three challenge games |
| Review screenshot | `store/screenshots/review/explorer-pass.png` |
| Review notes | The pass screen opens from Settings → Explorer Pass, or by tapping any 🔒. The grown-ups question shows its own sum on screen. |

The first in-app purchase must be submitted **together with the first app version**: on the version
page, under "In-App Purchases and Subscriptions", select Explorer Pass before you submit.

## 4. Upload a build (no Mac needed)

1. **App Store Connect → Users and Access → Integrations → App Store Connect API → +**: name it
   "GitHub", access **Admin** (Admin is needed so the build can create its own signing certificate).
   Download the `.p8` file (you can only download it once) and note the **Key ID** and **Issuer ID**.
2. **GitHub → the repository → Settings → Secrets and variables → Actions → New repository secret**,
   four times:
   - `APPLE_TEAM_ID`: your Team ID (developer.apple.com → Account → Membership details)
   - `ASC_KEY_ID`: the Key ID
   - `ASC_ISSUER_ID`: the Issuer ID
   - `ASC_KEY_P8`: open the `.p8` file in a text editor and paste all of it, including the
     `-----BEGIN PRIVATE KEY-----` lines
3. **GitHub → Actions → TestFlight upload → Run workflow**. Leave the version as 1.0. It takes about
   15 minutes; the build then appears in App Store Connect → TestFlight after another 10–30 minutes
   of processing.
4. In TestFlight, answer the export compliance question: the app uses only standard encryption
   (HTTPS), so choose "None of the algorithms mentioned above". To skip this question on future
   builds, add `ITSAppUsesNonExemptEncryption` = NO to `ios/App/App/Info.plist`.

## 5. Test it on your iPhone

1. Install **TestFlight** from the App Store, then add yourself under TestFlight → Internal Testing.
2. Purchases in TestFlight are free and use a test account; nothing is charged. Check:
   - Pin Drop, Flag Colours and Neighbours show 🔒, and one Beat the Clock round works, then locks until tomorrow. The Hard level and Long ago are free.
   - Buying the pass (after the grown-ups question) unlocks everything at once.
   - Delete the app, reinstall it, tap **Restore purchase**: it unlocks again.
   - Settings → Explorer Pass shows that it is owned.

## 6. The store listing

**App information**

- Name: Globe Hopper
- Subtitle (≤30): `Maps & flags quiz for kids`
- Category: **Education**, secondary **Games → Educational** (optional)
- Kids category: **Yes, ages 6–8** (the questions suit 6–11; 6–8 is where the parents look)
- Content rights: no third-party content needing rights (the map data is public domain; the flag pictures are
  flag-icons, MIT licence, and public-domain artwork from Wikimedia Commons; the credits are in Settings → About)
- Age rating questionnaire: answer "None" to everything; unrestricted web access **No**; the result is **4+**
- Support URL: https://michaelnmadani.github.io/WorldMap-Flags/privacy.html
- Marketing URL: https://michaelnmadani.github.io/WorldMap-Flags/
- Privacy Policy URL: https://michaelnmadani.github.io/WorldMap-Flags/privacy.html
- Copyright: 2026 Mike Madani

**Promotional text (≤170, can change any time)**

> Fly around a real 3D globe with Poppy and learn every country and flag in the world. Short games,
> fun facts, stamps and stickers. No ads, ever.

**Description**

> Globe Hopper is a friendly maps-and-flags game for curious kids.
>
> Poppy the hot-air balloon takes your child around a real 3D globe. Spot the glowing country, name the
> flag, find the right flag and mix it all up. Every answer comes with a short fun fact, read
> aloud, so kids learn something new each round.
>
> FOUR EVERYDAY GAMES
> • Map Quiz: which country is glowing?
> • Flag Quiz: whose flag is this?
> • Flag Finder: tap the right flag
> • Mix It Up: a bit of everything
>
> EXPLORE AT THEIR OWN PACE
> • Spin the globe and tap any country to hear about it
> • Collect a passport stamp for every country they learn
> • Earn stickers for streaks and milestones
> • Play the whole world or one region at a time
>
> MADE FOR KIDS
> • No ads and no tracking
> • Big buttons, clear text and facts read aloud
> • Easy, Medium and Hard levels grow with your child
> • Parent questions guard purchases and settings
>
> EXPLORER PASS (one-time purchase, shared with your family)
> • Beat the Clock as often as you like (one free round every day)
> • Pin Drop: how far away is the mystery country?
> • Flag Colours: whose flag has this much of each colour?
> • Neighbours: which country is next door?
>
> One payment, no subscription.

**Keywords (≤100, no spaces)**

```
geography,countries,flags,capitals,world map,globe,continents,kids,learn,atlas,quiz,school
```

**Screenshots (6.9" iPhone, 1320 × 2868)**: upload the seven files in `store/screenshots/iphone-6.9/`
in order. App Store Connect scales them down for the smaller iPhones. No iPad screenshots are needed
because version 1 is iPhone-only.

**App Review information**

- Sign-in required: **No** (the app has no accounts)
- Contact email: mike.madani.ai@gmail.com
- Notes:

> Globe Hopper is a geography game for children. There are no accounts, and the app collects no data.
>
> Explorer Pass (non-consumable, explorer_pass): tap any locked item (🔒), or Settings → Explorer
> Pass. Purchases and Restore are behind a grown-ups question; the sum to solve is shown on screen.
>
> One Beat the Clock round is free each day; after that it shows "Free again tomorrow".
>
> Voice answers are optional and off until a grown-up switches them on (behind the same grown-ups
> question). They use Apple's speech recognition, which may send the audio to Apple to be recognised, as
> the permission texts and the privacy policy say. The app itself records and keeps nothing.

## 7. App Privacy (the "nutrition label")

App Store Connect → your app → **App Privacy → Get Started**. "Do you or your third-party partners
collect data from this app?" **No**. The label then reads **Data Not Collected**.

That is accurate because everything stays on the phone: there is no sign-in, and purchases go through
Apple, not the app. This matches `ios/App/App/PrivacyInfo.xcprivacy` and `public/privacy.html`. If the
community is ever switched back on, this answer has to change.

## 8. Submit

On the 1.0 version page: pick the TestFlight build, add the Explorer Pass under In-App Purchases,
check the listing, then **Add for Review → Submit**. Kids apps get a closer look; the first review
usually takes 1–3 days. If it is rejected, the message says why, and you can reply in App Store
Connect.

## Later

- **Updates:** run the TestFlight workflow again with a new version (1.1, 1.2 …); the build number
  goes up by itself.
- **iPad:** set `TARGETED_DEVICE_FAMILY` to `"1,2"` in the Xcode project, check the layout on an iPad
  and add 13" iPad screenshots.

## The grown-up edition ("Atlas") as a second app

The grown-up edition (README, "Two editions: kids and grown-up") can be shipped as its own app from the same code. It needs its own
copy of steps 2 to 8:

- **App**: a new app record with bundle ID `com.mikemadaniai.globehopper.atlas`, named for example
  "Globe Hopper Atlas". Category: Education or Trivia. Not "Made for Kids".
- **Explorer Pass**: a new non-consumable with product ID `atlas_explorer_pass` (same price and Family Sharing).
  A pass bought in Globe Hopper does not carry over; Apple does not let two apps share one product.
- **Build**: run the "TestFlight upload" workflow and choose **Atlas (grown-up)** under "Which app to upload"
  (the same four secrets; the app record above must exist first). On a Mac: `npm run ios:sync:atlas`, then
  archive in Xcode as usual.
- **Just to try it on your own phone**, no App Store Connect needed: open the website's `atlas.html` in Safari →
  Share → Add to Home Screen. It installs as "Atlas" with its own icon, next to Globe Hopper.
- **Icon and launch picture**: `store/atlas/` (placeholders: a line globe on dark blue).
- **Screenshots and listing text**: not made yet.
- **Scoreboards**: the two apps keep separate saves on a phone until the save is moved to an App Group
  (see the README). On the website the two editions already share everything.

## Lands of Milk and Honey as a third app

The Bible edition (README, "Third edition: Lands of Milk and Honey") is on the website (`bible.html`) and is an
Android test app. It is **not an iPhone app yet**. To make it one:

- **Project**: `scripts/ios-edition.mjs` only knows Atlas. Teach it a third edition (name "Milk & Honey", a
  bundle ID such as `com.mikemadaniai.milkandhoney`, its icon and launch picture), add
  `ios:sync:milkhoney` to `package.json` and a third entry to the matrix in `.github/workflows/ios.yml`
  and the choice in `testflight.yml`.
- **App record**: a new app in App Store Connect with that bundle ID. Category: Education or Reference.
  Not "Made for Kids" (it is for all ages, and has no grown-ups gate).
- **Nothing to sell**: it has no Explorer Pass, so skip steps 3 and 4 (no in-app purchase, no paid-apps agreement
  needed for it).
- **Privacy**: the same policy page and the same answer, "Data Not Collected".
- **Listing text, screenshots and the 1024 px icon**: not made yet. Credit the Berean Standard Bible and
  OpenBible.info in the description, as Settings → About does.
- **On Android** its application ID ends in `.footprints` (the app's first working title). An ID cannot be
  changed once an app is on Google Play, so decide before the first upload whether to keep it.
