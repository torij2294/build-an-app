# Expo Go, development builds and AppDrop

I use different tools for “change that button while I watch” and “send me the app so I can try it later.”

| What I want | What I use | What I have to provide |
| --- | --- | --- |
| Try the layout and a supported flow on my phone right away | [Expo Go](https://expo.dev/go) | Compatible SDK and libraries, running dev server, reachable backend |
| Check native modules, my own permissions, deep links and app icon | [Development build](https://docs.expo.dev/develop/development-builds/introduction/) | My app compiled with `expo-dev-client` and the correct platform settings |
| Hand someone an installable build to try without my dev server | [AppDrop](https://appdrop.app/) with a preview build | An actual device artifact and permission to upload it |
| Run repeatable checks on other screen sizes | [Expo Simulators](testing.md) | A matching simulator or emulator artifact, an accessible test backend and account capacity |

## Start in Expo Go

Install the matching client, start `npx expo start --go` in the app folder and scan the QR code. Put the device and server on a network they can both reach. If the app loads but sign-in times out, check the API address. `127.0.0.1` on a phone is that phone. A tunnel to Metro alone won't expose your local database.

Expo Go includes a fixed set of native modules. If your app needs another one, create a development build. Changing native dependencies, entitlements or plugin settings means rebuilding. Fast Refresh is great for the next layout change.

## Try your own binary

Confirm the EAS owner, profiles and environment first. Cloud builds can incur charges. For an app that already has the [example profiles](../postmark/eas.json), choose the command for the device you're using.

```sh
# Physical iPhone with your development client
npx --yes eas-cli@latest build --platform ios --profile development
# iOS Simulator, different artifact
npx --yes eas-cli@latest build --platform ios --profile development-simulator
# Android preview with the JS bundled
npx --yes eas-cli@latest build --platform android --profile preview
```

Start `npx expo start --dev-client` for a development build. For a stand-alone iPhone preview use the preview profile with `--platform ios` and complete signing. Register test devices first when the distribution method requires it. [Internal distribution guide](https://docs.expo.dev/build/internal-distribution/)

## Use AppDrop when you have an installable build

After the owner approves distribution, download the build, check that it points at a safe backend and run **one** of these in the artifact folder.

```sh
npx appdrop@latest app.apk
npx appdrop@latest App.ipa
```

Open the share link on the intended phone and follow the setup and installation prompts. An iPhone needs an iOS device build and the appropriate signing setup. A simulator .app won't work. On Android choose an installable APK. Keep the management link and update key private. Check the recipient list and remove access when testing ends. Treat every uploaded binary as distributed.

For repeat previews, [AppDrop in EAS Workflows](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/#appdrop) can reuse a link. Store the update credential as a secret. Test the whole handoff with your laptop asleep.

**My loop** is to experiment in Expo Go, switch to a development build for native behavior, then hand off a bundled preview. AppDrop distributes a binary. EAS Update can deliver compatible JavaScript and assets to an installed app configured for it. [Next, run a device check](testing.md).
