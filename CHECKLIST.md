# Does the app actually work?

Pick the main thing a person should be able to do. Try it, close the app and come back. If the app promises sync, check the result on a second phone. If you delete it, is it actually gone?

[Start with the prompts](PROMPTS.md) · [How to start](README.md)

## Give this to your agent first

Copy this block and attach this file or paste the checklist below it.

```text
Before you tell me you’re building, ask which platforms I want to
support. Walk through every feature we agreed on, list the services
it needs and test each connection in the right environment. Show me
which checks passed, what you tried, and what’s blocked. If a
required service is missing or fails, stop and help me connect it.
Don’t quietly replace it with fake data, a timer or a success screen.

If we need an AI provider, ask me to create a restricted API key and
guide me to enter it directly into our backend’s secret manager. Never
ask for the value in chat. Verify the connection from the server.

Build the full path behind every button, including saving and deleting
data. Test every applicable item below on each platform I picked.
Use disposable accounts and test data. Ask before starting paid jobs,
deploying, or touching production data. Give me evidence, fix what
breaks, and repeat those tests. Mark anything you couldn’t run.
```

## Before you build

- [ ] **List dependencies by feature.** For a voice journal that might be sign-in, database, file storage, microphone access, transcription and an AI provider. Include any email, payments or other services the actual app uses.
- [ ] **Prove each service works.** Check the selected project, permissions, limits and environment. Run a small, authorized request using disposable data. Try a sign-in, write and read back a row, upload and retrieve a file, or send a test phrase to the selected model. Clean up afterward. A key being present proves very little.
- [ ] **Show the result.** For each service, give the environment, action tried, observed result and any setup still needed. Fix required connections and rerun them before starting. Keep later in-app tests separate from these connection checks.

## Walk every screen

- [ ] **Navigation.** Tap every tab, back arrow and close button. Check the selected tab, titles, scroll position on return and unsaved form text. Test deep links and Android Back from a sheet, a detail screen and a form. Check [safe areas](https://docs.expo.dev/develop/user-interface/safe-areas/) so the header and bottom bar clear the camera, gestures and system buttons.
- [ ] **Icons.** Use one real icon family such as [Ionicons](https://ionic.io/ionicons). Check that sizes, weights and selected states match. Give icon-only controls accessible names. Launch from a cold start and look for missing glyphs.
- [ ] **Every tap.** Check immediate [pressed feedback](https://reactnative.dev/docs/pressable), a clear disabled state, progress for slow actions, success and recoverable errors. Double-tap Save. You should get one entry. Cancel should leave the original intact.
- [ ] **Loading and motion.** Start cold, reopen, switch tabs quickly and simulate slow or lost service. Watch the first frame through the final layout. Fix blank flashes, jumping images, repeated animations, frozen spinners and transitions that swallow taps. Distinguish loading, empty, offline and error states. Retry without losing work. Interrupt a transition and tap the next control.
- [ ] **Keyboard, especially Android.** Open the last input on a small phone, in a scrolling form and in a modal. Use [`KeyboardAvoidingView` or an equivalent](https://docs.expo.dev/guides/keyboard-handling/) with behavior appropriate to each platform. Keep the cursor, errors and Submit visible. Check multiline typing, outside tap, Done and Android Back. Dismiss and reopen. Look for double shifts, a trapped keyboard, a leftover gap or a tab bar floating above the keys.
- [ ] **Real devices.** Check each target OS independently, including a small screen, larger text, screen reader labels and reduced motion. Test the splash screen and app icon in an installed build. If supporting tablets, rotate one and check split layouts.

## Make a real account and follow the data\n\nApply the account and server checks when the app uses those services. For local-only data, verify the same save, reopen, edit and delete actions on the device.

- [ ] **Start fresh.** Sign up through the live auth flow with a new test address. Complete verification, sign out, sign back in and try recovery. Check for a real account and linked profile on the server. New users start with their own empty state. Keep sample accounts and bypasses out of production.
- [ ] **Follow each submission.** For every form, image, file and recording, create, submit, reload, edit and delete it. Check the server record and stored file, then reopen on a second device. Confirm the change reaches every screen that uses the same data. Interrupt an upload, retry and check for duplicates or orphaned files.
- [ ] **Record or stream real audio if offered.** Test [microphone permission](https://docs.expo.dev/versions/latest/sdk/audio/) denied and granted, start, stop, cancel, interrupt and reconnect. For live audio, verify a second client actually hears it. For voice notes, play back the saved audio after signing in again. Check any promised transcript or AI result against what you said. Delete saved audio and its derived data.
- [ ] **Check isolation.** Use a second account. Verify it can’t view, change or delete the first person’s private records or files. Test [database policies](https://supabase.com/docs/guides/database/postgres/row-level-security) and [storage policies](https://supabase.com/docs/guides/storage/security/access-control). Switch accounts on one phone and look for stale private content.
- [ ] **Delete the whole account.** Make deletion easy to find in Settings. Test cancel, confirmation and any identity check. With a disposable account, verify permanent removal of its profile, entries, uploads and backend identity. Clear local caches, revoke sessions and verify the old session on the second phone loses access. Check another user’s data survives. Explain any required retention and show completion or a retryable failure. [Supabase deletion details](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users) · [Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111)

## Before you call it ready

- [ ] **AI in production.** Ask the owner to enter the provider key directly into [server-side secrets](https://supabase.com/docs/guides/functions/secrets) for each environment. Keep it out of chat, Git, logs, the app bundle and [`EXPO_PUBLIC_` variables](https://docs.expo.dev/guides/environment-variables/). Call the provider from an authenticated backend. Apply usage limits. Test timeouts, bad credentials and quota errors in a test environment.
- [ ] **Prove it on the deployed version.** With permission, run a small, non-sensitive request from the installed release build through the deployed backend. Check the actual output, persistence and deletion. Confirm the app points at the intended services. Mark production unverified until you can show the result.
- [ ] **Hand over evidence.** For each check, report the build, OS, device, steps, expected result, actual result and a redacted screenshot or recording when useful. Use **Passed**, **Failed**, **Blocked** or **Not applicable**. Give a reason for every skipped check. Reinstall the fixed build and rerun failures before closing them.
