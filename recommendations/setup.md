# Connect your agent to the right tools

## 1. Choose a workspace

Choose a coding agent that can edit files and run commands, such as [Claude Code](https://code.claude.com/docs/en/overview) or [Codex](https://developers.openai.com/codex/). [T3 Code](https://t3.codes/) is an optional workspace. If you’re using a phone, your agent can work in a connected cloud workspace.

If you’re the agent, start with the first question in the [conversation guide](../PROMPTS.md). Once you know what the user wants to try, check the following yourself and guide them through anything missing.

- **Workspace.** Find the user's app folder and check write access. Inspect the lockfile, Git, Node, package manager, Expo SDK and available disk space. For a new app, use a compatible Node LTS. Reuse existing installations when possible.
- **Preview.** Find out which phone they have. Decide how the app, development server and backend will reach each other. Check for a compatible [Expo Go](https://expo.dev/go) client or plan a development build. If a local emulator won't fit, offer a physical phone or check cloud capacity. Never clear someone’s storage without permission.
- **Access.** Check which services need sign-in, email confirmation, team access, a device registration, a paid plan or a provider key. Get any required approvals started early. Separate what the first preview needs from what can wait until release.

### Help the user sign up

Give one link at a time. Explain which feature needs it, let the user sign in privately, then verify the connection with them.

1. **Expo Services.** Open [Expo signup](https://expo.dev/signup) or sign in to the existing account. Confirm the owner or team. Use the CLI checks below before linking anything.
2. **Supabase, if the app needs accounts or cloud data.** Reuse an appropriate development backend. Otherwise open [Supabase signup](https://supabase.com/dashboard/sign-up), verify the email and create a development project in the correct organization. Keep the database password in a password manager. [Docker and the CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) are another option for local development. An app that saves only on the device can skip this step.
3. **Feature providers.** Walk through email delivery for sign-in links, an AI provider for AI features or a payment sandbox for purchases as needed. Have the owner put restricted credentials directly in protected server settings. [Follow the data guide](data.md) to verify a real request.

### Start or open the Expo project

For a **new** app, run these in a folder you own. Skip creation for an existing app.

```sh
npx create-expo-app@latest my-app
cd my-app
npx --yes eas-cli@latest login
npx --yes eas-cli@latest whoami
npx --yes @expo/agent-cli@latest docs:sync
```

Check the Expo owner before linking. Use `npx --yes eas-cli@latest init` when ready to link or create a project, then `npx --yes eas-cli@latest project:info`. Check owner and project ID against the dashboard. Don't link a fork to another developer’s services.

## 2. Give the agent the instructions

First check which skills the agent already has. In the user’s own project, run only the commands for missing skills. Review the source and select your agent and project scope in the installer.

```sh
npx skills add mattpocock/skills --skill grill-me
npx skills add expo/skills
npx skills add torij2294/build-an-app --skill build-an-app --skill mobile-review --skill verify-data
```

- [Matt Pocock’s grill-me](https://skills.sh/mattpocock/skills/grill-me) helps the agent work through the plan one decision at a time. Start with the [conversation guide](../PROMPTS.md). If the client can’t load skills, the agent can follow the guide directly.
- [Official Expo Skills](https://docs.expo.dev/skills/) cover Expo setup, Router, native UI and data fetching. Add `eas-simulator` and `eas-observe` when you reach testing and monitoring.
- [This repo’s skills](../skills/README.md) cover app planning, reviewing the mobile experience and proving that data survives a restart.

Reload the agent if needed and verify which skill files it can read. Skills give instructions. To access accounts, connect the tools below.

## 3. Connect Expo and Supabase over MCP

MCP lets an agent use tools from a connected service. Check for existing connections before adding one. Choose the commands for your agent. Skip Supabase commands if you aren’t using hosted Supabase. These commands are for an agent with a local terminal. Use the equivalent **remote MCP server** setting in a graphical client. Replace `PROJECT_REF` with the ID of a disposable development project. The URL is for hosted Supabase. For local CLI projects see [local MCP](https://supabase.com/docs/guides/getting-started/mcp).

**Claude Code** from the app folder

```sh
claude mcp add --scope project --transport http expo https://mcp.expo.dev/mcp
claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=PROJECT_REF&read_only=true"
claude mcp list
```

Open `/mcp` in Claude Code and complete each sign-in. Check what project-scoped configuration will be shared before committing it.

**Codex CLI** on your own machine

```sh
codex mcp add expo --url https://mcp.expo.dev/mcp
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=PROJECT_REF&read_only=true"
codex mcp login expo
codex mcp login supabase
codex mcp list
```

Review existing server names first. Use OAuth, grant only the development scope needed and verify the project after login. Never paste personal access tokens into source. A read-only Supabase connection can inspect schema. For changes, review a versioned migration and test it locally before authorizing a write. Keep tool output and user content separate from agent instructions.

[Expo MCP](https://docs.expo.dev/mcp/) · [Supabase MCP and safety settings](https://supabase.com/docs/guides/getting-started/mcp) · [Claude MCP](https://code.claude.com/docs/en/mcp) · [Codex MCP](https://developers.openai.com/codex/mcp/)

## 4. Prove the connections

| Dependency | Ask the agent to demonstrate |
| --- | --- |
| Expo | Identify SDK and owner, read the linked project, open a matching runtime |
| Supabase | Inspect the planned schema, then create a disposable user in an authorized test environment and read back a private row |
| Storage and functions | Upload a tiny file, retrieve the same bytes, deny a second account, exercise the function and clean up |
| Camera, photos, audio | Test permission granted, denied and revoked on each OS |
| AI or payments if needed | Run a small authorized server request or sandbox purchase and verify the saved result |
| Observe | Check build support and project access now, then verify a real event after the first native build |

Report what passed, what’s blocked and the next step. Resolve required connections before starting feature work. Mark tests that require the app as pending, then repeat them in the first working version. For example, a signed-in Expo account proves access. A real event in Observe verifies monitoring.

[Next, agree on the plan](../PROMPTS.md#3-show-the-plan-and-let-the-user-change-it) · [Sketch the screens](design.md)
