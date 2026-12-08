export type TerminalStationId =
  | 'receiving'
  | 'sorting'
  | 'washing'
  | 'slicing'
  | 'freeze'
  | 'drying'
  | 'freeze-dry'
  | 'packaging'
  | 'fresh-export'
  | 'shipping'
  | 'quality'
  | 'transfer'
  | 'consumables';

export interface TerminalStationDef {
  id: TerminalStationId;
  group: 'دریافت' | 'تولید' | 'بسته‌بندی و ارسال' | 'کیفیت و انبار';
  label: string;
  description: string;
  scalePurpose: string;
}

export const TERMINAL_STATIONS: TerminalStationDef[] = [
  { id: 'receiving', group: 'دریافت', label: 'دریافت محموله', description: 'شروع تحویل، وزن و گرید مورد انتظار، اسکن و توزین سبدها', scalePurpose: 'RECEIVING' },
  { id: 'sorting', group: 'تولید', label: 'سورتینگ', description: 'تفکیک بچ‌های سردخانه، گریدبندی خروجی و تعیین مقصد', scalePurpose: 'SORTING' },
  { id: 'washing', group: 'تولید', label: 'شست‌وشو (WASH)', description: 'شست‌وشوی بچ و ثبت وزن رسمی خروجی', scalePurpose: 'WASHING' },
  { id: 'slicing', group: 'تولید', label: 'اسلایس و سینی', description: 'اسلایس محصول و تخصیص به سینی‌ها', scalePurpose: 'SLICING' },
  { id: 'freeze', group: 'تولید', label: 'چرخه فریز', description: 'شروع، توقف و پایان چرخه انجماد', scalePurpose: 'FREEZING' },
  { id: 'drying', group: 'تولید', label: 'چرخه خشک‌کن', description: 'مدیریت چرخه خشک‌کن و ثبت وزن تخلیه', scalePurpose: 'DRYING' },
  { id: 'freeze-dry', group: 'تولید', label: 'چرخه فریزدرای', description: 'مدیریت چرخه فریزدرای و ثبت وزن تخلیه', scalePurpose: 'FREEZE_DRYING' },
  { id: 'packaging', group: 'بسته‌بندی و ارسال', label: 'بسته‌بندی', description: 'نشست بسته‌بندی، ساخت UNIT، کارتن و چاپ مجدد', scalePurpose: 'PACKAGING' },
  { id: 'fresh-export', group: 'بسته‌بندی و ارسال', label: 'صادرات تازه', description: 'ایجاد Net Lot، پیش‌نویس و تأیید جعبه تازه', scalePurpose: 'FRESH_EXPORT' },
  { id: 'shipping', group: 'بسته‌بندی و ارسال', label: 'ارسال محموله', description: 'ساخت ارسال، اسکن کارتن و تحویل', scalePurpose: 'SHIPPING' },
  { id: 'quality', group: 'کیفیت و انبار', label: 'کنترل کیفیت (QC)', description: 'چک‌لیست بازرسی، تأیید/قرنطینه و آزادسازی', scalePurpose: 'QC' },
  { id: 'transfer', group: 'کیفیت و انبار', label: 'جابجایی و انتقال', description: 'انتقال ظرف بین زون‌ها و دریافت مانیفست داخلی', scalePurpose: 'STORAGE' },
  { id: 'consumables', group: 'کیفیت و انبار', label: 'اقلام مصرفی', description: 'ثبت ورود کارتن، پاکت و ژل پک', scalePurpose: 'RECEIVING' },
];

export function mapTaskToStation(task: any): TerminalStationId | null {
  const area = String(task?.productionArea || task?.station || task?.type || '').toUpperCase();
  if (area.includes('RECEIV')) return 'receiving';
  if (area.includes('SORT')) return 'sorting';
  if (area.includes('WASH')) return 'washing';
  if (area.includes('SLIC')) return 'slicing';
  if (area.includes('FREEZE_DRY')) return 'freeze-dry';
  if (area.includes('FREEZ')) return 'freeze';
  if (area.includes('DRY')) return 'drying';
  if (area.includes('FRESH')) return 'fresh-export';
  if (area.includes('PACK')) return 'packaging';
  if (area.includes('SHIP')) return 'shipping';
  if (area.includes('QC') || area.includes('QUALITY')) return 'quality';
  if (area.includes('TRANSFER') || area.includes('MOVE') || area.includes('STORAGE')) return 'transfer';
  if (area.includes('CONSUMABLE')) return 'consumables';
  return null;
}
