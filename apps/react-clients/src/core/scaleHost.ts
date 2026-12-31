export function normalizeScaleHost(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const withoutProtocol = trimmed.replace(/^https?:\/\//i, '');
  const hostPart = withoutProtocol.split('/')[0] || '';
  return hostPart.replace(/:8765$/, '').trim();
}

export function buildScaleDeviceUrl(host: string, path: string): string {
  const clean = normalizeScaleHost(host);
  if (!clean) return '';
  const hasPort = /:\d+$/.test(clean);
  return `http://${clean}${hasPort ? '' : ':8765'}${path}`;
}
