#!/usr/bin/env python3
"""Lightweight local Zebra USB label print server for Raspberry Pi (port 8765).

Listens on 127.0.0.1:8765 and accepts POST /print from the browser (including
HTTPS origins such as https://storemesh.ultruffle.com via CORS + Private Network
Access headers). Writes ZPL directly to the Zebra USB device (/dev/usb/lp0)
or falls back to CUPS `lp`.
"""
import glob
import json
import os
import shutil
import subprocess
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = os.environ.get("PRINT_SERVER_HOST", "127.0.0.1")
PORT = int(os.environ.get("PRINT_SERVER_PORT", "8765"))
PRINTER_DEVICE = os.environ.get("ZEBRA_DEVICE", "")
CUPS_PRINTER = os.environ.get("ZEBRA_CUPS_PRINTER", "")


def build_zpl(code: str, label: str = "") -> bytes:
    safe_code = str(code).replace("^", "").replace("~", "")
    safe_label = str(label or "").replace("^", "").replace("~", "")[:32]
    lines = [
        "^XA",
        "^PW400",
        "^LL240",
        f"^FO30,20^BQN,2,5^FDLA,{safe_code}^FS",
        f"^FO195,45^A0N,26,26^FD{safe_code}^FS",
    ]
    if safe_label:
        lines.append(f"^FO195,85^A0N,22,22^FD{safe_label}^FS")
    lines.append("^XZ")
    return ("\n".join(lines) + "\n").encode("utf-8")


def find_usb_printer() -> str | None:
    if PRINTER_DEVICE and os.path.exists(PRINTER_DEVICE):
        return PRINTER_DEVICE
    for path in sorted(glob.glob("/dev/usb/lp*")):
        if os.path.exists(path):
            return path
    return None


def send_to_printer(zpl: bytes) -> tuple[bool, str]:
    dev = find_usb_printer()
    if dev:
        try:
            with open(dev, "wb") as f:
                f.write(zpl)
            return True, f"usb:{dev}"
        except OSError as exc:
            return False, f"USB printer write failed ({dev}): {exc}"

    lp_bin = shutil.which("lp")
    if lp_bin:
        cmd = [lp_bin, "-o", "raw"]
        if CUPS_PRINTER:
            cmd.extend(["-d", CUPS_PRINTER])
        proc = subprocess.run(cmd, input=zpl, capture_output=True, timeout=5)
        if proc.returncode == 0:
            return True, "cups:lp"
        return False, proc.stderr.decode("utf-8", errors="replace").strip() or "lp failed"

    return False, "No USB printer (/dev/usb/lp*) or CUPS lp found"


class PrintHandler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path.rstrip("/") == "/health":
            dev = find_usb_printer()
            self._json(200, {
                "ok": True,
                "printer_connected": bool(dev or shutil.which("lp")),
                "printer_device": dev,
                "qr_matrix_print": True,
            })
            return
        self._json(404, {"ok": False, "error": "Not found"})

    def do_POST(self):
        if self.path.rstrip("/") != "/print":
            self._json(404, {"ok": False, "error": "Not found"})
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception:
            self._json(400, {"ok": False, "error": "Invalid JSON"})
            return
        code = str(data.get("code") or "").strip()
        if not code:
            self._json(400, {"ok": False, "error": "code is required"})
            return
        label = str(data.get("label") or "").strip()
        ok, detail = send_to_printer(build_zpl(code, label))
        if ok:
            self._json(200, {"ok": True, "qr_source": "client-matrix", "target": detail})
        else:
            self._json(503, {"ok": False, "error": detail})

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), PrintHandler)
    print(f"StoreMesh Pi print server listening on http://{HOST}:{PORT}", flush=True)
    server.serve_forever()
