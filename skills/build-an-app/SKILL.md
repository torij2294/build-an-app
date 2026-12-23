---
name: build-an-app
description: Guide a new or existing Expo mobile app from an idea through service setup, a working first feature and a test on a phone.
---

# Start with the user's app

If you only received a link, ask “What do you want to be able to do when you open your app?” Otherwise, start from the user’s idea. Use [Matt Pocock’s grill-me](https://skills.sh/mattpocock/skills/grill-me) when available. Follow the [conversation guide](https://github.com/torij2294/build-an-app/blob/main/PROMPTS.md) even if the agent can't load other skills. Ask one question at a time. Recommend an answer and explain the tradeoff. Check the project for answers first. Find out which devices to support, what must still be there tomorrow and whether data needs to sync across phones. Agree on a small test that proves the first feature works.

Work in the user's own folder. Inspect existing files, SDK, lockfile, account connections and project instructions first. Use the [service checklist](https://github.com/torij2294/build-an-app/blob/main/AGENTS.md) and [setup commands](https://github.com/torij2294/build-an-app/blob/main/recommendations/setup.md) if accessible.

## Walk through connections

1. Check free space, the Expo project, compatible tooling and permissions early. Help set up missing accounts. Check for existing skills first. Install the relevant Expo Skills with `npx skills add expo/skills` and add grill-me with `npx skills add mattpocock/skills --skill grill-me` where supported. Verify the agent can load them. For Expo Services, guide the user through Expo sign-in, EAS CLI and Expo MCP. Verify the selected owner and project.
2. For login or cloud sync, reuse the user's backend or walk through a Supabase development project, Auth, Postgres and scoped read-only Supabase MCP. For files add private Storage. For privileged work use an authenticated server function. Skip cloud accounts for features that only need device storage.
3. Name any other providers needed for the feature. Help the user put restricted AI keys in server-side secrets. Never request secret values in chat. Test required connections with authorized disposable data and clean up.
4. Offer Expo Go for compatible previews, a development build for native features and AppDrop for approved installable previews. Check Expo Simulators access and agent-device for cloud tests. Plan Expo Observe early and verify delivery in a native build.

Explain each service in terms of the user's feature. Do the setup you can. For a manual step, give the link, exact action and expected screen, then check the connection. Request approval for charges, uploads, distribution and production changes. Report what passed, what's blocked and which checks require a build. Resolve required setup failures before feature work.

## Deliver one working feature

Show the screen sequence, including loading, empty, error and recovery states. Refer to [navigation and motion](https://github.com/torij2294/build-an-app/blob/main/recommendations/design.md) and [sheets and keyboards](https://github.com/torij2294/build-an-app/blob/main/recommendations/sheets.md). Ask about tab layout, icons, haptic feedback and animations in context. Offer platform defaults. Revise the plan with the user and confirm it before implementing. Implement real input, persistence, edit and deletion where applicable. Reopen the app and repeat the agreed test. Check account boundaries, mobile navigation, keyboard and touch feedback. Report actual device evidence, what still needs physical testing and how the user can open the app. Close any cloud sessions you started.
