<!--
SYNC IMPACT REPORT
==================
Version change: (uninitialized template) → 1.0.0
Bump rationale: Initial ratification of the project constitution (MAJOR baseline).

Principles (initial adoption):
  + I.   Test-Driven Development (NON-NEGOTIABLE)
  + II.  Design System Fidelity
  + III. Type Safety & Static Gates
  + IV.  Simplicity & YAGNI
  + V.   Verification Before Completion

Sections added:
  + Technology & Testing Standards
  + Development Workflow & Quality Gates
  + Governance

Sections removed: none (initial version).

Templates & artifacts reviewed for consistency:
  ✅ .specify/templates/plan-template.md   — Constitution Check gate filled with concrete gates.
  ✅ .specify/templates/tasks-template.md  — Tests changed from OPTIONAL to MANDATORY (test-first) to
                                             satisfy Principle I.
  ✅ .specify/templates/spec-template.md   — Reviewed; acceptance scenarios already mandatory, no change.
  ✅ CLAUDE.md / DESIGN.md                  — Referenced as authoritative for design tokens (Principle II);
                                             no edits required.

Follow-up TODOs: none. RATIFICATION_DATE set to initial adoption date 2026-07-09.
-->

# Mini Notion Constitution

Mini Notion is a Notion-style notes/to-do web app built on Next.js (App Router), React, and
TypeScript. This constitution defines the non-negotiable engineering principles for the project.
It complements — and is bounded by — `CLAUDE.md` (session rules) and `DESIGN.md` (visual system),
which remain authoritative for their domains.

## Core Principles

### I. Test-Driven Development (NON-NEGOTIABLE)

All production code MUST be produced by following the superpowers `test-driven-development` skill
(invoke `/test-driven-development` before writing implementation code). This applies to every new
feature, bug fix, refactor, and behavior change.

- **The Iron Law**: NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST. Any implementation code written
  before its test MUST be deleted and re-implemented from the test — not kept "as reference", not
  "adapted" while writing the test. Delete means delete.
- **Red-Green-Refactor** is strictly enforced with two MANDATORY observations:
  - **Verify RED**: run the test and watch it FAIL for the expected reason (feature missing, not a
    typo/compile error). A test that passes immediately tests the wrong thing.
  - **Verify GREEN**: after writing the minimal code, watch it PASS with **pristine output** (no
    errors, no warnings), and confirm no other tests broke.
  - **Refactor** only while green; refactoring adds no new behavior.
- **Mocking policy** (from the skill's `testing-anti-patterns.md`) is binding:
  - Tests MUST verify real behavior, not mock behavior. Real code is preferred; use test doubles,
    dependency injection, or fake timers before reaching for mocks. Mocks only when unavoidable.
  - NEVER assert on the existence of a mock (`*-mock` test IDs are a red flag).
  - NEVER add test-only methods to production code; put test helpers in test utilities.
  - NEVER mock without understanding the dependency's side effects; mock at the lowest correct level.
  - When a mock is unavoidable, it MUST mirror the COMPLETE real data structure, not just the fields
    the current test happens to read.
- **Bugs**: reproduce with a failing test first, then fix. Never fix a bug without a test.
- **Exceptions** (throwaway prototypes, generated code, pure configuration) require explicit human
  approval before skipping. "Just this once" is a rationalization, not an exception.

**Rationale**: If you did not watch the test fail, you do not know that it tests the right thing.
Test-first forces edge-case discovery before implementation and makes every change verifiable.

### II. Design System Fidelity

Visual work MUST honor the rules in `CLAUDE.md` and `DESIGN.md`.

- Before ANY design work (new/modified components, screens, or changes to color, spacing,
  typography, shadow, motion, or the `:root` tokens in `app/globals.css`), read `DESIGN.md` first.
- Reuse existing tokens before inventing new ones. Prefer semantic aliases (`--text-*`,
  `--surface-*`, `--border-*`, `--accent`) over raw primitives (`--nt-*`) in components.
- A new token requires updating `app/globals.css` AND `DESIGN.md` in the **same commit**.

**Rationale**: Code is the source of truth and documentation follows code; a single token vocabulary
keeps the UI coherent.

### III. Type Safety & Static Gates

TypeScript `strict` mode stays ON. `any` and `@ts-ignore`/`@ts-expect-error` are prohibited unless
accompanied by an inline comment justifying the specific, local reason. `npm run lint` (next lint)
MUST pass with no new warnings before any change is considered complete. Type errors block merge.

**Rationale**: Static guarantees catch whole classes of defects before tests even run.

### IV. Simplicity & YAGNI

Write the minimal code required to pass the current failing test. No speculative parameters, options,
abstractions, or "while I'm here" features. Any complexity beyond the simplest working design MUST be
justified in the plan's Complexity Tracking table.

**Rationale**: Over-engineering is unearned cost; the test defines exactly what is needed now.

### V. Verification Before Completion

Never claim work is "done", "fixed", or "passing" without running the relevant commands and observing
their output, per the superpowers `verification-before-completion` skill. Evidence precedes assertion.
Before marking a task complete or opening a PR, `npm test` and `npm run lint` MUST be green, and for
changes that ship UI or build output, `npm run build` MUST succeed — with pristine output in each.

**Rationale**: "It should work" is not evidence. Only observed, reproducible output is.

## Technology & Testing Standards

- **Stack**: Next.js 15 (App Router), React 19, TypeScript 5.7 (`strict`), CSS custom-property
  design tokens (`app/globals.css`).
- **Test framework**: Vitest 4 + `@testing-library/react` 16 + `@testing-library/jest-dom` + jsdom.
  - Config: `vitest.config.ts` (jsdom environment, `globals: true`, `@/*` alias mirroring
    `tsconfig.json`). Matchers registered in `vitest.setup.ts`.
- **Test conventions**:
  - Test files are named `*.test.ts` / `*.test.tsx` (or `*.spec.*`), colocated with the unit under
    test or under a feature `tests/` directory.
  - Prefer fake timers and dependency injection over mocks (see Principle I mocking policy).
  - One behavior per test; the test name describes the behavior. Split any test whose name needs
    "and".
- **Commands**:
  - `npm test` — one-shot run (use `npm test <path>` for single-file RED/GREEN verification).
  - `npm run test:watch` — watch mode for the Red-Green-Refactor loop.

## Development Workflow & Quality Gates

- Features flow through the spec-kit lifecycle: `/speckit-specify` → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-implement`. Within implementation, every unit follows the Principle I
  TDD cycle.
- **Completion gates** (ALL must hold before a task/PR is marked complete):
  1. Every new function/behavior has a test that was **watched failing first** (RED then GREEN).
  2. `npm test` is green with pristine output.
  3. `npm run lint` is clean; no type errors.
  4. Any design change updated `DESIGN.md` + tokens in the same commit (Principle II).
  5. No unjustified complexity (Principle IV); justify exceptions in Complexity Tracking.
- **Code review** uses the superpowers `requesting-code-review` / `receiving-code-review` skills and
  verifies gate compliance (including TDD evidence), not performative approval.
- Commit after each task or logical green step.

## Governance

- This constitution supersedes ad-hoc practices. Where it overlaps with `CLAUDE.md` and `DESIGN.md`,
  those documents remain authoritative for their specific domains (session rules and design tokens);
  this constitution governs engineering discipline.
- **Amendments**: propose via a change that updates this file and its Sync Impact Report, states the
  rationale, and bumps the version. Dependent templates in `.specify/templates/` MUST be updated in
  the same change when a principle affects them.
- **Versioning** (semantic):
  - **MAJOR**: removal or incompatible redefinition of a principle, or a breaking governance change.
  - **MINOR**: a new principle/section, or materially expanded guidance.
  - **PATCH**: clarifications, wording, or non-semantic refinements.
- **Compliance**: every plan MUST pass the Constitution Check gate before Phase 0 and re-check after
  design. Violations are either removed or justified in the plan's Complexity Tracking table.
- **Runtime guidance**: use `CLAUDE.md` for session/design rules and `DESIGN.md` for visual decisions.

**Version**: 1.0.0 | **Ratified**: 2026-07-09 | **Last Amended**: 2026-07-09
