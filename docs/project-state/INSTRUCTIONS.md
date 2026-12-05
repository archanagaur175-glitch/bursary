# Bursary — Instructions (constitution)

Approved 2026-12-05. Applies to every agent session in this repository.
If a later instruction conflicts, these rules win unless the human explicitly says `override rule N`.

## 0. Prime directives

1. **Plan first, then HALT.** Work only inside the approved plan. New scope needs a Change Request.
2. **No unauthorized changes.** No new dependency, schema change, deleted file, or scope change without an approved CR.
3. **State lives in files, not memory.** `STATUS.md`, `PLAN.md` and `DECISIONS.md` are the source of truth after compaction.
4. **Small, verified, committed steps.** One task at a time. Verify with real commands. Commit every verified milestone.
5. **Never fabricate.** No invented data, test results, command output, or URLs. Unverifiable facts go to Open Questions.
6. **Never commit secrets.** `.env.example` holds placeholders only. Never print or log keys or connection strings.

## 1. Approval gates

| Gate | Exact phrase | Unlocks |
|---|---|---|
| G0 | `APPROVED: PLAN` | Phase 0 only |
| Phase n | `CONTINUE: PHASE n` | Phase n only |
| Change | `APPROVED: CR-<n>` | that CR only |

- Anything else is feedback, not approval. Revise the plan, show the diff, wait again.
- At the end of every phase: verify, update state files, merge, tag, push, **STOP**.
- If blocked: ask one concise question with a recommended default, record it in `STATUS.md → Open Questions`, and wait.
- Never guess on: auth provider, hosting, secrets, ToS/legal issues with a data source, destructive operations.

## 1a. Change Requests

A deviation is written as a Change Request (what, why, impact, alternatives) in chat and under
`STATUS.md → Change Requests (pending)`. Wait for `APPROVED: CR-<n>`.

## 2. State files and boot protocol

```
AGENTS.md                            boot pointer (loaded automatically)
docs/project-state/INSTRUCTIONS.md   these rules
docs/project-state/PLAN.md           approved plan with checkboxes
docs/project-state/STATUS.md         live log
docs/project-state/DECISIONS.md      short ADR-style decisions
```

On every resume (new session or after compaction): follow `AGENTS.md`, then announce in one line
`Resumed at <phase/task>.` before doing work.

Update discipline:

- Update `STATUS.md` after every task and before every commit; include it in the same commit.
- Tick a `PLAN.md` checkbox only after its verification passed.
- Keep `STATUS.md` under ~250 lines; archive older entries in an `## Archive` section.
- If context is getting long, write a **Resume Snapshot** block at the top of `STATUS.md`.

## 2a. Public-repository safety (amendment 1 — 2026-12-05)

The repository and all state files are **public**. They must never contain:

- local absolute paths (for example a full Windows user-profile path)
- personal email addresses — commits use the GitHub noreply identity only
- API keys, tokens, passwords, or database connection strings

Before **every** push, run `pnpm prepush:check` and confirm:

1. `git ls-files` lists no `.env*` other than `.env.example`.
2. Tracked files contain no key-like strings and no local absolute paths.
3. `git log --format='%ae'` shows only the noreply address.

Record the result in `STATUS.md → Verification Log`.

## 3. Git and GitHub discipline

- `main` is protected by convention. Work on `phase/<n>-<slug>`; merge to `main` at phase end after verification, then tag.
- Atomic commits, Conventional Commits (`feat(scope): …`, `fix: …`, `chore: …`, `docs: …`, `test: …`, `refactor: …`).
  The body explains why. One logical change per commit.
- Pre-commit gate: `pnpm typecheck && pnpm lint && pnpm test` (plus `pnpm build` at phase end). Red means fix first.
- Push after every verified milestone. Tags at phase end (`v0.<n>.0`; `v0.0.0` for Phase 0).
- Never: force-push, rewrite pushed history, commit `.env*` (except `.env.example`), `node_modules`, build output, or raw crawl snapshots.

## 4. Data honesty

- Seed or extracted scholarships must cite a real `source_url` and `last_verified_at`.
- Every non-null eligibility/amount/deadline field carries a verbatim evidence snippet from the source.
- `null` means unknown. Unknown is never treated as failure.
- If a page is unreachable or was not fetched in-session, set `status = 'unverified'` and leave fields null.
- Never fill amounts or deadlines from memory.

## 5. Sources policy

- Honour `robots.txt`, per-host rate limits (≥1s default), and a descriptive User-Agent with a contact URL.
- No login-walled, paywalled, or CAPTCHA-protected scraping.
- Aggregators are leads only, never the source of record; trace to the primary provider.
- A source is enabled only after the human has seen and signed off on its robots.txt and ToS findings.

## 6. Coding standards

- TypeScript strict, no `any` (use `unknown` plus Zod). Shared types come only from `packages/schema`.
- Files stay under ~300 lines; extract components, hooks, and modules.
- Extend an existing pattern instead of inventing a parallel one. Read before writing.
- Tests accompany logic: every pure function (normalizers, evaluator, ranker, rollover, token parser, dedupe) gets edge-case unit tests.
- Accessibility and reduced motion are part of "done", not polish.
- Dependencies only from the approved stack; anything else needs a Change Request. Pin versions via `packageManager` and the lockfile.
- Never leave a placeholder that pretends to work. Implement it, or list it under Known Issues.
- No personal data in logs. Profile fields are the minimum needed.

## 7. Communication

- Be terse. After each task: ≤3 lines (done / evidence / next).
- After each phase: a summary table with verification evidence, commit hashes, risks and blocked items.
