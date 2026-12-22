# Add the next thing we learn

Open a focused issue or pull request. Put the lesson next to the screen or service it affects. If it's a check you would repeat every time, add a short line to [CHECKLIST.md](CHECKLIST.md) or the relevant [skill](skills/README.md). Link a source for platform behavior and include the SDK and device you tried.

```text
What I was trying to do
What I saw, including device and build
The smallest way to reproduce it
What I changed
How to prove the fix, including the failure case
What I still haven't tested
```

For example, the Memory field disappeared under the Android keyboard. The new check is to type two lines in the last field on a small Pixel, hide and reopen the keyboard, and confirm the caret stays visible. [See the keyboard review](recommendations/sheets.md).

For app changes use [the Postmark checks](postmark/README.md). Include redacted evidence and the test command. Keep personal photos, recordings, real user content, keys, account identifiers and service exports out of contributions. Report security concerns privately to the maintainer.
