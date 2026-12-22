# Connect your agent to the right tools

## 1. Choose a workspace

Use a terminal-capable agent like [Claude Code](https://code.claude.com/docs/en/overview) or [Codex](https://developers.openai.com/codex/). I used [T3 Code](https://t3.codes/) in the walkthrough. Install Git and the Node LTS your Expo SDK supports. For the example use Node 22.22 or a compatible newer LTS. A cloud workspace also works if you're on a phone.

Create an [Expo account](https://expo.dev/signup) and a [Supabase account](https://supabase.com/dashboard/sign-up). Supabase can run locally with [Docker and the CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) or in a dedicated hosted development project. Pick one path. [Postmark has its own exact setup](../postmark/README.md).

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

```sh
npx skills add expo/skills
```

Use the installer to pick your agent, scope and relevant [official Expo Skills](https://docs.expo.dev/skills/). Start with the overview, Router, native UI and data fetching. Add EAS Simulators and Observe for testing. [My skills and the rest of the list](../skills/README.md) explain when to use each. Restart the agent and ask it to name the skill files it can read. A skill gives instructions. A connected tool gives access.

## 3. Connect Expo and Supabase over MCP

These commands are for an agent with a local terminal. Use the equivalent **remote MCP server** setting in a graphical client. Replace `PROJECT_REF` with the ID of a disposable development project. The URL is for hosted Supabase. For local CLI projects see [local MCP](https://supabase.com/docs/guides/getting-started/mcp).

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

Have the agent show what passed, what failed and what it needs. Fix required setup before it starts building. [Next, map the screens](design.md).
