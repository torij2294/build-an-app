# Open the keyboard on the smallest phone

My favorite way to catch a broken form is to scroll down, tap the last input and type a second line. Do this on Android too. In Postmark the form looked fine until the keyboard covered the Memory field.

## Pick the right surface

Use a short sheet for a focused choice. Give a long editor a full screen or an expanding modal. Start with the platform presentation. If you use a gesture-driven sheet, keep the gesture root above the navigator and use its supported scrollable and input components. Make sure the modal content has gesture support in its own native window on Android.

| Gesture | What should move |
| --- | --- |
| Drag a long list in the middle | Just the list |
| Pull down at the top | The sheet can take over once the motion is clearly vertical |
| Swipe sideways on a photo | The photo. Set a vertical activation threshold such as `activeOffsetY` on a custom sheet |
| Drag a handle and release halfway | Settle to a sensible stop based on distance and velocity. Don't dismiss a draft without confirmation |
| Tap behind it or press Back | Dismiss the keyboard first where appropriate, then close one layer. Respect unsaved changes |
| Turn on a screen reader | Focus enters the sheet, reaches Close and returns to the opening control |

Fade the backdrop separately from the sliding content. Check that an invisible backdrop never blocks taps after closing. Let the user reach the primary action with a thumb. Give it bottom safe-area space in both orientations.

## One owner for keyboard movement

For a simple layout, start with [KeyboardAvoidingView](https://reactnative.dev/docs/keyboardavoidingview) and a scrollable parent. Account for the actual header and test platform behavior. For a long form use [Expo's keyboard guide](https://docs.expo.dev/guides/keyboard-handling/) and a keyboard-aware scroll view. Don't stack three different kinds of padding.

```sh
npx expo install react-native-keyboard-controller react-native-reanimated
```

Mount `KeyboardProvider` once in the [root layout](../postmark/src/app/_layout.tsx). Here's the important part of the [shared form](../postmark/src/components/form.tsx).

```tsx
<KeyboardAwareScrollView
  bottomOffset={38}
  keyboardShouldPersistTaps="handled"
  keyboardDismissMode="on-drag"
  contentContainerStyle={{ paddingBottom: bottomInset + 44 }}
>
  {children}
</KeyboardAwareScrollView>
```

Use the sheet library's keyboard support when it owns the scroll instead. Check Android window resizing in the installed app. A native configuration change needs a new build.

## Try to break it

1. Start a new entry from a different tab. Focus the final multiline input. Type past the first line. The caret should stay visible.
2. Trigger a validation error with the keyboard up. Scroll to the message and Save. A handled press should work on the first tap.
3. Hide and reopen the keyboard. Check for a leftover gap, a floating tab bar or a double shift.
4. Try Android Back twice, then Keep editing. Check the draft. Try Discard and check that no row was created.
5. Save with a slow connection. Tap twice, rotate and come back. Verify the result on another device.

[Next, follow the data](data.md)
