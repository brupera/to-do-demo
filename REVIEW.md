# Review policy

Used by human reviewers, the `/sdlc-core:review` skill and the `reviewer` subagent.
AI review is advisory. A human approver approves and merges every merge request.

## Blockers (must be fixed before merge)

- A bug that produces wrong results, data loss or a crash.
- A breach of the security-baseline skill (missing authorisation check, injection, secrets, sensitive data in logs).
- An acceptance criterion in spec.md that is not implemented or has no test.
- Tests deleted, skipped or weakened without a reason in plan.md.
- A database migration without a rollback path.

## Major (fix in this MR unless the reviewer agrees otherwise)

- Files changed that are not in plan.md, without explanation.
- Missing error handling on an external call.
- A new dependency not named in the spec or plan.
- docs/system/ not updated when behaviour changed.

## Minor (comment only)

- Naming, readability and small simplifications.
- Do not comment on formatting; the formatter handles it.

## Project-specific rules

<Tech lead: add rules for this project, for example performance budgets or module boundaries.>
