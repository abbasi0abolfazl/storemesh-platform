import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1]
AUDIT = SKILL / "scripts" / "branch-audit.py"
PREFLIGHT = SKILL / "scripts" / "preflight.py"


def run(*args, cwd=None):
    return subprocess.run(args, cwd=cwd, text=True, capture_output=True, check=False,
                          env={**os.environ, "GIT_AUTHOR_NAME": "Skill Test", "GIT_AUTHOR_EMAIL": "skill@example.invalid",
                               "GIT_COMMITTER_NAME": "Skill Test", "GIT_COMMITTER_EMAIL": "skill@example.invalid"})


class RepositoryPolicyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="storemesh-skill-policy-")
        self.repo = Path(self.temp.name) / "repo"
        self.repo.mkdir()
        self.assertEqual(run("git", "init", "--initial-branch=main", str(self.repo)).returncode, 0)
        run("git", "config", "user.name", "Skill Test", cwd=self.repo)
        run("git", "config", "user.email", "skill@example.invalid", cwd=self.repo)
        (self.repo / "baseline.txt").write_text("baseline\n")
        self.commit("baseline")
        run("git", "switch", "-c", "team/development", cwd=self.repo)
        (self.repo / "team.txt").write_text("team\n")
        self.commit("team change")
        run("git", "switch", "main", cwd=self.repo)
        run("git", "switch", "-c", "legacy/integration", cwd=self.repo)
        (self.repo / "legacy.txt").write_text("legacy\n")
        self.commit("legacy unique change")

    def tearDown(self):
        self.temp.cleanup()

    def commit(self, message):
        self.assertEqual(run("git", "add", "-A", cwd=self.repo).returncode, 0)
        self.assertEqual(run("git", "commit", "-m", message, cwd=self.repo).returncode, 0)

    def test_branch_audit_is_read_only_and_finds_unique_legacy_commit(self):
        before = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        result = run("python3", str(AUDIT), "--repo", str(self.repo))
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        legacy = next(x for x in report["local_branches"] if x["name"] == "legacy/integration")
        self.assertEqual(legacy["unique_vs_local_and_cached_origin_permanent_branches"]["count"], 1)
        self.assertFalse(report["mutations_performed"])
        after = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        self.assertEqual(before, after)

    def test_preflight_cleanup_requires_explicit_owner_authorization(self):
        result = run("python3", str(PREFLIGHT), "--repo", str(self.repo), "--mode", "cleanup")
        self.assertEqual(result.returncode, 2)
        report = json.loads(result.stdout)
        self.assertEqual(report["status"], "BLOCKED")
        self.assertTrue(any("owner authorization" in x for x in report["blockers"]))

    def test_preflight_does_not_mutate_git(self):
        before = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        result = run("python3", str(PREFLIGHT), "--repo", str(self.repo), "--mode", "contributor")
        self.assertEqual(result.returncode, 2)
        report = json.loads(result.stdout)
        self.assertFalse(report["mutations_performed"])
        after = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        self.assertEqual(before, after)

    def test_preflight_single_branch_contributor_without_local_main_and_unverified_remote(self):
        run("git", "switch", "team/development", cwd=self.repo)
        for doc in ("AGENTS.md", "README.md", "CONTRIBUTING.md", "docs/README.md",
                    "docs/project-baseline.md", "docs/anbarsys-spec.md",
                    "docs/ui-backend-change-control.md", "docs/domain-rules.md",
                    "docs/architecture.md", "docs/agent.md", "docs/instructure.md",
                    "docs/status.md", "docs/journal.md", "docs/desicion.md"):
            p = self.repo / doc
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("doc\n")
        self.commit("add docs")
        head_sha = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        main_sha = run("git", "rev-parse", "main", cwd=self.repo).stdout.strip()
        run("git", "remote", "add", "origin", "https://github.com/abbasi0abolfazl/storemesh-platform.git", cwd=self.repo)
        run("git", "update-ref", "refs/remotes/origin/team/development", head_sha, cwd=self.repo)
        run("git", "update-ref", "refs/remotes/origin/main", main_sha, cwd=self.repo)
        run("git", "branch", "-D", "main", cwd=self.repo)
        result = run("python3", str(PREFLIGHT), "--repo", str(self.repo), "--mode", "contributor")
        self.assertEqual(result.returncode, 2)
        report = json.loads(result.stdout)
        self.assertEqual(report["status"], "UNVERIFIED_REMOTE")
        self.assertFalse(any("Required local branch main is missing" in b for b in report["blockers"]))

    def test_preflight_blocks_behind_team_development(self):
        run("git", "switch", "team/development", cwd=self.repo)
        base_sha = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        (self.repo / "ahead.txt").write_text("ahead\n")
        self.commit("remote ahead")
        remote_sha = run("git", "rev-parse", "HEAD", cwd=self.repo).stdout.strip()
        run("git", "reset", "--hard", base_sha, cwd=self.repo)
        run("git", "remote", "add", "origin", "https://github.com/abbasi0abolfazl/storemesh-platform.git", cwd=self.repo)
        run("git", "update-ref", "refs/remotes/origin/team/development", remote_sha, cwd=self.repo)
        run("git", "update-ref", "refs/remotes/origin/main", base_sha, cwd=self.repo)
        result = run("python3", str(PREFLIGHT), "--repo", str(self.repo), "--mode", "contributor")
        self.assertEqual(result.returncode, 2)
        report = json.loads(result.stdout)
        self.assertEqual(report["status"], "BLOCKED")
        self.assertTrue(any("behind origin/team/development" in b for b in report["blockers"]))


if __name__ == "__main__":
    unittest.main()
