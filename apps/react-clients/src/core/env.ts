export function isLocalTestHost(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof location !== 'undefined') {
    const host = location.hostname;
    return host === 'localhost' || host === '::1';
  }
  return false;
}
