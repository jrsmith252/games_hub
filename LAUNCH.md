# Launching Kettle Break on the App Store and Google Play

Everything the apps need is in this repository:

| What | Where |
|---|---|
| App settings (name, ID `uk.jrsmith.kettlebreak`) | `capacitor.config.json` |
| iPhone project (open in Xcode) | `ios/` |
| Android project (open in Android Studio) | `android/` |
| Icon and launch-screen artwork | `assets/` (regenerate native icons with `npm run icons`) |
| Store screenshots | `store/ios/` (1320 × 2868) and `store/android/` (1080 × 1920, plus `feature-graphic.png`) |
| Help page (the stores' "Support URL") | https://jrsmith252.github.io/games_hub/support.html |
| Privacy policy | https://jrsmith252.github.io/games_hub/privacy.html |

The apps contain the same files as the website (`npm run build:app` gathers them into `www/`). After changing a game,
publish the website as usual, then build and upload a new app version (below).

---

## 1. One-time setup on your Mac

1. **Xcode**: install it from the Mac App Store (it's large). Open it once, accept the licence, and let it install the iOS platform.
2. **Node.js 24 (LTS)**: download the macOS installer from nodejs.org.
3. **Git**: in Terminal run `xcode-select --install` (skip if it says it's already installed).
4. **Get the project**: in Terminal:
   ```
   git clone https://github.com/jrsmith252/games_hub.git
   cd games_hub
   npm install
   ```
   Later, to pick up changes: `cd games_hub && git pull && npm install`.
5. **Sign in to Xcode** once your Apple Developer membership is active: Xcode → Settings → Accounts → **+** → Apple ID.

## 2. Try it on your iPhone

1. In Terminal, in the `games_hub` folder: `npm run ios`. This gathers the files and opens the project in Xcode.
2. In Xcode, click **App** at the top of the left-hand list, then the **Signing & Capabilities** tab:
   - tick **Automatically manage signing**
   - **Team**: your name (Personal Team won't upload, it must be your paid membership)
   - **Bundle Identifier** should read `uk.jrsmith.kettlebreak`
3. Plug your iPhone in with a cable, choose it in the device menu at the top of Xcode, and press **▶**.
   The first time, the iPhone asks you to turn on **Developer Mode** (Settings → Privacy & Security → Developer Mode) and restart.
4. Play through a few games: the daily page, an archive day, sharing a result, and a game with a pop-up.

## 3. Create the app in App Store Connect

At appstoreconnect.apple.com → **Apps** → **+** → **New App**:

- Platform: **iOS**
- Name: **Kettle Break: Daily Puzzles** (if it's taken, try **Kettle Break – Puzzles & Cards**)
- Primary language: **English (UK)**
- Bundle ID: **uk.jrsmith.kettlebreak** (it appears once you've opened the project in Xcode with your team, or register it at developer.apple.com → Identifiers)
- SKU: **kettlebreak**

Then fill in each section (texts to paste are in section 7):

- **App Information**: category **Games**, subcategories **Puzzle** and **Word**. Content rights: no third-party content.
- **Pricing and Availability**: **Free**, all countries.
- **App Privacy**: privacy policy URL as above, then **Data Collection → Yes**, and add:
  - **Usage Data → Product Interaction**: used for **Analytics**; **not linked** to the user's identity; **not used for tracking**.
  - **Identifiers → Device ID**: the app makes a random number on first launch to count players (it's not the phone's advertising ID). Used for **Analytics**; **not linked**; **not used for tracking**.
- **Age Rating**: answer **None / No** to everything. It comes out **4+**.
- **Version 1.0** page: screenshots from `store/ios/` (drag in all seven, in order), promotional text, description, keywords, support URL, copyright `2027 <your full name>`.

## 4. Upload and submit the iPhone app

1. In Xcode choose **Any iOS Device (arm64)** in the device menu.
2. **Product → Archive**. When it finishes, the Organizer opens: **Distribute App → App Store Connect → Distribute**.
3. Wait 15–30 minutes for the build to process (you'll get an email). You can try it through **TestFlight** first.
4. On the Version 1.0 page, under **Build**, pick the build, then **Add for Review** → **Submit**.
5. Release option: **Manually release this version**. Once approved, press **Release** on 1 January.

Apple's review usually takes a day or two. Submit by about 22 December to allow for one round of changes before the holidays.

**Every later update**: change **Version** (e.g. 1.0.1) and **Build** (2, 3, …) on Xcode's **General** tab, then repeat step 4.

## 5. Google Play (Android)

Google requires new personal developer accounts to run a **closed test with at least 12 testers, opted in for 14 days in a row**, before the app can go public. Start as soon as you can.

1. **Account**: play.google.com/console → sign up as an individual ($25), verify your identity.
2. **Android Studio**: download from developer.android.com/studio. Then in Terminal: `npm run android` (opens the project).
3. **Signed bundle**: Build → **Generate Signed App Bundle or APK** → **Android App Bundle** → **Create new** key store.
   **Back up the key store file and its passwords** somewhere safe (e.g. a password manager): every future update must be signed with it.
   Choose **release**; the file appears in `android/app/release/app-release.aab`.
4. **Play Console → Create app**: name **Kettle Break: Daily Puzzles**, English (UK), **Game**, **Free**.
5. **Testing → Closed testing → Create track**: upload the `.aab`, add your testers' Gmail addresses (or a Google Group), save, then send them the **opt-in link**. Each tester must accept and install it. Ask 15–20 people so you stay above 12.
6. While the 14 days run, complete **Dashboard → Set up your app**:
   - **Store listing**: texts from section 7, icon `icons/icon-512.png`, feature graphic `store/android/feature-graphic.png`, phone screenshots `store/android/`.
   - **Privacy policy**: the URL above.
   - **App access**: all functionality available without special access.
   - **Ads**: no ads.
   - **Content rating**: fill in the questionnaire (no violence, no gambling, no chat). It comes out as Everyone / PEGI 3.
   - **Target audience**: **13 and over**. (Picking younger ages brings in Google's Families rules, which need extra review of the analytics.)
   - **Data safety**: collects **App activity → App interactions** and **Device or other IDs**, for **Analytics**, **not shared**, **encrypted in transit**, collection is **optional** (players can switch it off on the privacy page), no way to request deletion as nothing identifies the user.
7. After 14 days with 12 or more testers: **Apply for production access**, answer the questions about your test, then create a **Production** release with the same bundle.

## 6. Checklist for launch day

- [ ] iPhone build approved and released
- [ ] Android closed test running (12+ testers, day count noted)
- [ ] Website shows Kettle Break and Daily #1 on 1 January
- [ ] Statistics arriving in PostHog with `platform` = `ios` / `android` (filter on that property)

## 7. Store texts

**Name** (30 characters): `Kettle Break: Daily Puzzles`

**Subtitle** (App Store, 30): `Word, logic & card games`

**Short description** (Google Play, 80): `Calm daily puzzles, word games and card games. No ads, no coins, works offline.`

**Promotional text** (App Store, 170):
`New puzzles every day, the same for everyone. Missed one? Play it from the archive and keep your streak going. No ads, ever.`

**Keywords** (App Store, 100, no spaces after commas):
`puzzle,daily,word,logic,solitaire,freecell,spider,sudoku,brain,relaxing,offline,cards,streak,wordle`

**Description**:

```
Kettle Break is a calm collection of puzzles, word games and card games for the few minutes while the kettle boils. No ads, no coins, no accounts: just good games.

NEW CHALLENGES EVERY DAY
The same puzzles for everyone, every day:
• Trickle: place the ramps so the water reaches every garden
• Spot On: lay the dominoes so every rule is met
• Spot Trio: fit the dice pieces so every area meets its rule
• Kingdoms: crown every row, column and kingdom, with no two crowns touching
• Leaf & Drop: balance the leaves and drops in every row and column
• Crackword: find the hidden word in six guesses, at 4, 5 and 6 letters
• Fourfold: crack four words at once

FAIR BY DESIGN
Every daily puzzle is checked by a solver before it's released, so each one can be won without guessing.

NEVER MISS A DAY
Missed one? Play it from the archive: it still counts towards your streak. Track your current and longest streaks for every game.

27 GAMES TO PLAY ANY TIME
FreeCell, Solitaire, Spider, Pyramid and TriPeaks, Deduce logic grids, Sudoku, Word Search, Mine Finder, Kindred, Kingdoms, Way Out, Moving In and more, with endless levels and deals to work through.

MADE TO BE COMFORTABLE
Colour-blind friendly colours, large tap targets, light on battery, and it all works offline.

PRIVATE
Your progress stays on your phone. We collect only anonymous play statistics to learn which games people enjoy, and you can switch them off.
```

**What's New** (version 1.0): `Welcome to Kettle Break!`
