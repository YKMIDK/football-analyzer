---
name: agent-handoff
description: Use when pausing, finishing a task, switching coding-agent providers, or handing a repository change to another agent or person.
---

# Agent handoff

## Overview

Make project state durable in GitHub without trying to transfer a private conversation. Capture only the information the next person needs to continue safely.

## Handoff procedure

1. Inspect the current repository, branch, issue/PR, changed files, and sync status. Distinguish committed changes from work still held only in the agent's environment.
2. Update `docs/agent-handoff.md` with the task, status, decisions, changed paths, verification evidence, remaining work, and next action.
3. Link the handoff to its GitHub issue or PR when one exists. Put long-term choices in `docs/decisions/`, not only in chat.
4. Report progress in the current agent interface and name the exact GitHub branch or PR for the next agent.
5. Before switching providers, check the agent's GitHub status. After the user approves a GitHub write, sync the approved changes and verify that the expected branch or commit is visible remotely.
6. Tell the next agent to read the brief, issue/PR, handoff, relevant decisions, and latest remote diff before editing.

## Do not

- Say another provider can see this conversation or private task state.
- Describe local or remote uncommitted edits as already present on GitHub.
- Start a second agent on the same unsynchronized branch.
- Put credentials, private data, or unnecessary conversation transcripts in the handoff.
- Commit, push, merge, or resolve conflicts as part of a handoff without the user's approval for that action.

## Example

> `feature/account-settings` is pushed as PR #12. The interface and empty state are implemented. `npm run check` passed; browser review at mobile width is still needed. Next: review the preview URL in the PR and fix any keyboard-navigation issue. No merge is approved.
