# Skills I give my agent

Start small. I want the agent to know how to ask about my app, how to run it and how to prove a feature works. I add more skills when we reach that part of the project.

## Use the skills in this repo

Point any agent at a linked `SKILL.md`, or install selected folders with [Skills CLI](https://skills.sh/). Review the files before installing. Choose project scope and the agent you use.

```sh
npx skills add torij2294/build-an-app --list
npx skills add torij2294/build-an-app --skill build-an-app --skill mobile-review --skill verify-data
```

| Use this | When I reach for it |
| --- | --- |
| [build-an-app](build-an-app/SKILL.md) | Start a project and verify every service |
| [catch-up](catch-up/SKILL.md) | Come back tomorrow and recover the decisions |
| [crossfire](crossfire/SKILL.md) | Challenge the plan before an expensive mistake |
| [walkthrough](walkthrough/SKILL.md) | Walk through a real flow with the person building it |
| [mobile-review](mobile-review/SKILL.md) | Check tabs, sheets, keyboard, motion and haptics |
| [verify-data](verify-data/SKILL.md) | Follow real submissions, ownership and deletion |

## Download the official skills too

```sh
npx skills add expo/skills
npx skills add supabase/agent-skills
npx skills add mattpocock/skills --skill grill-me
```

Choose the skills you need from the installer. Use [grill-me](https://skills.sh/mattpocock/skills/grill-me) to work through a decision one question at a time. Use [Supabase Postgres Best Practices](https://github.com/supabase/agent-skills) for database design and query review. Then [connect the actual services](../recommendations/setup.md).

| Job | [Expo Skills](https://docs.expo.dev/skills/) to look for |
| --- | --- |
| Start and organize | `expo-overview`, `expo-project-structure`, `expo-examples` |
| Screens and navigation | `expo-router`, `expo-ui`, `expo-native-ui`, `expo-animation` |
| Network and native features | `expo-data-fetching`, `expo-dev-client`, `expo-module` |
| Testing and analytics | `eas-simulator`, `eas-observe` |
| Build and release | `eas-workflows`, `eas-app-stores`, `eas-update`, `eas-update-insights`, `eas-hosting` |
| Maintenance | `expo-upgrade`, `expo-skill-eval` |

Confirm the skill names against the current installer. Only enable tools relevant to the project. A read-only design review doesn't need access to production accounts.
