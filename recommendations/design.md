# Make the first five taps feel right

Before I ask an agent to build every screen, I want to see what happens when I tap something. Put the main screens next to each other at phone size. If you use references, save a link and write down the detail you like, such as how a title collapses or a photo opens. Design around your own content.

## Sketch the whole path

| Screen | What I came to do | If it goes wrong | How I leave |
| --- | --- | --- | --- |
| First launch | Sign up and find my first action | Show confirmation instructions or a useful error | Land in my empty journal |
| Globe | Find a trip or add one | Still let me open the list if imagery is slow | Tap a stamp or + |
| Check-in | Write, attach and save | Keep my text and let me retry | Return after save or confirm discard |
| Issue | Read or correct what I wrote | Refresh stale data before overwriting | Back to where I was |
| Settings | Change my name or delete my account | Explain what failed and protect the other account | Return or sign out |

For onboarding use one source of truth for the current step. Derive the screen from saved progress and session state. Try closing halfway, reopening, skipping a step and signing in as somebody else. A new user should see their own starting point.

## The nav bar test

- Put the destinations I return to in tabs. Give a one-time action like Add its own button. Select exactly one destination. In Postmark, + opens a form and closing it returns to the current tab.
- Stick to the platform navigator unless there's a concrete reason to customize it. Use one owner for the header and one for bottom spacing. Check the safe area, gesture bar and three-button Android navigation. Scroll the last row above any floating dock.
- Put Back on the leading side, the main action on the trailing side. If the title is meant to be centered, center it across the screen with equal side allowances. For an absolute React Native title layer use `pointerEvents="none"`. Try a long German title and a large text size. No invisible layer should steal a press.
- Open a detail from a scrolled list, go back and confirm the same tab, row and position. Try a swipe, Android Back, a direct link, a double-tap and tapping a tab that's already selected. Closing a modal should never secretly create another home screen.
- In a tablet layout cap reading width, consider a list and detail side by side, and check rotation with a form open. Test split screen too.

## Icons, text and touch

Pick a real family. I like SF Symbols for iOS and Lucide for Android in this example. Use the same weight and optical size across the bar. Start around 18 to 24 for an icon, then give the *button* room, typically 44 pt on iOS or 48 dp on Android. Give icon-only actions a spoken name, role and selected or disabled state. Check every glyph at cold launch.

Start body text around 17 pt on iOS and 16 sp on Android. Use platform fonts, semantic color tokens and scaling. Check contrast on top of bright photos, dark surfaces, system bars and disabled buttons. Test increased text, screen reader order and reduced motion. Read the screen without relying on color.

## Press every button

| State | What I want to see and feel |
| --- | --- |
| Press down | Immediate highlight or subtle opacity change. Sliding away cancels the action |
| Choice changes | Selected state and a light selection tick where it helps. No second buzz for the same choice |
| Saving | One pending action, stable button width and a progress cue. Double-tapping writes once |
| Saved | Confirm the server write first. A single success haptic can reinforce the result |
| Failed | Name the failed step. Keep my input. Give me a retry. Make the error readable without vibration |

Use [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) and the platform's semantic feedback. Avoid vibrating on render, every scroll frame or both press-in and completion by habit. Check on real hardware with feedback enabled and disabled. I should still know what happened if I feel nothing.

## Watch it load

Record a cold launch, slow network, retry and a warm return. Step through the recording. Match splash, navigator and first-screen backgrounds. Wait for auth before showing private routes. Reserve image dimensions. Fade content in once if it helps. Avoid replaying an entrance on every tab change. Respect Reduce Motion. Drag during the animation and make sure a tap still works.

Keep four cases distinct. Local state owns temporary UI like an open menu. Form state owns unsaved input. Server state owns returned records, refresh and conflicts. Durable device state owns the few settings that survive a restart. Clear account-specific caches on sign-out.

[Safe areas](https://docs.expo.dev/develop/user-interface/safe-areas/) · [Expo Router](https://docs.expo.dev/router/introduction/) · [Postmark dock](../postmark/src/components/floating-dock.tsx) · [Next, test a sheet](sheets.md)
