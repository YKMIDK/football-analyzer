---
name: github-project-setup
description: Use when creating a project repository from a template, connecting a coding agent to GitHub, setting up branches and pull requests, or preparing cloud development files.
---

# GitHub project setup

## Overview

Keep GitHub as the durable source of truth for project files and handoffs. Prepare repository files yourself; guide the user through account connections and settings that require their identity or authority.

## Create and prepare the repository

1. If this repository is still Project Foundry, use GitHub's **Use this template** flow to create a separate project repository. Update its description and README for the real project.
2. Read the chosen platform's current GitHub connection instructions. Ask the user to connect only the project repository needed for the task; do not broaden access to other repositories.
3. Keep `main` as the reviewed baseline. Use one issue or brief per coherent task and one feature branch per active task when the provider supports it.
4. Before another agent continues, sync the latest GitHub state and inspect the current branch and uncommitted changes. Do not have two unsynchronized agents edit the same branch.
5. Add stack-specific CI only after the project stack and package commands are known. Use least privilege for workflow permissions and do not expose secrets to untrusted pull request code.
6. If the owner wants branch protection or rulesets, explain the proposed rule and ask before changing repository settings. Do not assume plan or account support.

## Connect each agent

- **Claude Code:** connect the GitHub App or supported GitHub method in Claude Code; start a cloud session on the target repository and branch.
- **Codex Cloud:** connect the GitHub account, include the repository in a cloud environment, and verify that the task can read the repository before editing.
- **Antigravity Remote Agents:** attach the GitHub repository as a project resource. Once the stack is selected, create `.agents/environment.json` with the actual install and optional terminal commands. Keep credentials in the Antigravity environment settings, not the file.
- **Google AI Studio Build:** import or link the repository from Build mode. Use its GitHub panel to inspect pending changes. After the user approves that exact diff, the user or agent may use the panel button to create the commit and push. Pull/sync GitHub changes before continuing after another agent.
- **Codespaces:** use only when the user requests it or the project needs that environment; it is not required for this template.

Feature names and account requirements can change. If a cloud option is missing, check plan availability, organization policy, and repository authorization in that provider instead of asking the user to download the project by default.

## Approval and Git operations

- Show the branch, diff summary, verification results, and destination before committing or pushing.
- Ask for an explicit go-ahead for the current reviewed changes before any GitHub write. Do not treat approval of a plan as approval to push later changes.
- Prefer pushing an approved feature branch and opening a pull request. Merge to `main` only after review and authorization.
- If a provider's GitHub control pushes to its linked branch, identify that branch and expected effect before the user approves.
- Do not force-push, rewrite remote history, merge, or delete a branch without explicit authorization.

## Secrets and settings

- Commit only names and safe placeholders in `.env.example`.
- Put runtime secrets in the hosting provider or the agent's protected environment settings. Store GitHub Actions credentials as repository or environment secrets with the smallest required permissions.
- Never ask the user to paste a secret into a source file, issue, pull request, or shared handoff.
- Repository access, cloud environments, branch rules, and billing/usage limits are separate account settings. State which one is needed and what it enables.

## Setup checklist

- [ ] A distinct GitHub repository exists for the project.
- [ ] The brief and first task are visible in GitHub.
- [ ] The selected agent is connected to that repository and branch.
- [ ] The user knows where the agent shows its progress and diff.
- [ ] A sync/handoff method is documented before switching agents.
- [ ] Commit and push remain behind review of the current diff.
- [ ] Any stack-specific CI and secrets are configured in the correct service.

## References

- [Create a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
- [GitHub issue form schema](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema)
- [Claude Code cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web)
- [Codex Cloud](https://help.openai.com/en/articles/20001545-using-codex-cloud)
- [Antigravity Remote Agents](https://antigravity.google/docs/remote-agents/)
- [Google AI Studio Build and GitHub](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
