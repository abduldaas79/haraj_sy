# Haraj Syria — MVP plan (Google Play)

Goal: turn the static Arabic classifieds demo into a real, shared marketplace
and publish it as a free Android app on Google Play, keeping the website as a
fallback for users in Syria.

## Architecture

```
www/                      Single source for website + Android app (no build step)
www/index.html, styles.css  Arabic RTL UI, Android 16 safe-area insets
www/config.js             Supabase URL + anon key placeholders, SYP/USD sort rate
www/helpers.js            Pure, tested helpers (Arabic search normalization,
                          currency-aware price sort, Arabic plurals, storage validation)
www/api.js                Dependency-free fetch client for Supabase
www/app.js                UI logic; demo mode when config is empty,
                          backend mode when Supabase is configured
www/terms.html, privacy.html  Arabic legal drafts (placeholders to fill)
capacitor.config.json     Capacitor 8 config (appId placeholder, webDir www)
android/                  Generated Android project, target/compile SDK 36, minSdk 24
assets/                   Source icon (512/1024) + splash
.github/workflows/        Android CI (debug APK + unsigned release AAB)
supabase/migrations/      Postgres schema + Row Level Security + storage policies
supabase/functions/       delete-account Edge Function (Play requirement)
tests/                    node:test suites for helpers + api client
```

Backend: **Supabase** (Postgres + Auth + Storage). Tables: `profiles`,
`listings` (8 categories, 14 governorates, USD/SYP, status active/sold/removed,
normalized `search_text` with trigram index), `listing_images`, `favourites`,
`reports`, `blocks`, `terms_acceptances`. RLS: public reads active listings
only; owners manage their own; favourites/reports/blocks/terms are private to
each user; moderation happens via the Supabase dashboard / service role.
Images live in the public-read `listing-images` bucket, writable only inside
each user's own folder (`<user_id>/<listing_id>/...`).

The anon key in `www/config.js` is safe to publish — RLS is the security boundary.
The `service_role` key must never enter the repo or the client.

## Phase 1 — backend foundation ✅ (this branch: `mvp/backend-foundation`)

- Fixed the code-review bugs:
  - price sorting normalizes $ vs ل.س with a labelled approximate rate
    (`sypPerUsd` in `www/config.js`, sorting only — displayed prices unchanged)
  - Arabic search normalization (إ/أ/آ→ا, ة→ه, ي/ى, diacritics, tatweel,
    Arabic-Indic digits) and search covers category + governorate names
  - keyboard: card title is a real button, favourite heart is a separate
    button (Enter/Space work, no nested-interactive pattern); modals move
    focus in, trap Tab, close on Escape, and return focus on close
  - `localStorage` shapes are validated so corrupt data cannot crash init;
    save failures surface to the user instead of a false success toast;
    users can delete their own locally-posted ads
  - Arabic pluralization via `Intl.RelativeTimeFormat('ar')` + correct
    results-count forms
  - inline SVG favicon, Open Graph meta, `:focus-visible` styles,
    `prefers-reduced-motion` handling
- Supabase schema + RLS + storage policies (`supabase/migrations/0001_init.sql`)
- `delete-account` Edge Function (deletes user data, images, and auth user)
- `api.js` client: auth, listings CRUD, image upload, favourites, reports,
  blocks, terms acceptance, account deletion
- UI wiring: sign-in/out + auth modal, terms checkbox before posting
  (backend mode), photo + contact-phone fields, report/block in listing
  detail, delete-my-ad; demo mode unchanged when config is empty
- Arabic `terms.html` / `privacy.html` drafts with explicit placeholders
- Tests: `npm test` (node:test, no dependencies)

**Not done yet:** no live Supabase project, no Android build, no Play listing.
This phase is foundation only — the app is not publishable yet.

## Phase 2 — go live on the backend

1. Mahmoud creates the Supabase project (see blockers) and applies
   `0001_init.sql`; deploy the Edge Function:
   `supabase functions deploy delete-account`
2. Fill `www/config.js` with the project URL + anon key; remove sample-data
   assumptions; seed a few real listings; test end-to-end from inside Syria
   (reachability of `*.supabase.co`) with real testers.
3. Moderation routine: review `reports` in the dashboard, remove listings /
   ban users; decide response-time commitment for the Play UGC policy
   (terms acceptance, in-app reporting + blocking are already wired).
4. Host the website + legal pages on a real domain over HTTPS
   (privacy policy URL is required by Play Console).
5. Fill legal placeholders (operator name, contact email, effective date)
   and get the drafts reviewed.

## Phase 3 — Android app (Capacitor) — 2a scaffold done ✅, signing/device pending

Done in phase 2a (same branch `mvp/backend-foundation`):

- Web assets moved to `www/` as the single source for site + app (no
  duplicated copies). **GitHub Pages implication:** Pages serving the repo
  root will no longer find `index.html`; publish `www/` (folder/branch
  setting or custom domain hosting — a domain is needed for the Play
  privacy-policy URL anyway).
- Capacitor 8.7.1 (`@capacitor/core`, `@capacitor/android`, CLI devDep),
  `capacitor.config.json`: appName "حراج سوريا", webDir `www`, green
  background. **`appId` `io.github.abduldaas79.harajsy` is a PLACEHOLDER —
  it is permanent after the first Play upload, so finalize brand + appId
  before uploading anything.**
- Generated `android/` project: target/compile SDK **36** (Android 16),
  minSdk 24, label "حراج سوريا", `supportsRtl`, only `INTERNET`
  permission (photo picking via web file input needs no storage
  permission). Edge-to-edge safe-area CSS added (`viewport-fit=cover`,
  `env(safe-area-inset-*)` on header/footer/toast/modals).
- Icon (green rounded square, white ح) + splash generated from the existing
  logo: adaptive icon foreground/background, legacy + round mipmaps,
  splash drawables, source art in `assets/`.
- CI `.github/workflows/android.yml`: on push to `mvp/**` + manual dispatch;
  Node 22 + JDK 21, `npm ci`, `npm test`, `cap sync`, Gradle
  `assembleDebug bundleRelease`, uploads debug APK + **unsigned** release
  AAB as artifacts (14-day retention). **These artifacts are for testing
  only, not Play upload.** Optional signing step runs only if GitHub
  secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` exist; the workflow succeeds
  without them. CI is the first real Android compile — it has not run
  until the push that adds it.
- Versions: `versionCode` 1 (must increase on every Play upload, never
  decrease), `versionName` `0.3.0` (semver-ish, user-facing).

Still pending in this phase:

- **Signing keystore custody (Mahmoud):** no keystore has been generated.
  Mahmoud must create the upload keystore himself, back it up securely
  outside git (password manager + offline copy), and only then provide it
  to CI via secrets. Losing the upload key makes updates painful/impossible
  without Google intervention; Play App Signing holds the final app
  signing key, but the upload key is still yours to protect.
- Final brand name + final `appId` (see blockers), then regenerate/rename
  package before first upload.
- Test on a real Android device (RTL, photo upload, auth, deletion,
  report/block — Play reviewers test these), incl. Android 16 edge-to-edge.
- Local build needs Node 22+, JDK 21, Android Studio; abudpc currently has
  Node 18 and no Java/SDK, so CI is the build path for now.

## Phase 4 — Google Play release

- Play Console developer account: **US$25 one-time**, identity verification.
- New **personal** accounts (created after 13 Nov 2023) must run a closed
  test with **≥12 testers opted in for 14 continuous days** before production
  access — recruit testers early; this is the long pole.
- Store listing (Arabic first): title, short/full description, icon,
  screenshots, feature graphic; content rating questionnaire; Data Safety
  form matching `privacy.html`; account-deletion declaration (in-app +
  web instructions); UGC declarations; target audience 18+.
- **Syria distribution caveat:** Play access inside Syria is unreliable and
  paid apps / in-app purchases are not officially available there. Launch
  **free, no in-app purchases**, and keep the website (PWA/direct link) as
  the fallback channel for users in Syria. Do not promise Play availability
  inside Syria in the listing.

## Blockers — need Mahmoud

1. **Supabase project:** create it (free tier is fine to start), apply the
   migration, and provide the project URL + anon key for `www/config.js`.
   (Never share the `service_role` key or database password in chat/repo.)
2. **Play developer account:** do you already have one? Personal or
   organization, and in which country? (Determines the 12-tester rule and
   what identity/address is shown publicly.)
3. **12 closed-test testers** with Android phones + Google accounts, willing
   to stay opted in for 14 days.
4. **Final brand name:** "حراج سوريا / Haraj Syria" is crowded on Play
   (several similar apps already exist). Pick a distinctive name before
   fixing the package id, icon, and store listing.
5. **Legal identity:** operator name + contact email (+ address if required)
   for `terms.html` / `privacy.html` and the Play listing; domain for
   hosting the site and legal pages.
6. **Moderation commitment:** who reviews reports, and how fast — required
   in practice by Play's user-generated-content policy.
