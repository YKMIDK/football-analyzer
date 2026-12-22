---
name: vercel-github-deploy
description: Use when a web project is intended for Vercel, or when preparing, previewing, releasing, or diagnosing a GitHub-linked Vercel deployment.
---

# Vercel and GitHub deployment

## Overview

Use this workflow only for a suitable web project. Let GitHub branches and pull requests drive preview review; keep production behavior and secrets explicit.

## Prepare the project

1. Read the brief and identify framework, build command, output directory, runtime requirements, and environment-variable names.
2. Verify the project has a reproducible build and a successful preview before configuring production.
3. Keep the environment-variable names in `.env.example`, with no real values. Add actual values in Vercel's protected project settings.
4. Link the intended GitHub repository to the correct Vercel account/team. Check repository permissions, root directory for monorepos, framework preset, and production branch.

## Preview and production

- Use a branch or pull request preview to review behavior without updating the production alias.
- Confirm the deployment corresponds to the expected branch and commit before sharing its URL.
- Production deployments may run automatically when the configured production branch changes. Explain that behavior before the user approves a merge or push to that branch.
- Do not buy, register, transfer, or expose a custom domain without the user's specific approval.
- Do not add a credential to GitHub Actions when the native Vercel Git integration can perform the deployment without it.

## Verify the result

1. Confirm the deployment completed successfully and record its URL and source commit.
2. Open the deployed site and inspect the user flow changed by the task, including responsive behavior when relevant.
3. Check deployment/runtime logs for relevant errors if the page does not match the preview.
4. Report whether the URL is a preview or production URL, what was checked, and any runtime or environment-variable gaps.

## Common mistakes

- Treating a successful build as proof that the deployed site works.
- Putting an API key in frontend code or committing it to `.env.example`.
- Assuming `main` is the production branch without checking Vercel settings.
- Merging a pull request without warning that it can trigger a production deployment.

## Reference

- [Deploy Git repositories with Vercel](https://vercel.com/docs/git)
- [Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)
