---
name: project-quality
description: Use when reviewing an implementation, interface, data flow, or release decision and the project needs suitable verification evidence or a clear quality handoff.
---

# Project quality

## Overview

Choose checks that match the actual stack, user impact, and change. A green check is evidence only for what the check covers.

## Method

1. Read the acceptance criteria and inspect the changed files and surrounding implementation.
2. Select relevant checks from commands already present in the repository: formatting, static analysis, tests, build, accessibility, browser behavior, migration checks, or domain-specific invariants. Do not invent a command or claim a result you did not observe.
3. Run only the checks needed for this change and authorized by the user and environment. If the task is documentation-only, use structural, link, and format checks rather than an application test suite.
4. For a user-facing interface, inspect the rendered result at relevant viewport sizes and check loading, empty, error, and success states that the change touches.
5. Review the final diff for unrelated edits, secrets, broken references, accessibility regressions, and consistency with the brief.
6. Report each check as passed, failed, skipped, or unavailable. Include the command or observation and the practical limitation.

## Quality handoff

Before a review or release, provide:

- Acceptance criteria checked and remaining gaps.
- Files and behaviors changed.
- Verification evidence, failures, and checks not run.
- Preview URL or screenshot reference when one exists.
- Known risks and the next decision needed from the user.

## Common mistakes

- Treating a build as proof that the interface is usable.
- Reporting planned checks as completed checks.
- Running every possible test regardless of scope, cost, or authorization.
- Hiding a failure because another check passed.
- Declaring production ready without inspecting the deployed version when a live release was requested.
