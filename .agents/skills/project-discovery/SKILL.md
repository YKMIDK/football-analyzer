---
name: project-discovery
description: Use when someone is starting a project, framing a new capability, or has an unclear goal whose audience, constraints, or success criteria could change the solution.
---

# Project discovery

## Overview

Turn the user's idea into a shared project brief that a capable agent can implement without inventing the product. Ask only for information that could change the outcome.

## Use this skill when

- A repository was created from Project Foundry and the project-specific brief is still empty.
- The requested feature has unresolved audience, behavior, technical constraints, or success measures.
- Several plausible approaches would lead to materially different results.

For a narrow change with clear requirements, use the existing brief and proceed without repeating discovery.

## Method

1. Read `README.md`, `AGENTS.md`, `docs/project-brief.md`, recent decisions, and the task issue before asking the user questions.
2. Separate what the user has said from assumptions. Ask the smallest useful open question when an unknown would change scope or design. Continue independent inspection while waiting.
3. Reflect the goal, audience, constraints, outcomes, and non-goals in plain language. Leave unavailable facts marked open; do not make up requirements.
4. For a meaningful product or architecture choice, present two or three viable approaches, their tradeoffs, and a recommendation tied to the brief. If one approach is clearly the only fit, explain why briefly.
5. Write the confirmed brief to `docs/project-brief.md`. Keep proposed decisions labeled as proposals; record approved durable decisions using `docs/decisions/README.md`.
6. Prepare a proportionate design and implementation plan. Wait for the user's approval before work that commits the project to a materially different product or architecture.

## Output contract

- Goal, audience, problem, success measures, non-goals, constraints, assumptions, and open decisions are visible in the brief.
- The user can distinguish confirmed requirements from the agent's recommendation.
- No implementation, GitHub write, account change, or publication is implied by approving the brief alone.

## Common mistakes

- Asking about details already answered in the repository or conversation.
- Reopening every technical decision for a small, reversible change.
- Silently turning an assumption into a requirement.
- Writing a long generic product spec that does not guide the next implementation decision.
