# Stable release workflow

Release is a separate owner-authorized task. It is not part of Skill redesign or current branch consolidation/cleanup.

1. Confirm `team/development` candidate SHA, clean state, required CI, security, database migration/backup and product acceptance evidence.
2. Verify canonical `origin` and live `main`/`team/development` SHAs.
3. Prepare a reviewed PR from `team/development` to `main`; never create a release branch.
4. Verify independent owner approval, required status checks and active GitHub rulesets. A successful local test is not a merge authorization.
5. Wait for explicit owner instruction before merge. No automatic merge, push, tag or deployment.
6. After a future approved merge, fetch and fast-forward `team/development` from `origin/main` only if clean, non-divergent and safe.
7. Report exact SHAs and CI status.

**Current delivery restriction:** do not merge, push or otherwise modify `main` during the Skill redesign and repository consolidation/cleanup deliveries. Keep `main` stable and unchanged.
