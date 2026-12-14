export function isLocalTestHost(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof location !== 'undefined') {
    const host = location.hostname;
    return host === 'localhost' || host === '::1' || host.startsWith('127.');
  }
  return false;
}
