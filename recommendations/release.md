# Ship the build you tested

## Before anybody else installs it

1. Start from a clean checkout. Restore locked dependencies. Run type checks, lint, [Expo Doctor](https://docs.expo.dev/develop/tools/), [data tests](data.md) and [device flows](testing.md). Identify the commit and the backend migration.
2. Give development, preview and production separate service settings. Check the actual compiled public values, OAuth redirects, permissions, bundle IDs, app icon, splash, version and build numbers. Install over the previous build, then install fresh.
3. Review [secrets and environment variables](https://docs.expo.dev/eas/environment-variables/). Test unauthorized access, deletion and retry. Review dependencies and logging. Run a security review before accepting real customer data.
4. For paid features, verify sandbox purchase, cancellation, restore and expired entitlements. If using [RevenueCat](https://www.revenuecat.com/docs/getting-started/installation/expo), test an installed build with actual store configuration. Check how purchases move between accounts. Deleting an app account and canceling a store subscription are separate actions.
5. Put support, privacy and terms links where people need them. Check Settings, the website, store metadata and any paywall. Document data collection, deletion and what happens to subscriptions. Review current [Apple](https://developer.apple.com/app-store/review/guidelines/) and [Google Play](https://support.google.com/googleplay/android-developer/) requirements for your app.

## Give Expo Services a specific job

| Service | How I use it | Check before moving on |
| --- | --- | --- |
| [EAS Build](https://docs.expo.dev/build/introduction/) | Build a signed preview, then a release for each OS | Install the correct artifact on actual hardware |
| [Expo Simulators](testing.md) | Smoke test each change and run longer flows before release | Save redacted evidence and stop sessions |
| [Observe](observe.md) | Look for regressions in startup, navigation and errors | Verify release identifiers, an event and error symbolication |
| [EAS Workflows](https://docs.expo.dev/eas/workflows/introduction/) | Automate checks, builds, test jobs and approved distribution | Keep credentials out of untrusted pull requests. Put approvals before billed jobs and deployment |
| [EAS Update](https://docs.expo.dev/eas-update/introduction/) | Send compatible JS and asset changes through a preview channel | Match runtime and channel. Try a small rollout and practice rollback. Native code changes need a new binary |
| [Update insights](https://docs.expo.dev/eas-update/download-updates/) | Check which updates reach devices | Compare adoption and errors to a known good release |
| [EAS Hosting](https://docs.expo.dev/eas/hosting/introduction/) | Host the web companion or Expo Router server routes when needed | Check preview URLs, server secrets and production domains separately |
| [EAS Submit](https://docs.expo.dev/submit/introduction/) | Send approved binaries to TestFlight or a Play test track | Verify the build in the correct store account before choosing release timing |

## Try the first CI check

[This optional GitHub Actions example](ci-example.yml) checks the Postmark client on a pull request. It uses no app credentials and starts no paid Expo jobs. Add the isolated backend tests and device flows separately. Passing a bundle check only proves the code compiled.

## My handoff

Give testers a specific task and ask where they hesitated. Keep the build ID with every report. Reproduce the bug, add a regression check and rerun on both platforms. Record who can halt the rollout, the last good build and how to keep old clients working through a backend change. A JS rollback can't undo a destructive database change.

[Start another pass](README.md) · [Add a reusable lesson](../CONTRIBUTING.md)
