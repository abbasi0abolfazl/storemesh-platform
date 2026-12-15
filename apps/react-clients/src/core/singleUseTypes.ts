const KEY = 'tstock.single-use-types';
const DEFAULTS = ['سبد تامین کننده', 'کارتن تامین کننده'];

export function readSingleUseTypes(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return [...DEFAULTS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [...DEFAULTS];
  } catch {
    return [...DEFAULTS];
  }
}

export function writeSingleUseTypes(types: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(types));
  } catch {
    // storage unavailable
  }
}
