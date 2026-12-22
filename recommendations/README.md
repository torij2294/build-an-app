# My mobile app playbook

If I tap Save, close the app, and open it on another phone, what do I see? Start with one thing your app has to get right. Here’s how I get from that sentence to something I can actually try.

| When | What I ask the agent to show me |
| --- | --- |
| [1. Set up the tools](setup.md) | An Expo project, the right Supabase project, connected agent tools and evidence each service works |
| [2. Sketch the screens](design.md) | The whole path, including the screen after Back and the first frame on a slow phone |
| [3. Try the hardest form](sheets.md) | The last field, keyboard, sheet gestures, error and Save on both platforms |
| [4. Trace the data](data.md) | A new account, a private upload, a second login, a failed request and a real deletion |
| [5. Put it on a phone](preview.md) | Which preview method fits today and when to switch |
| [6. Test in parallel](testing.md) | A small regression suite, Expo Simulators, agent-device and the checks that need a physical phone |
| [7. Turn on Observe](observe.md) | One release, one event and the evidence it reached the intended dashboard |
| [8. Ship carefully](release.md) | A reproducible build, release checklist, rollback and a way to learn from bugs |

## What I keep in the app folder

- **README.md** for how to run a clean copy, which service owns what and who can change production.
- **AGENTS.md** for the rules I’d otherwise have to repeat. Keep this short and link deeper instructions.
- **docs/screen-flow.md** for the approved screens. A row per screen with entry point, data, actions, failure and exit makes it easy to catch a missing step.
- **docs/decisions.md** for what we decided, the tradeoff, and what would change my mind. Keep a parking lot for next time.
- **tests/** for the bug I never want to explain twice. Attach redacted evidence to a ticket. Keep personal recordings out of Git.

[Copy the kickoff prompt](../README.md) · [Pick a skill](../skills/README.md) · [Walk every screen](../CHECKLIST.md) · [Try Postmark](../postmark/README.md)
