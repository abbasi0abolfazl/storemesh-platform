#!/usr/bin/env python3
"""Read-only Git preflight for ordinary StoreMesh contributors.
Exit 0 = clean, synchronized, documented checkout; 2 = blocked.
Does not fetch, switch, stage, write configuration, or publish anything.
"""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

BRANCH = "team/development"
REF = "refs/heads/" + BRANCH
TRACKING = "refs/remotes/origin/" + BRANCH
BASELINE = "85e0236305870320e71a9decc60b54c658f4803e"
SLUG = "abbasi0abolfazl/storemesh-platform"
ACCEPTED_URLS = {
    f"https://github.com/{SLUG}",
    f"https://github.com/{SLUG}.git",
    f"git@github.com:{SLUG}",
    f"git@github.com:{SLUG}.git",
    f"ssh://git@github.com/{SLUG}",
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
    # Never echo stderr or raw remote URLs: these can contain credentials.
    return subprocess.run(["git", *args], cwd=cwd, env=ENV,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          timeout=timeout, check=False)


def out(result):
    return result.stdout.decode("utf-8", errors="replace").strip()


def require_ok(result, label):
    if result.returncode:
        raise RuntimeError(label)
    return out(result)


def inspect(cwd, verify_remote=False):
    result = {"status": "BLOCKED", "allowed_branch": BRANCH,
              "baseline": BASELINE, "blockers": [], "remote_verified": False}
    blockers = result["blockers"]
    try:
        root = Path(require_ok(git("rev-parse", "--show-toplevel", cwd=cwd),
                               "Not an accessible Git working tree."))
        result["repository_root"] = str(root)
        fetch = git("remote", "get-url", "--all", "origin", cwd=root)
        push = git("remote", "get-url", "--push", "--all", "origin", cwd=root)
        urls = out(fetch).splitlines() + out(push).splitlines()
        origin_ok = (fetch.returncode == push.returncode == 0 and
                     len(out(fetch).splitlines()) == len(out(push).splitlines()) == 1 and
                     all(u in ACCEPTED_URLS for u in urls))
        result["canonical_origin"] = origin_ok
        if not origin_ok:
            blockers.append("Origin fetch/push URL is not the approved central repository; no remote query.")
        branch = git("symbolic-ref", "--quiet", "--short", "HEAD", cwd=root)
        result["branch"] = out(branch) if branch.returncode == 0 else None
        if result["branch"] != BRANCH:
            blockers.append("Wrong branch or detached HEAD; preserve checkout and stop.")
        head = git("rev-parse", "--verify", "HEAD", cwd=root)
        result["head"] = out(head) if head.returncode == 0 else None
        if head.returncode:
            blockers.append("HEAD is missing.")
        else:
            if git("merge-base", "--is-ancestor", BASELINE, "HEAD", cwd=root).returncode:
                blockers.append("Approved baseline ancestry not established (possibly shallow history).")
        st = git("status", "--porcelain=v1", "-z", "--untracked-files=all", "--ignore-submodules=none", cwd=root)
        if st.returncode:
            blockers.append("Working tree status unavailable.")
        else:
            records = st.stdout.split(b"\0")
            counts = {"staged": 0, "unstaged": 0, "untracked": 0, "unmerged": 0}
            i = 0
            while i < len(records):
                rec = records[i]
                i += 1
                if not rec:
                    continue
                xy = rec[:2]
                if xy == b"??":
                    counts["untracked"] += 1
                    continue
                if xy in {b"DD", b"AU", b"UD", b"UA", b"DU", b"AA", b"UU"}:
                    counts["unmerged"] += 1
                if xy[:1] != b" ":
                    counts["staged"] += 1
                if xy[1:2] != b" ":
                    counts["unstaged"] += 1
                if b"R" in xy or b"C" in xy:
                    i += 1  # second pathname in porcelain -z rename/copy record
            result["working_tree"] = counts
            if any(counts.values()):
                blockers.append("Existing changes detected. Preserve all work; no automatic synchronization or editing.")
        result["ignored_files"] = "Not enumerated; may contain valuable local data. Never clean or overwrite."
        operations = []
        for name in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "sequencer", "BISECT_LOG"):
            path = Path(require_ok(git("rev-parse", "--git-path", name, cwd=root), "Cannot inspect Git operation state."))
            if not path.is_absolute():
                path = root / path
            if path.exists():
                operations.append(name)
        result["operations_in_progress"] = operations
        if operations:
            blockers.append("Unfinished Git operation detected; escalate without aborting or overwriting it.")
        result["missing_documents"] = [p for p in REQUIRED if not (root / p).is_file()]
        if result["missing_documents"]:
            blockers.append("Required project documents are missing; owner must resolve onboarding documentation.")
        tr = git("rev-parse", "--verify", TRACKING, cwd=root)
        result["cached_remote_sha"] = out(tr) if tr.returncode == 0 else None
        if tr.returncode:
            blockers.append("Shared tracking ref absent; verify the remote and fetch existing ref without force.")
        else:
            if git("merge-base", "--is-ancestor", BASELINE, TRACKING, cwd=root).returncode:
                blockers.append("Shared tracking ref ancestry not established.")
            if head.returncode == 0:
                ab = git("rev-list", "--left-right", "--count", f"HEAD...{TRACKING}", cwd=root)
                if ab.returncode == 0:
                    ahead, behind = map(int, out(ab).split())
                    result.update(ahead=ahead, behind=behind)
                    if ahead or behind:
                        blockers.append("Local/remote history differs; follow the preservation and sync procedure.")
                else:
                    blockers.append("Ahead/behind comparison unavailable.")
        if verify_remote and origin_ok:
            live = git("ls-remote", "--exit-code", "--heads", "origin", REF, cwd=root, timeout=30)
            rows = out(live).splitlines()
            if live.returncode == 0 and len(rows) == 1 and rows[0].endswith("\t" + REF):
                sha = rows[0].split("\t", 1)[0]
                result["live_remote_sha"] = sha
                result["remote_verified"] = sha == result["cached_remote_sha"]
                if not result["remote_verified"]:
                    blockers.append("Live branch differs from cached tracking ref; fetch and reassess without force.")
            else:
                blockers.append("Live team branch unavailable or authentication/network failed; no freshness claim.")
        elif not verify_remote:
            blockers.append("Live freshness not checked; run --verify-remote after a non-forced fetch.")
        result["status"] = "READY" if not blockers else "BLOCKED"
    except (OSError, subprocess.TimeoutExpired, RuntimeError, ValueError) as exc:
        # Avoid emitting raw exception content that could contain credential-bearing commands.
        blockers.append(str(exc) if isinstance(exc, RuntimeError) else "Git or filesystem check failed or timed out.")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", default=".", help="Path to inspect (default current directory)")
    parser.add_argument("--verify-remote", action="store_true", help="Read live team ref with ls-remote; no fetch")
    args = parser.parse_args()
    result = inspect(args.repo, args.verify_remote)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0 if result["status"] == "READY" else 2


if __name__ == "__main__":
    sys.exit(main())
