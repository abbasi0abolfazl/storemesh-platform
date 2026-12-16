import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Reads the HX711 load-cell amplifier directly on the Raspberry Pi that runs
// this server, so the site gets the live weight without a separate
// scale_server.py process. The reader is an embedded lgpio helper started
// lazily on the first weight request; on machines without GPIO it simply
// reports unavailable and the clients keep manual entry.
const READER = `
import json, os, sys, time
DT = int(os.environ.get("SCALE_DT_GPIO", "17"))
SCK = int(os.environ.get("SCALE_SCK_GPIO", "27"))
CHIPS = [int(c) for c in os.environ.get("SCALE_GPIOCHIPS", "15,0,4").split(",") if c.strip()]
CAL = os.environ.get("SCALE_CALIBRATION_FILE") or os.path.join(os.getcwd(), "scale_calibration.json")
zero, cpk = None, None
try:
    d = json.load(open(CAL)); zero, cpk = d.get("zero_raw"), d.get("counts_per_kg")
except Exception:
    pass
def emit(obj):
    print(json.dumps(obj), flush=True)
try:
    import lgpio
except Exception as exc:
    emit({"ok": False, "error": "lgpio missing: " + str(exc)}); sys.exit(0)
handle, chip = None, None
for c in CHIPS:
    try:
        handle = lgpio.gpiochip_open(c); chip = c; break
    except Exception:
        pass
if handle is None:
    emit({"ok": False, "error": "gpiochip open failed"}); sys.exit(0)
try:
    lgpio.gpio_claim_input(handle, DT)
    lgpio.gpio_claim_output(handle, SCK, 0)
except Exception as exc:
    emit({"ok": False, "error": str(exc)}); sys.exit(0)
while True:
    try:
        start = time.time()
        while lgpio.gpio_read(handle, DT):
            if time.time() - start > 1.0:
                raise TimeoutError("HX711 not responding")
            time.sleep(0.001)
        value = 0
        for _ in range(24):
            lgpio.gpio_write(handle, SCK, 1)
            value = (value << 1) | lgpio.gpio_read(handle, DT)
            lgpio.gpio_write(handle, SCK, 0)
        lgpio.gpio_write(handle, SCK, 1); lgpio.gpio_write(handle, SCK, 0)
        if value & 0x800000:
            value -= 1 << 24
        weight = (value - zero) / cpk if (zero is not None and cpk) else None
        emit({"ok": True, "chip": chip, "raw": value, "weight_kg": weight, "calibrated": bool(zero is not None and cpk)})
    except Exception as exc:
        emit({"ok": False, "error": str(exc)})
        time.sleep(1)
    time.sleep(0.2)
`;

let child = null;
let latest = { ok: false, error: 'scale reader not started' };

export function scaleStatus() {
  if (!child) {
    try {
      const calibrationFile = process.env.SCALE_CALIBRATION_FILE || join(dirname(fileURLToPath(import.meta.url)), 'scale_calibration.json');
      child = spawn('python3', ['-c', READER], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, SCALE_CALIBRATION_FILE: calibrationFile } });
      child.stderr.on('data', (chunk) => { latest = { ok: false, error: String(chunk).trim().split('\n').pop(), updated_at: Date.now() }; });
      let buffer = '';
      child.stdout.on('data', (chunk) => {
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          try { latest = { ...JSON.parse(line), updated_at: Date.now() }; } catch { /* partial line */ }
        }
      });
      child.on('exit', () => { child = null; });
      child.on('error', () => { child = null; latest = { ok: false, error: 'python3 not available' }; });
    } catch {
      latest = { ok: false, error: 'scale reader failed to start' };
    }
  }
  return latest;
}
