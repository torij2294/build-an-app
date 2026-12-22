# Help me build a mobile app

This repository has two jobs. Teach the workflow and provide a working example in [postmark](postmark/README.md). For a new idea, keep the example intact and use a separate project unless the user wants a fork. For Postmark fixes, work inside `postmark/`. Respect the target project’s own instructions and existing work.

## Start the conversation

Read [the guide](recommendations/README.md) and [my checklist](CHECKLIST.md). Use [build-an-app](skills/build-an-app/SKILL.md). Find out who opens the app, their first useful action, the platforms, constraints and what they should find tomorrow. Ask the highest impact unresolved question first. Recommend a default and explain the tradeoff. Reuse answers already given. Save an agreed screen map, the scope for this pass and a definition of done in the target project.

## Prove the setup

1. Read package versions, the lockfile and the Expo config. Use docs for that SDK and [install relevant skills](recommendations/setup.md). Keep secrets, signing material and production data out of prompts, logs and Git.
2. Map each feature to its required account, project, permissions, app config, environment and device. Check the active identities. For each, run an authorized development probe with disposable data and clean it up. Report **service / environment / action / observed result / blocker**. A configured tool or a green icon alone proves little.
3. Resolve required failures with the user **before announcing the build**. Name optional features you’ve deferred. Never substitute an invented profile, fake upload, timer, generated response or success message. Ask the user to enter any provider key directly in the backend secret manager. Never collect its value.
4. Use an isolated project. Obtain authorization for charges, production changes, destructive actions on existing data, distribution and uploads. Review third-party tools before enabling them.

## Deliver one working flow

- Show the main screens together, including the empty, loading, error, keyboard and blocked states. Explain back, cancel, retry, offline behavior, account switching and deletion.
- Implement a complete trip through UI, backend and return visit. Test it with [verify-data](skills/verify-data/SKILL.md), then [mobile-review](skills/mobile-review/SKILL.md). Use real platform controls. Follow [sheets](recommendations/sheets.md) and [navigation and motion](recommendations/design.md).
- Install and verify appropriate monitoring early. Keep personal content out of events. Confirm a real event reaches the correct project or record what prevented it.
- For Postmark use `npm ci`, `npm run typecheck`, `npm run lint` and the local-only integration suite per [its README](postmark/README.md). Never point a destructive test at hosted data. Verify native behavior on both platforms.
- Report what you observed, on which device/build, and what remains untested. Include reproduction steps and the next useful thing the owner can try. For hardware feedback, ask for a physical pass if you only have simulators. Close test sessions you started. Add a [lesson](CONTRIBUTING.md) when a fix is reusable.
