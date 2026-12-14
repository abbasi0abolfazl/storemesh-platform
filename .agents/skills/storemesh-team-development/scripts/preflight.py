#!/usr/bin/env python3
"""Read-only StoreMesh two-branch preflight. Never fetches or mutates Git."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

BRANCHES = ("main", "team/development")
REFS = {name: f"refs/heads/{name}" for name in BRANCHES}
TRACKING = {name: f"refs/remotes/origin/{name}" for name in BRANCHES}
BASELINE = "85e0236305870320e71a9decc60b54c658f4803e"
SLUG = "abbasi0abolfazl/storemesh-platform"
ACCEPTED_URLS = {
    f"https://github.com/{SLUG}", f"https://github.com/{SLUG}.git",
    f"https://github.com/{SLUG}/", f"git@github.com:{SLUG}.git",
    f"ssh://git@github.com/{SLUG}.git",
}
REQUIRED = (
    "AGENTS.md", "README.md", "CONTRIBUTING.md", "docs/README.md",
    "docs/project-baseline.md", "docs/anbarsys-spec.md",
    "docs/ui-backend-change-control.md", "docs/domain-rules.md",
    "docs/architecture.md", "docs/agent.md", "docs/instructure.md",
    "docs/status.md", "docs/journal.md", "docs/desicion.md",
)
ENV = {**os.environ, "GIT_OPTIONAL_LOCKS": "0", "GIT_TERMINAL_PROMPT": "0"}


def git(*args, cwd=None, timeout=20):
    return subprocess.run(["git", *args], cwd=cwd, env=ENV,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          timeout=timeout, check=False)


def out(result):
    return result.stdout.decode("utf-8", errors="replace").strip()


def require(result, label):
    if result.returncode:
        raise RuntimeError(label)
    return out(result)


def inspect(cwd, mode, verify_remote, owner_authorized):
    result = {"status": "BLOCKED", "mode": mode, "permanent_branches": list(BRANCHES),
              "baseline": BASELINE, "blockers": [], "warnings": [], "remote_verified": False,
              "mutations_performed": False, "owner_authorization_verified": False,
              "owner_authorization_asserted_by_flag": bool(owner_authorized)}
    blockers, warnings = result["blockers"], result["warnings"]
    try:
        root = Path(require(git("rev-parse", "--show-toplevel", cwd=cwd), "Not an accessible Git repository."))
        result["repository_root"] = str(root)
        fetch = git("remote", "get-url", "--all", "origin", cwd=root)
        push = git("remote", "get-url", "--push", "--all", "origin", cwd=root)
        fetch_urls, push_urls = out(fetch).splitlines(), out(push).splitlines()
        origin_ok = (fetch.returncode == push.returncode == 0 and len(fetch_urls) == len(push_urls) == 1
                     and fetch_urls[0] in ACCEPTED_URLS and push_urls[0] in ACCEPTED_URLS)
        result["canonical_origin"] = origin_ok
        if not origin_ok:
            blockers.append("Canonical origin fetch/push URL is not the approved central repository; no remote query.")
        br = git("symbolic-ref", "--quiet", "--short", "HEAD", cwd=root)
        branch = out(br) if br.returncode == 0 else None
        result["branch"] = branch
        expected = {"contributor": "team/development", "integration": "team/development",
                    "release": "team/development", "stable": "main"}.get(mode)
        if mode == "cleanup":
            if not owner_authorized:
                blockers.append("Cleanup inspection requires explicit owner authorization (--owner-authorized); no mutation is possible.")
            else:
                warnings.append("Cleanup mode is inventory-only. The CLI flag is an operator assertion, not independently verified authorization; no migration or deletion is authorized by this script.")
        elif branch != expected:
            blockers.append(f"Mode {mode} requires existing branch {expected}; current branch is {branch or 'detached HEAD'}.")
        head = git("rev-parse", "--verify", "HEAD", cwd=root)
        result["head"] = out(head) if head.returncode == 0 else None
        if head.returncode:
            blockers.append("HEAD is missing.")
        elif git("merge-base", "--is-ancestor", BASELINE, "HEAD", cwd=root).returncode:
            warnings.append("Historical baseline ancestry not established; verify repository history before integration.")
        st = git("status", "--porcelain=v1", "-z", "--untracked-files=all", "--ignore-submodules=none", cwd=root)
        counts = {"staged": 0, "unstaged": 0, "untracked": 0, "unmerged": 0}
        if st.returncode:
            blockers.append("Working tree status unavailable.")
        else:
            records = st.stdout.split(b"\0")
            i = 0
            while i < len(records):
                rec = records[i]; i += 1
                if not rec:
                    continue
                xy = rec[:2]
                if xy == b"??": counts["untracked"] += 1; continue
                if xy in {b"DD", b"AU", b"UD", b"UA", b"DU", b"AA", b"UU"}: counts["unmerged"] += 1
                if xy[:1] != b" ": counts["staged"] += 1
                if xy[1:2] != b" ": counts["unstaged"] += 1
                if b"R" in xy or b"C" in xy: i += 1
        result["working_tree"] = counts
        if any(counts.values()):
            warnings.append("Working tree is dirty. Preserve all changes; do not synchronize or stage automatically.")
            if mode != "cleanup": blockers.append("Dirty working tree blocks ordinary preflight; inspect and preserve existing work first.")
        ignored = git("ls-files", "--others", "--ignored", "--exclude-standard", "-z", cwd=root)
        result["ignored_file_count"] = len([x for x in ignored.stdout.split(b"\0") if x]) if ignored.returncode == 0 else None
        operations = []
        for name in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "sequencer", "BISECT_LOG"):
            p = Path(require(git("rev-parse", "--git-path", name, cwd=root), "Cannot inspect Git operation state."))
            if not p.is_absolute(): p = root / p
            if p.exists(): operations.append(name)
        result["operations_in_progress"] = operations
        if operations: blockers.append("Unfinished Git operation detected; preserve and escalate.")
        result["missing_documents"] = [p for p in REQUIRED if not (root / p).is_file()]
        if result["missing_documents"]: blockers.append("Required project documentation is missing.")
        refs = {}
        active_branch = expected or "team/development"
        for name in BRANCHES:
            local = git("rev-parse", "--verify", REFS[name], cwd=root)
            tracking = git("rev-parse", "--verify", TRACKING[name], cwd=root)
            refs[name] = {"local": out(local) if local.returncode == 0 else None,
                          "tracking": out(tracking) if tracking.returncode == 0 else None}
            if local.returncode:
                # Contributor/integration/release modes allow --single-branch clones of team/development
                # as long as origin/main is tracked; only stable mode requires a local main checkout.
                if mode in {"contributor", "integration", "release"} and name == "main" and tracking.returncode == 0:
                    warnings.append("Local main branch is absent (--single-branch checkout); origin/main tracking ref is present.")
                else:
                    blockers.append(f"Required local branch {name} is missing.")
            if tracking.returncode:
                blockers.append(f"Cached origin tracking ref for {name} is missing; fetch safely before proceeding.")
            if local.returncode == 0 and tracking.returncode == 0:
                ab = git("rev-list", "--left-right", "--count", f"{REFS[name]}...{TRACKING[name]}", cwd=root)
                if ab.returncode == 0:
                    ahead, behind = map(int, out(ab).split())
                    refs[name]["ahead"], refs[name]["behind"] = ahead, behind
                    if ahead or behind:
                        warnings.append(f"{name} local/tracking refs differ: ahead={ahead}, behind={behind}.")
                    if mode != "cleanup" and name == active_branch:
                        if ahead > 0 and behind > 0:
                            blockers.append(f"Branch {name} has diverged from origin/{name} (ahead={ahead}, behind={behind}); resolve before proceeding.")
                        elif behind > 0:
                            blockers.append(f"Branch {name} is behind origin/{name} by {behind} commit(s); controlled fast-forward synchronization required.")
        result["branches"] = refs
        if verify_remote and origin_ok:
            live = git("ls-remote", "--heads", "origin", *REFS.values(), cwd=root, timeout=30)
            live_map = {}
            if live.returncode == 0:
                for line in out(live).splitlines():
                    sha, ref = line.split("\t", 1); live_map[ref] = sha
            for name in BRANCHES:
                sha = live_map.get(REFS[name])
                refs[name]["live"] = sha
                if not sha: blockers.append(f"Live origin branch {name} could not be verified.")
                elif refs[name]["tracking"] != sha: blockers.append(f"Live origin/{name} differs from cached tracking ref; fetch and reassess without force.")
            result["remote_verified"] = len([n for n in BRANCHES if refs[n].get("live") and refs[n].get("live") == refs[n].get("tracking")]) == 2
        else:
            warnings.append("Live branch freshness not verified; use --verify-remote after a safe fetch.")
        if mode == "cleanup":
            result["status"] = "READY_FOR_INSPECTION" if owner_authorized and not blockers else "BLOCKED"
        elif blockers:
            result["status"] = "BLOCKED"
        elif not result["remote_verified"]:
            result["status"] = "UNVERIFIED_REMOTE"
        else:
            result["status"] = "READY"
    except (OSError, subprocess.TimeoutExpired, RuntimeError, ValueError) as exc:
        blockers.append(str(exc) if isinstance(exc, RuntimeError) else "Git/filesystem inspection failed or timed out.")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", default=".")
    parser.add_argument("--mode", choices=("contributor", "integration", "release", "stable", "cleanup"), default="contributor")
    parser.add_argument("--verify-remote", action="store_true", help="Read live origin/main and origin/team/development; no fetch")
    parser.add_argument("--owner-authorized", action="store_true", help="Required only to enter read-only cleanup inspection")
    args = parser.parse_args()
    result = inspect(args.repo, args.mode, args.verify_remote, args.owner_authorized)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0 if result["status"] in {"READY", "READY_FOR_INSPECTION"} else 2


if __name__ == "__main__":
    sys.exit(main())
