#!/usr/bin/env python3
"""Verify freshness/completeness of the reviewed UI parity record, not visual correctness."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
RECORD = ROOT / "docs/ui-backend-change-control.md"
SCOPES = {
    "figma_sha256": ["apps/figma-make-ui"],
    "operational_sha256": ["apps/react-clients", "launcher.mjs"],
}
SURFACES = ("web", "terminal", "pda")


def fingerprint(paths):
    listed = subprocess.check_output(
        ["git", "ls-files", "--cached", "--others", "--exclude-standard",
         "-z", "--", *paths], cwd=ROOT,
    )
    files = sorted(set(listed.split(b"\0")) - {b""})
    if not files:
        raise ValueError(f"No source files found for {paths}")
    digest = hashlib.sha256()
    for name in files:
        file = ROOT / name.decode("utf-8")
        if file.is_symlink() or not file.is_file():
            raise ValueError(f"Missing/nonregular source file: {file.relative_to(ROOT)}")
        digest.update(name + b"\0" + hashlib.sha256(file.read_bytes()).digest())
    return digest.hexdigest()


def read_record():
    text = RECORD.read_text(encoding="utf-8")
    match = re.findall(
        r"<!-- UI-PARITY-RECORD-BEGIN -->\s*```json\s*(.*?)\s*```\s*<!-- UI-PARITY-RECORD-END -->",
        text, re.S,
    )
    if len(match) != 1:
        raise ValueError("Expected exactly one current UI parity record")
    record = json.loads(match[0])
    if not isinstance(record, dict):
        raise ValueError("Invalid parity record")
    return record


def nonempty(value):
    return isinstance(value, str) and bool(value.strip()) and value.strip().upper() not in {
        "PENDING", "NOT RUN", "TBD", "NONE", "BLOCKED",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fingerprints", action="store_true", help="Identify source trees without approving them")
    args = parser.parse_args()
    try:
        actual = {name: fingerprint(paths) for name, paths in SCOPES.items()}
        if args.fingerprints:
            print(json.dumps(actual, indent=2))
            return 0
        record = read_record()
        errors = []
        if (ROOT / "apps/react-clients/hub.html").exists() or (ROOT / "apps/react-clients/src/hub").exists():
            errors.append("Hub source/entry must not exist in the maintained Frontend")
        if record.get("status") != "PASS":
            errors.append("UI parity review is not PASS")
        if not re.fullmatch(r"[0-9a-f]{40,64}", str(record.get("reference_commit", ""))):
            errors.append("Missing exact approved Figma reference commit")
        for key, value in actual.items():
            if record.get(key) != value:
                errors.append(f"{key} changed; review the new tree before updating its attestation")
        for key in ("reviewed_by", "scope", "approval_evidence"):
            if not nonempty(record.get(key)):
                errors.append(f"Missing reviewed {key}")
        product = record.get("single_product")
        if (
            not isinstance(product, dict)
            or product.get("status") != "PASS"
            or product.get("frontend") != "apps/react-clients"
            or product.get("backend") != "apps/site-server"
            or product.get("separate_preview_runtime_absent") is not True
            or product.get("hub_runtime_absent") is not True
            or product.get("direct_services") != ["web", "terminal", "pda"]
            or not nonempty(product.get("evidence"))
        ):
            errors.append("Single product: reviewed direct Web/Terminal/PDA services, shared Backend, and no Hub/preview runtime evidence required")
        surfaces = record.get("surfaces")
        if not isinstance(surfaces, dict) or set(surfaces) != set(SURFACES):
            errors.append("Record must cover exactly Web, Terminal and PDA")
        else:
            for name in SURFACES:
                result = surfaces[name]
                if not isinstance(result, dict) or result.get("status") != "PASS" or not nonempty(result.get("evidence")):
                    errors.append(f"{name}: approved-scope comparison and actual evidence required")
        if errors:
            print("UI PARITY GATE: BLOCKED", file=sys.stderr)
            for error in errors:
                print("- " + error, file=sys.stderr)
            return 1
        print("UI PARITY GATE: PASS (review record matches current source fingerprints; not a visual test)")
        return 0
    except (OSError, ValueError, UnicodeError, subprocess.CalledProcessError) as error:
        print("UI PARITY GATE: BLOCKED - " + str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
