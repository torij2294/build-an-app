# Turn on Expo Observe early

I want to know if the app is slow to open, if it crashes and if people make it through the thing I built. Those are three different questions.

| Question | Where I look first |
| --- | --- |
| What slowed down after this build? | Startup and screen timings by release, platform and device |
| Where did the app fail? | Crash and error reports, affected versions and source maps |
| Did someone save a memory? | A small event emitted after a successful write |
| Do people come back and save another one? | A defined product funnel or cohort in a tool like [PostHog](https://posthog.com/docs/libraries/react-native), if the app needs it |

## Wire it in

For SDK 58, start with [Expo Observe setup](https://docs.expo.dev/eas/observe/get-started/). Verify the Expo owner and `extra.eas.projectId`. Run `npx expo install expo-observe`. Check the plugin and rebuild the native app. Expo Go can't validate the native integration.

For an Expo Router app with the native module, configure once before routes mount. Put all options in that call. Here's the shape for a native-only entry point.

```tsx
import { Observe, ObserveRoot } from 'expo-observe'
import { Stack } from 'expo-router'

Observe.configure({
  integrations: {
    'expo-router': { filteredParams: ['cityId', 'issueId', 'photoId'] },
  },
  networkTraces: false,
})

function RootLayout() {
  return <Stack />
}
export default ObserveRoot.wrap(RootLayout)
```

Once the screen can accept input, mount `<ObserveInteractiveMarker />` from `expo-observe` inside that route, or call `markInteractive()` from `useObserve()` in a screen effect. Wait for the startup work that blocks interaction. For Expo Go compatibility see the example's [optional native wrapper](../postmark/src/lib/observe-safe.tsx) and [route](../postmark/src/app/check-in.tsx).

## Give the events a job

- `journal_created` after a successful write. Tapping Save and actually saving are different events.
- `journal_updated` after a confirmed edit. `journal_deleted` after the server accepts deletion.
- If you add product analytics, define the funnel, the time window and how duplicate attempts count. Track an error category such as upload timeout without collecting private content.

Review telemetry, access and consent requirements before sending data. Avoid names, email, coordinates, typed text, raw exception bodies, photos, voice notes, URLs with tokens and session keys. Keep session replay off by default. Test opt-out and deletion where applicable.

## Check delivery

1. Use an installed release-like build tied to your EAS project. Record release, build number, time and platform. Check the SDK's debug collection settings before interpreting an empty dashboard.
2. Cold open, sign in and save a test entry once. Check [the dashboard](https://docs.expo.dev/eas/observe/dashboard/) for startup data, screen timings and the expected event. Confirm no sensitive parameters were attached.
3. Try a failed save. It shouldn't increment the success count. Verify symbolication with a controlled error in an isolated build. Compare the same flow after an update.
4. Record the evidence or the blocker. Seeing “Observe loaded” in Settings only tells you the native module loaded.

[Next, ship the build you tested](release.md)
