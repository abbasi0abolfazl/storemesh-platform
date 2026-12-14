#!/usr/bin/env python3
"""Read-only inventory of StoreMesh branches, unique commits and worktrees."""
import argparse
import json
import os
from pathlib import Path
import subprocess

ENV = {**os.environ, "GIT_OPTIONAL_LOCKS": "0", "GIT_TERMINAL_PROMPT": "0"}
PERMANENT = ("main", "team/development")


def git(*args, cwd=None, timeout=30):
    return subprocess.run(["git", *args], cwd=cwd, env=ENV, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE, timeout=timeout, check=False)


def text(p):
    return p.stdout.decode("utf-8", errors="replace").strip()


def status_counts(path):
    p = git("status", "--porcelain=v1", "-z", "--untracked-files=all", "--ignore-submodules=none", cwd=path)
    c = {"staged": 0, "unstaged": 0, "untracked": 0, "unmerged": 0}
    if p.returncode: return None
    rows = p.stdout.split(b"\0"); i = 0
    while i < len(rows):
        r = rows[i]; i += 1
        if not r: continue
        xy = r[:2]
        if xy == b"??": c["untracked"] += 1; continue
        if xy in {b"DD", b"AU", b"UD", b"UA", b"DU", b"AA", b"UU"}: c["unmerged"] += 1
        if xy[:1] != b" ": c["staged"] += 1
        if xy[1:2] != b" ": c["unstaged"] += 1
        if b"R" in xy or b"C" in xy: i += 1
    ignored = git("ls-files", "--others", "--ignored", "--exclude-standard", "-z", cwd=path)
    c["ignored"] = len([x for x in ignored.stdout.split(b"\0") if x]) if ignored.returncode == 0 else None
    return c


def unique(ref, root):
    bases = []
    for candidate in ("refs/heads/main", "refs/heads/team/development",
                      "refs/remotes/origin/main", "refs/remotes/origin/team/development"):
        if git("rev-parse", "--verify", "--quiet", candidate, cwd=root).returncode == 0:
            bases.append(candidate)
    p = git("rev-list", "--topo-order", "--reverse", ref, "--not", *bases, cwd=root)
    if p.returncode: return {"count": None, "commits": [], "error": "rev-list failed"}
    commits = []
    for sha in text(p).splitlines():
        q = git("show", "-s", "--format=%H%x09%s", sha, cwd=root)
        if q.returncode == 0: commits.append(text(q))
    return {"count": len(commits), "commits": commits}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", default=".")
    ap.add_argument("--json", action="store_true", help="Emit machine-readable JSON")
    args = ap.parse_args()
    rootp = git("rev-parse", "--show-toplevel", cwd=args.repo)
    if rootp.returncode:
        print(json.dumps({"status": "BLOCKED", "error": "Not a Git worktree"})); return 2
    root = Path(text(rootp))
    result = {"status": "READ_ONLY_AUDIT", "repository": str(root), "permanent_branches": list(PERMANENT),
              "mutations_performed": False, "local_branches": [], "remote_branches": [], "remotes": [], "worktrees": [],
              "cleanup_warnings": ["Open PRs and GitHub rulesets require separate live GitHub review.",
                                   "Ignored files are counted per worktree; inspect before removal.",
                                   "No branch/worktree/remote/tag is deleted by this script."]}
    rem = git("remote", cwd=root)
    result["remotes"] = text(rem).splitlines() if rem.returncode == 0 else []
    for kind, prefix in (("local", "refs/heads/"), ("remote", "refs/remotes/")):
        p = git("for-each-ref", "--format=%(refname:short)%09%(objectname)%09%(upstream:short)%09%(symref)", prefix, cwd=root)
        if p.returncode: continue
        for row in text(p).splitlines():
            cols = row.split("\t"); name, sha = cols[0], cols[1]
            if len(cols) > 3 and cols[3]:
                continue  # symbolic refs such as origin/HEAD are not branches
            remote_name = name.split("/", 1)[0] if kind == "remote" else None
            item = {"name": name, "sha": sha, "upstream": cols[2] if len(cols)>2 else None,
                    "permanent": name in PERMANENT or name in {"origin/main", "origin/team/development"},
                    "configured_remote": remote_name in result["remotes"] if remote_name else None,
                    "stale_tracking_namespace": remote_name not in result["remotes"] if remote_name else False}
            item["unique_vs_local_and_cached_origin_permanent_branches"] = unique(prefix + name.removeprefix("origin/"), root) if kind == "local" else unique("refs/remotes/" + name, root)
            result["local_branches" if kind == "local" else "remote_branches"].append(item)
    wt = git("worktree", "list", "--porcelain", cwd=root)
    current = None
    if wt.returncode == 0:
        for line in wt.stdout.decode("utf-8", errors="replace").splitlines()+[""]:
            if line.startswith("worktree "):
                if current: result["worktrees"].append(current)
                current = {"path": line[9:], "branch": None, "head": None, "detached": False}
            elif line.startswith("HEAD ") and current: current["head"] = line[5:]
            elif line.startswith("branch ") and current: current["branch"] = line[7:]
            elif line == "detached" and current: current["detached"] = True
            elif not line and current:
                c = status_counts(current["path"])
                current["working_tree"] = c
                current["exists"] = Path(current["path"]).exists()
                result["worktrees"].append(current); current = None
    result["permanent_branch_count_local"] = sum(x["name"] in PERMANENT for x in result["local_branches"])
    result["permanent_branch_count_origin"] = sum(x["name"] in {"origin/main", "origin/team/development"} for x in result["remote_branches"])
    result["extra_local_branches"] = [x["name"] for x in result["local_branches"] if x["name"] not in PERMANENT]
    result["extra_origin_branches"] = [x["name"] for x in result["remote_branches"] if x["name"].startswith("origin/") and x["name"] not in {"origin/main", "origin/team/development"}]
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
