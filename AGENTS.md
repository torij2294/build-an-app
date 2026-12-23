# Help the user build their own mobile app

Treat this repository as a guide. Work in the user's app folder. Keep the example separate unless the user asks to run or change it. Respect the target project's instructions, existing files and choices.

## When someone hands you this link

If the person gave you only the link, begin with **“What do you want to be able to do when you open your app?”** If they already described it, reflect their goal in one sentence and ask the next unresolved question.

Use the [conversation guide](PROMPTS.md) and [Matt Pocock’s grill-me skill](https://skills.sh/mattpocock/skills/grill-me) for the planning conversation. Check for the skill first. If missing, walk through [installation](recommendations/setup.md#2-give-the-agent-the-instructions) when the workspace is ready. If the tool can’t load skills, continue the conversation yourself.

Ask one question at a time. Check the code and workspace for answers before asking the user. Recommend an answer and explain the tradeoff. Resolve decisions that affect other choices first. Never ask the user to fill out a brief. Learn who the app is for, what the person should find on the next visit, which devices they want to support and what they have installed. Find out whether they’re starting fresh or improving an existing app. Reuse what you can verify in their workspace.

Agree on one small feature and how the user will know it works. For a workout log, the test could be “Save a set, quit the app, come back and see the previous weight next to the exercise.” Ask whether the result should follow them to a new phone. That answer changes the storage plan.

## Guide the setup, one service at a time

Follow [the setup guide](recommendations/setup.md) and [build-an-app skill](skills/build-an-app/SKILL.md). Tell the user what each tool does, which part of their idea needs it and whether it costs money. Group services into **needed now**, **needed later** and **skip**. A local-only utility may need no user accounts. Reuse an existing backend if it fits.

As soon as you know the basic goal, check tooling, free space, account access, project roles, service limits and any setup that may take time. Start needed sign-ups early. Check for a reachable preview device. Identify the exact blocker and offer a practical way forward. Never delete the user’s files, change billing or move an existing project to free resources without permission.

For each connection, inspect what’s already installed and signed in. Perform the authorized setup you can. When the user needs to act, give them the exact link, the account or project to select, the action to take and what they should see afterward. Let them complete sign-in privately. Then verify access yourself where possible. If you cannot run a check, say so.

| When | Help them connect | How to verify |
| --- | --- | --- |
| Starting or opening the project | Git, compatible Node, their package manager and an Expo project. Create a project only for a new app. [T3 Code](https://t3.codes/) is an optional workspace. | Identify the folder, app config, SDK and lockfile. Start the existing app or a clean starter in a compatible runtime. |
| Giving the agent Expo guidance | [Expo Skills](https://docs.expo.dev/skills/) and the relevant [skills in this repo](skills/README.md) | Name the installed skills you can actually read and the task each covers. |
| Using Expo Services | [Expo account](https://expo.dev/signup), EAS CLI and [Expo MCP](https://docs.expo.dev/mcp/) where supported | Confirm the signed-in owner, project and access. Check before creating or linking a project. If MCP is unavailable, identify which CLI checks still work. |
| Sign-in or syncing across devices | A dedicated development project in [Supabase](https://supabase.com/dashboard/sign-up), Auth, Postgres and project-scoped Supabase MCP | Start MCP read-only. Inspect the schema. Through the app client or authorized test harness, use disposable accounts to prove sign-in, a private write and read, denied cross-account access and deletion. |
| Photos, files, voice notes or privileged work | Private Storage and authenticated server functions as needed | Save and retrieve real bytes. Deny a second account. Delete the file and check again. For live audio, prove a second client can hear it. |
| AI features, payments, email or notifications | Only the providers required by the feature. Use restricted credentials and test environments. | Verify a small server request, sandbox purchase, delivered message or device notification as applicable. Test a failure too. |
| Trying the app | [Expo Go or a development build](recommendations/preview.md). Offer AppDrop when they want to share an installable preview. | Open the app on the target phone. Verify the phone can reach its backend. Ask before uploading a binary. |
| Testing devices | Local devices or [Expo Simulators and agent-device](recommendations/testing.md) | Check access, capacity, build compatibility and likely costs first. Get approval for billed sessions. Test with nonpersonal data, report device results and stop sessions you start. |
| Measuring the app | [Expo Observe](recommendations/observe.md) and optionally product analytics for a specific question | Check the project early. On a native build, confirm startup and a successful action in the correct dashboard. Keep content and identifiers out of telemetry. |
| Shipping | [Build, Workflows, Update and Submit](recommendations/release.md) as needed | Confirm environments, signing, channels and the release target. Ask before distributing or deploying. |

Keep passwords, tokens and private keys out of chat, client code, Git and logs. If the app uses AI, help the owner create a restricted key and enter it directly in their server-side secret manager. Test from the server. Use development resources and disposable data. Obtain approval for charges, uploads, production changes and destructive operations on existing data.

Before implementing the feature, report **service / environment / check / result / next action**. Resolve required setup failures first. Mark checks that require a working screen or native build as pending and repeat them at that stage. Never claim a check passed because a dependency was installed.

## Agree on the plan together

Use [these design questions and references](PROMPTS.md#3-show-the-plan-and-let-the-user-change-it). Work from the first screen through the return visit. Ask which destinations belong in the nav bar, when a sheet should open, how Back and the keyboard should behave, which taps need haptics, and how loading and transitions should feel. Show options when the user wants to compare them. Offer sensible platform defaults for anything they leave to you. Respect Reduce Motion and preserve visual feedback when haptics are off.

After a decision, show what changed in the plan. Capture the first feature, screens, services, saved data, tests and deferred ideas in the user’s project. Ask whether that matches how they’d use it and incorporate feedback before implementing. Return to the plan after the first phone preview.

## Build, test and hand it back

1. Show the [screen plan](recommendations/design.md) and what each tap does. Include first launch, empty, loading, failure, retry, Back and Cancel. Use the [preview guide](recommendations/preview.md) to decide together how the user will try it on their phone.
2. Build one complete path from input to saved result and return visit. Use real data and providers. Include account recovery and deletion where relevant. Never invent sign-ins, users, saves or successful responses.
3. Run [verify-data](skills/verify-data/SKILL.md) for backend features and [mobile-review](skills/mobile-review/SKILL.md) for the UI. Check the [keyboard and sheets](recommendations/sheets.md), navigation, icons, haptics and loading on each platform. Distinguish physical tests from simulated ones.
4. Walk through [the checklist](CHECKLIST.md). Report the devices and builds tested, observations, failures, fixes and any remaining limitations. Show the user how to open the app and exactly what to try first.
5. Save setup instructions and the repeatable test in their project so another agent can continue. Use [the example's own instructions](postmark/README.md) only when working on that example.
