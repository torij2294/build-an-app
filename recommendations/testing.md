# Give each device a job

When I'm building Postmark, I can have one agent check sign-up and another one test the keyboard. I want to see what they actually tapped and where the app landed.

## Pick a small test matrix

| Device | Job | Evidence |
| --- | --- | --- |
| iPhone | Make a new account. Save Venice, Italy, a title and a memory | Close completely. Reopen and find the same entry |
| Pixel | Sign in to that test account. Edit the final field with the keyboard open | Cursor stays visible. Save once. Refresh on iPhone and see the edit |
| Another iPhone size or Duo | Try an independent account and slow connectivity | Empty journal, no access to the first traveler's data, safe retry |
| iPad mini or available tablet | Rotate a long entry and open a sheet in split view | Legible width and reachable controls with no clipped content |

Choose from the live device list. Check total and per-platform slots before promising parallel runs. Sequence dependent steps like saving and reading. Give independent jobs their own account and session. Use separate working directories because the session configuration is written to a local file. If you only have two slots, run two waves.

## Start a cloud session

A Windows laptop can control an iOS session through the CLI. A phone can open the browser preview while an agent runs the commands in a connected workspace. Your agent still needs access to the project, a build and a backend the cloud device can reach.

[Expo Simulators](https://docs.expo.dev/eas/simulators/get-started/) uses account capacity and can incur charges. Get approval before starting. Sessions can produce recordings, logs and screenshots. Use synthetic test data and private links.

```sh
npx --yes eas-cli@latest whoami
npx --yes eas-cli@latest project:info
npx --yes eas-cli@latest simulator:availability --json
npx --yes eas-cli@latest simulator:start --help
npx --yes agent-device@latest --help
```

If unavailable, stop here and use a [local simulator](https://docs.expo.dev/workflow/ios-simulator/) or [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/). Don't change the plan automatically. The following is a single approved iOS example.

```sh
npx --yes eas-cli@latest simulator:start --platform ios --type agent-device --name "Check-in keyboard" --non-interactive
npx --yes eas-cli@latest simulator:get --json --non-interactive
```

Keep the session ID. Wait for `IN_PROGRESS` and populated remote configuration. Poll the same session if it is still booting. Keep `.env.eas-simulator` and raw connection output private. Install your matching iOS simulator build or Android APK from the session's install controls. If it is a development client, connect it to a reachable dev server too. A local-only API on your laptop won't work without an explicitly configured connection.

```sh
npx --yes eas-cli@latest simulator:exec npx agent-device@latest apps --platform ios
npx --yes eas-cli@latest simulator:exec npx agent-device@latest open com.example.postmark --platform ios
npx --yes eas-cli@latest simulator:exec npx agent-device@latest snapshot -i
```

Replace the app ID with yours. Use the current snapshot to find the control by its accessible name. Press its actual reference, then take another snapshot. Check the screen and saved data. [agent-device guide](https://docs.expo.dev/agents/agent-device/)

When done, even after a failure, stop **each session you started**. Replace `SESSION_ID` with the recorded ID and verify the result.

```sh
npx --yes eas-cli@latest simulator:stop --id SESSION_ID
npx --yes eas-cli@latest simulator:get --id SESSION_ID --json --non-interactive
```

## Make the test repeatable

- **Smoke test every preview.** Cold open, sign in, tap every tab, create one item, reopen, sign out. Include the empty state.
- **End-to-end before a release.** Exercise the whole matrix, attachments, private access, stale edits, account deletion and retries. Save a [Maestro](https://docs.maestro.dev/) flow with stable accessibility labels or test IDs for each regression. Keep test credentials out of YAML.
- **Physical pass.** Feel haptics. Test the actual camera, mic, speaker, real network changes, keyboard suggestions, biometric prompts and notifications if used. Use a release-like build for frame pacing.
- **Write down the bug.** Capture build, platform, steps, expected result, observed result, redacted screenshot and retest. Make a ticket in the team's tracker, such as Linear, if requested. Fix the smallest reproducible case, then repeat the whole trip.

[Local Postmark test](../postmark/README.md) · [Next, confirm Observe receives data](observe.md)
