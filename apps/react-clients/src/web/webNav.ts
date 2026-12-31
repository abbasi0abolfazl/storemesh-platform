export type WebScreen =
  | 'dashboard'
  | 'receiving'
  | 'containers'
  | 'inventory'
  | 'inventory-movement'
  | 'production'
  | 'fresh-export'
  | 'quality'
  | 'packaging'
  | 'consumables'
  | 'shipments'
  | 'trace'
  | 'tasks'
  | 'printing'
  | 'config'
  | 'master-data'
  | 'users'
  | 'overrides'
  | 'audit'
  | 'cloud'
  | 'system';

export interface SidebarSection {
  label: string;
  item: string;
  screens: WebScreen[];
}

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  { label: 'داشبورد', item: 'dashboard', screens: ['dashboard'] },
  { label: 'دریافت', item: 'receiving', screens: ['receiving'] },
  { label: 'موجودی', item: 'inventory', screens: ['inventory', 'inventory-movement'] },
  { label: 'تولید', item: 'production', screens: ['production'] },
  { label: 'کیفیت', item: 'quality', screens: ['quality'] },
  { label: 'بسته‌بندی', item: 'packaging', screens: ['packaging', 'fresh-export'] },
  { label: 'ارسال', item: 'shipments', screens: ['shipments'] },
  { label: 'رهگیری', item: 'trace', screens: ['trace', 'tasks'] },
  {
    label: 'تنظیمات',
    item: 'config',
    screens: [
      'config',
      'master-data',
      'containers',
      'consumables',
      'users',
      'printing',
      'overrides',
      'audit',
      'cloud',
      'system',
    ],
  },
];

export const WEB_SCREEN_LABELS: Record<WebScreen, string> = {
  dashboard: 'داشبورد',
  receiving: 'دریافت',
  containers: 'کانتینرها',
  inventory: 'موجودی',
  'inventory-movement': 'جابجایی استثنایی',
  production: 'تولید',
  'fresh-export': 'صادرات تازه',
  quality: 'کنترل کیفیت',
  packaging: 'بسته‌بندی',
  consumables: 'اقلام مصرفی',
  shipments: 'ارسال‌ها',
  trace: 'رهگیری',
  tasks: 'کارها',
  printing: 'چاپ و لیبل',
  config: 'تنظیمات',
  'master-data': 'داده‌های پایه',
  users: 'کاربران',
  overrides: 'لغو تصمیمات',
  audit: 'حسابرسی',
  cloud: 'ابری',
  system: 'سیستم',
};

export function getActiveSidebarSection(screen: WebScreen): SidebarSection | undefined {
  return SIDEBAR_SECTIONS.find((s) => s.screens.includes(screen));
}

// Test lock like the prototype: dashboard, receiving and settings are open.
// Set to null to open every section.
export const TEST_ONLY_SECTIONS: string[] | null = ['dashboard', 'receiving', 'config'];

export function isSectionAllowed(item: string): boolean {
  return TEST_ONLY_SECTIONS === null || TEST_ONLY_SECTIONS.includes(item);
}

// Inside settings only these screens are active; the rest are disabled.
export const SETTINGS_ALLOWED_SCREENS: WebScreen[] = ['master-data', 'containers', 'users', 'system'];

export function isScreenAllowed(screen: WebScreen): boolean {
  const section = getActiveSidebarSection(screen);
  if (section?.item === 'config') return SETTINGS_ALLOWED_SCREENS.includes(screen);
  if (TEST_ONLY_SECTIONS === null) return true;
  return Boolean(section && TEST_ONLY_SECTIONS.includes(section.item));
}
