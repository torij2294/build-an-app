![Postmark, a travel journal with a Kyoto photo stamp on a globe](assets/cover.jpg)

# Build an app with Expo

I wanted to spin a globe, tap a photo and remember what happened that day. That turned into **Postmark**. You can run it, open the code behind each screen or hand this repo to your agent and start with your own idea.

**[Run Postmark](postmark/README.md) · [Read my recommendations](recommendations/README.md) · [Give these skills to your agent](skills/README.md)**

## Paste this into your coding agent

```text
Read https://github.com/torij2294/build-an-app and its AGENTS.md.
My app idea is ____. The person I’m building for is ____.
The one thing they need to do is ____.

Walk me through it. Ask me which phones I want to support, what
I already have set up and what data needs to stick around. Help me
connect and test each required service in a development project.
Tell me what passed and what’s blocked before you say you’re building.
Keep my secrets out of chat. Show me the screens and how I’ll move
between them. Then build one complete flow and let me try it.
Use a separate folder for my app. Keep Postmark as a reference.
```

If your agent can’t open GitHub, [download the ZIP](https://github.com/torij2294/build-an-app/archive/refs/heads/main.zip), unzip it and open that folder in your coding tool. Point it to [AGENTS.md](AGENTS.md). A chat tool can help plan. For implementation, use an agent that can change files and run tests.

## Follow the Postmark walkthrough

| Step | What I did | What to open |
| --- | --- | --- |
| 1 | Picked an agent | [Claude Code](https://code.claude.com/docs/en/overview), [Codex](https://developers.openai.com/codex/) or the coding tool you already use |
| 2 | Set up the workspace and backend | [Expo account](https://expo.dev/signup), [Supabase](https://supabase.com/dashboard/sign-up) and [T3 Code](https://t3.codes/) as my workspace |
| 3 | Described the trip I wanted to save | [Five prompts from idea to phone](PROMPTS.md) |
| 4 | Gave the agent Expo instructions and tools | [Expo Skills, Expo MCP and Supabase MCP](recommendations/setup.md) |
| 5 | Checked the screens before building | [Screen plan and review loop](recommendations/design.md) |
| 6 | Tested on different devices | [Expo Simulators and agent-device](recommendations/testing.md) |
| 7 | Opened it on my phone | [Expo Go, development builds and AppDrop](recommendations/preview.md) |

The video shows a populated journal. **Your copy starts empty.** Make an account on your own Supabase project, add a city and save a memory. Add a second photo and set it as your stamp. Close the app and find the same trip again. Try deleting it. That last part tells you a lot about what your agent actually built.

## What I check before sharing an app

Start with [the full checklist](CHECKLIST.md). If the keyboard hides Save, go to [keyboards and sheets](recommendations/sheets.md). If it looks done but data disappears when you sign back in, go to [auth and real data](recommendations/data.md). For performance, crashes and product events, see [Expo Observe](recommendations/observe.md).

These are my working recommendations. When I find a new bug, I want the next agent to have a way to reproduce it. [Add a lesson](CONTRIBUTING.md).

[Build with Tori](https://www.buildwithtori.com/)
