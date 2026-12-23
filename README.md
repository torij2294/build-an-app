# Build a mobile app with Expo

## How to start

Open [Claude Code](https://code.claude.com/docs/en/overview), [Codex](https://developers.openai.com/codex/) or your favorite coding agent. **Paste this exactly as it is.**

```text
Help me build an app. Read AGENTS.md in this repo and ask me
one question at a time.
https://github.com/torij2294/build-an-app
```

Your agent should start by asking **“What do you want to be able to do when you open your app?”**

“I want to log a set at the gym and see how much I lifted last time” is plenty. Your agent can use [Matt Pocock’s grill-me skill](https://skills.sh/mattpocock/skills/grill-me) to help you figure out the rest. It can walk you through [installing the skills](recommendations/setup.md#2-give-the-agent-the-instructions) as you go.

If your agent can’t open GitHub, [download the ZIP](https://github.com/torij2294/build-an-app/archive/refs/heads/main.zip), unzip it and ask it to read [AGENTS.md](AGENTS.md). If you already have an app, open that project and tell your agent what you want to change.

## My mobile app playbook

If I tap Save, close the app, and open it on another phone, what do I see? Start with one thing your app has to get right. Here’s how I get from that sentence to something I can actually try.

| When | What I ask the agent to show me |
| --- | --- |
| [1. Set up the tools](recommendations/setup.md) | An Expo project, the right Supabase project, connected agent tools and evidence each service works |
| [2. Sketch the screens](recommendations/design.md) | The whole path, including the screen after Back and the first frame on a slow phone |
| [3. Try the hardest form](recommendations/sheets.md) | The last field, keyboard, sheet gestures, error and Save on both platforms |
| [4. Trace the data](recommendations/data.md) | A new account, a private upload, a second login, a failed request and a real deletion |
| [5. Put it on a phone](recommendations/preview.md) | Which preview method fits today and when to switch |
| [6. Test in parallel](recommendations/testing.md) | A small regression suite, Expo Simulators, agent-device and the checks that need a physical phone |
| [7. Turn on Observe](recommendations/observe.md) | One release, one event and the evidence it reached the intended dashboard |
| [8. Ship carefully](recommendations/release.md) | A reproducible build, release checklist, rollback and a way to learn from bugs |

## For the AI agent

Start with [AGENTS.md](AGENTS.md). Use [grill-me](https://skills.sh/mattpocock/skills/grill-me) when available and follow the [conversation guide](PROMPTS.md). Ask one question at a time, recommend an answer and revise the plan together.

- **Get the setup out of the way early.** Check what’s already installed. Walk the user through [accounts and service connections](recommendations/setup.md), install [Expo Skills](skills/README.md) and verify each required service.
- **Ask how the app should feel.** Show options for the nav bar, bottom sheets, haptics and animations. Recommend a default and adjust it after the user tries it.
- **Put it in their hands.** Help them open it in Expo Go or a development build. Run the [mobile checklist](CHECKLIST.md) and show what passed, what broke and what still needs testing.

[All recommendations](recommendations/README.md) · [Example app from the video](postmark/README.md) · [Contribute a tip](CONTRIBUTING.md) · [Build with Tori](https://www.buildwithtori.com/)
