---
name: mobile-review
description: Inspect an Expo app for mobile navigation, touch feedback, sheets, keyboards, accessibility and animation bugs. Use before a preview or release.
---

# Review the phone experience

Run the same build on each supported OS. Start with a small screen, then a tablet if supported. Capture only nonpersonal test content.

1. Record cold start, slow network and warm return. Watch for blank frames, unexpected sign-in flashes, images moving layout and entrances replaying. Confirm a retry works after the network returns.
2. Tap every destination and icon. Check the selected tab, a centered title with unequal side buttons, safe areas, last list row, previous scroll position, system Back and direct links. Switch tabs quickly and double-tap Add.
3. Check every button for a real action, immediate touch state, disabled and busy behavior, failure and success. Verify real platform haptic calls in code. Test timing and strength on physical devices with feedback enabled and disabled.
4. Open the longest sheet, scroll inside it, swipe a photo sideways and drag down from the top. Type two lines in the final input. Confirm the caret stays visible. Try Back, keep the draft, then discard it.
5. Test text scaling, screen reader order, reduced motion and contrast. Try permission denied for each device feature.
6. For each failure save steps, expected result and redacted evidence. Fix the cause and repeat the same interaction. List any skipped OS, hardware or accessibility checks explicitly.
