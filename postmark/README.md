# Run Postmark

![Postmark, a travel journal with a Kyoto photo stamp on a globe](../assets/cover.jpg)

[Follow the prompts from the walkthrough](PROMPTS.md) · [Start with your own app idea](../README.md)

Postmark is the Expo SDK 58 travel journal from the walkthrough. Sign up, tap **+**, find a city and write a dispatch. Add up to eight photos and an optional voice note. Put the photo you want on the stamp first. You can also save text on its own. Open **Issues**, pull down to refresh, or tap a stamp on the globe. **Passport** collects your stamps. Your journal starts empty.

**You'll need your own Supabase backend.** The code includes a database migration, private Storage, email/password auth and a server function for deleting your own account. No demo credentials, AI key or shared database come with the download.

## Get the code

Use Node 22.22 or a compatible newer LTS, npm and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) on your PATH. I tested CLI 2.95.4. Use a compatible version of [Expo Go](https://expo.dev/go) or a development build. Open a terminal in the downloaded folder or clone it.

```sh
git clone https://github.com/torij2294/build-an-app.git
cd build-an-app/postmark
npm ci
```

If you downloaded a ZIP, open the `postmark` folder and just run `npm ci`. Choose **one** backend below.

## A. Local setup for iOS Simulator and Android Emulator

Install and start Docker. In terminal one, from `postmark/`, run the following commands.

```sh
supabase start
npm run setup:local
supabase functions serve
```

Leave that terminal running. The local CLI applies [both migrations](supabase/migrations/) on a fresh stack. Our API uses port 55321. The setup script reads `supabase status` and writes only the local API URL and publishable key to a new ignored `.env.local`. It refuses to overwrite an existing file. Keep raw CLI output private. Local email confirmation is disabled for isolated testing.

In terminal two, also from `postmark/`, run the checks and start Expo.

```sh
npm run test:local
npx expo start --go
```

Press `i` for an installed iOS Simulator on macOS. For Android, boot your emulator and run `adb reverse tcp:55321 tcp:55321` before pressing `a`. If using Metro on localhost, also reverse its port. A physical phone cannot reach your laptop via `127.0.0.1`. Use option B to try it on your phone.

When you're done, stop the two foreground commands with Ctrl+C. Run `supabase stop --project-id postmark-build-an-app` to stop this local stack.

## B. Hosted setup for a phone

1. Create a **new, empty development project** in [Supabase](https://supabase.com/dashboard/). Enable email/password sign-up. Set the Auth site URL and approved redirects. For email confirmation, use a working link destination and configure your email provider before inviting testers. [Delivery setup](https://supabase.com/docs/guides/auth/auth-smtp)
2. From `postmark/`, review the migrations and function. Substitute your own development project ID. Verify the target in the CLI before accepting any changes. These commands write to that hosted project.

```sh
supabase login
supabase link --project-ref YOUR_DEV_PROJECT_REF
supabase db push --dry-run
supabase db push
supabase functions deploy delete-account
```

3. Copy [.env.example](.env.example) to `.env.local`. Enter the project URL as `EXPO_PUBLIC_SUPABASE_URL` and **publishable** key as `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Connect dialog. Never put an admin secret or database password in the app. The function uses server-provided environment variables. Check its [authentication and reauthentication logic](supabase/functions/delete-account/index.ts) before deploying.
4. Run `npx expo start --go`, scan the QR code and choose **Create an account**. Confirm the email when prompted, then return and sign in. Use an address you control. If your Expo Go version doesn't support SDK 58, use a [matching development build](../recommendations/preview.md).
5. Under the account icon on the globe, check the profile, export, sign-out and deletion controls. Delete only your disposable account when testing. Don't run the automated local suite against a hosted project.

## A test you can do in two minutes

1. Create an account. Confirm the app shows your empty globe.
2. Tap **+**. Enter Venice and Italy. Try **Find on the globe**. If geocoding isn't available, type latitude `45.44` and longitude `12.32`. Add a title and type a couple of lines under Memory. Check the last line stays above the keyboard.
3. Add a nonpersonal photo or a short voice note if you want. Save. Close and reopen, then find it in Issues. Open the dispatch and play any saved audio.
4. Sign in on another device, edit the dispatch and save. Pull down in Issues on the original phone and open it again. Try a second account and confirm it's empty.
5. Try canceling an edit, deleting a dispatch and deleting the test account. Confirm removal in your own backend. A file exported to somebody else's device will remain there.

## Checks for contributors

```sh
npm run typecheck
npm run lint
npm audit
npm run test:local
```

The [integration test](tests/lifecycle.mjs) accepts only `http://127.0.0.1:55321` with the local stack and function running. It creates two disposable accounts and checks private records, file and audio bytes, conflicting edits, sign-out and sign-in, removal, incorrect deletion credentials, account deletion and a stale upload. The tiny test media live only in `tests/`. The app doesn’t load them.

| Where to look | What it does |
| --- | --- |
| [Session and sync](src/context/postmark-context.tsx) | Loads the real profile and records, refreshes signed links, clears account state |
| [Journal client](src/lib/journal.ts) | Saves and edits records with revision checks and owner-scoped file paths |
| [Check-in editor](src/screens/check-in/check-in-screen.tsx) | Photo selection, camera, microphone, geocoding, cancel and save |
| [Navigation](src/components/floating-dock.tsx) and [forms](src/components/form.tsx) | Tab selection, haptic feedback and keyboard movement |
| [Observe](src/lib/observe-safe.tsx) | Optional native startup, screen timings and events. The example omits event properties and filters route IDs |
| [Delete account](supabase/functions/delete-account/index.ts) | Checks the bearer token with Auth, confirms the current password, removes the user's private files and deletes their Auth identity. Database foreign keys cascade to profiles and journals |

The function validates identity inside its handler. The gateway JWT setting in [config.toml](supabase/config.toml) allows the handler to do that check. Keep the checks in place. Never accept a user ID from the request body.

## Before you ship a fork

This is a mobile example for iOS and Android. It needs connectivity for sign-in, maps and saving. Sync happens on load, refresh and writes. It doesn't provide offline drafts, automatic transcription or a password recovery screen. Set up and test email recovery, delivery limits, privacy and retention, production monitoring and backups before launching. Verify actual hardware feedback, camera, audio, sharing, tablet layouts and a signed build. Test cleanup retries for interrupted uploads.

Replace the example identifiers, scheme and template icons. Link your own EAS project, configure the public client values for each build environment and [verify Observe](../recommendations/observe.md) in a native build. Map imagery loads from [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9). Review attribution, service access and usage terms for your distribution.

[How to build your own app](../README.md) · [Full mobile checklist](../CHECKLIST.md)
