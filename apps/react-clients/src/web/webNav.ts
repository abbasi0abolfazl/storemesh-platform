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

export type WebMode = 'management' | 'terminal';

export type WebTerminalStationId =
  | 'receiving'
  | 'sorting-entry'
  | 'sorting-exit'
  | 'wash-entry'
  | 'wash-exit'
  | 'slice'
  | 'freeze-output'
  | 'dryer-output'
  | 'freeze-dry-entry'
  | 'freeze-dry-output'
  | 'packaging'
  | 'fresh-export'
  | 'shipping';

export interface WebTerminalStationDef {
  id: WebTerminalStationId;
  group: 'دریافت' | 'تولید' | 'بسته‌بندی و ارسال';
  label: string;
  scalePurpose: string;
}

export const WEB_TERMINAL_STATIONS: WebTerminalStationDef[] = [
  { id: 'receiving', group: 'دریافت', label: 'دریافت', scalePurpose: 'RECEIVING' },
  { id: 'sorting-entry', group: 'تولید', label: 'ورود به سورتینگ', scalePurpose: 'SORTING' },
  { id: 'sorting-exit', group: 'تولید', label: 'خروج از سورتینگ', scalePurpose: 'SORTING' },
  { id: 'wash-entry', group: 'تولید', label: 'ورود به شست‌وشو', scalePurpose: 'WASHING' },
  { id: 'wash-exit', group: 'تولید', label: 'خروج از شست‌وشو', scalePurpose: 'WASHING' },
  { id: 'slice', group: 'تولید', label: 'ورود به اسلایس', scalePurpose: 'SLICING' },
  { id: 'freeze-output', group: 'تولید', label: 'خروج از فریز و بسته‌بندی', scalePurpose: 'FREEZING' },
  { id: 'dryer-output', group: 'تولید', label: 'خروج از خشک‌کن و بسته‌بندی', scalePurpose: 'DRYING' },
  { id: 'freeze-dry-entry', group: 'تولید', label: 'ورود به فریزدرای', scalePurpose: 'FREEZE_DRYING' },
  { id: 'freeze-dry-output', group: 'تولید', label: 'خروج از فریزدرای و بسته‌بندی', scalePurpose: 'FREEZE_DRYING' },
  { id: 'packaging', group: 'بسته‌بندی و ارسال', label: 'بسته‌بندی', scalePurpose: 'PACKAGING' },
  { id: 'fresh-export', group: 'بسته‌بندی و ارسال', label: 'صادرات تازه', scalePurpose: 'FRESH_EXPORT' },
  { id: 'shipping', group: 'بسته‌بندی و ارسال', label: 'ارسال', scalePurpose: 'SHIPPING' },
];

export const WEB_TERMINAL_ALLOWED_STATIONS: WebTerminalStationId[] = [
  'receiving',
  'sorting-entry',
  'sorting-exit',
];

export function isWebTerminalStationAllowed(station: WebTerminalStationId): boolean {
  return WEB_TERMINAL_ALLOWED_STATIONS.includes(station);
}

// Active scope synchronized with Terminal up to Sorting Exit.
// Set to null to open every section.
export const TEST_ONLY_SECTIONS: string[] | null = [
  'dashboard',
  'receiving',
  'inventory',
  'production',
  'trace',
  'config',
];

export function isSectionAllowed(item: string): boolean {
  return TEST_ONLY_SECTIONS === null || TEST_ONLY_SECTIONS.includes(item);
}

// Inside settings only these screens are active; the rest are disabled.
export const SETTINGS_ALLOWED_SCREENS: WebScreen[] = ['master-data', 'containers', 'users', 'system'];

// Screens outside the current Receiving-to-Sorting-Exit scope remain locked.
export const LOCKED_SUB_SCREENS: WebScreen[] = ['inventory-movement', 'tasks'];

export function isScreenAllowed(screen: WebScreen): boolean {
  const section = getActiveSidebarSection(screen);
  if (section?.item === 'config') return SETTINGS_ALLOWED_SCREENS.includes(screen);
  if (LOCKED_SUB_SCREENS.includes(screen)) return false;
  if (TEST_ONLY_SECTIONS === null) return true;
  return Boolean(section && TEST_ONLY_SECTIONS.includes(section.item));
}

export function resolveInitialWebMode(search = '', stored = ''): WebMode {
  try {
    const queryMode = new URLSearchParams(search).get('mode')?.trim().toLowerCase();
    if (queryMode === 'terminal' || queryMode === 'management') return queryMode;
  } catch {
    // ignore invalid query string
  }
  if (stored === 'terminal' || stored === 'management') return stored;
  return 'management';
}
