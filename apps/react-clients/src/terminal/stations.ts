export type TerminalStationId =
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

export interface TerminalStationDef {
  id: TerminalStationId;
  group: 'دریافت' | 'تولید' | 'بسته‌بندی و ارسال';
  label: string;
  scalePurpose: string;
}

export const TERMINAL_STATIONS: TerminalStationDef[] = [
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

// Test lock (user instruction): only these stations are open for testing.
// Set to null to open every station again. Recent deliveries is a separate
// selector section and always stays open.
export const TEST_ONLY_STATIONS: TerminalStationId[] | null = ['receiving', 'sorting-entry', 'sorting-exit'];

export function isStationAllowedInTestMode(id: TerminalStationId): boolean {
  return TEST_ONLY_STATIONS === null || TEST_ONLY_STATIONS.includes(id);
}

export function mapTaskToStation(task: any): TerminalStationId | null {
  const area = String(task?.productionArea || task?.station || task?.type || '').toUpperCase();
  if (area.includes('RECEIV')) return 'receiving';
  if (area.includes('SORT_EXIT') || area.includes('SORTING_EXIT')) return 'sorting-exit';
  if (area.includes('SORT')) return 'sorting-entry';
  if (area.includes('WASH_EXIT') || area.includes('WASHING_EXIT')) return 'wash-exit';
  if (area.includes('WASH')) return 'wash-entry';
  if (area.includes('SLIC')) return 'slice';
  if (area.includes('FREEZE_DRY_EXIT') || area.includes('FREEZE_DRY_OUT')) return 'freeze-dry-output';
  if (area.includes('FREEZE_DRY')) return 'freeze-dry-entry';
  if (area.includes('FREEZ')) return 'freeze-output';
  if (area.includes('DRY')) return 'dryer-output';
  if (area.includes('FRESH')) return 'fresh-export';
  if (area.includes('PACK')) return 'packaging';
  if (area.includes('SHIP')) return 'shipping';
  return 'receiving';
}
