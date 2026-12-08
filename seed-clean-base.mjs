import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreMesh } from './apps/site-server/src/domain.js';
import { JsonRepository } from './apps/site-server/src/persistence.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'storemesh-iran.json');
const cloudDataFile = path.join(dataDir, 'storemesh-cloud-events.json');

console.log('--- Resetting StoreMesh to Clean Operational Baseline ---');

fs.mkdirSync(dataDir, { recursive: true });
fs.rmSync(dataFile, { force: true });
fs.writeFileSync(cloudDataFile, '[]\n', 'utf8');

const repo = new JsonRepository(dataFile);
const app = new StoreMesh({ site: 'IRAN', repository: repo, seedDemoReferences: true });

app.state.idempotency = new Map();
app.state.idempotencyMeta = new Map();

// 1. Master Data: Products
const products = [
  { code: 'APPLE_RED', name: 'سیب قرمز ممتاز صادراتی', status: 'ACTIVE' },
  { code: 'APPLE_GREEN', name: 'سیب سبز ترش گرنی‌اسمیت', status: 'ACTIVE' },
  { code: 'TOMATO_CHERRY', name: 'گوجه گیلاسی گلخانه‌ای', status: 'ACTIVE' },
  { code: 'STRAWBERRY', name: 'توت فرنگی هیدروپونیک گلخانه‌ای', status: 'ACTIVE' },
  { code: 'TRUFFLE_BLACK', name: 'قارچ ترافل سیاه کوهستانی', status: 'ACTIVE' },
];
for (const p of products) {
  if (!app.state.masterData.products.some((x) => x.code === p.code)) {
    app.createReference('products', p, `clean-prod-${p.code}`);
  }
}

// 2. Master Data: Suppliers
const suppliers = [
  { code: 'SUP_GOLKHANE_NEMOONE', name: 'گلخانه نمونه پارس (دشت جیرفت)', region: 'کرمان', contactName: 'مهندس رضایی', contactPhone: '09121112233', status: 'ACTIVE' },
  { code: 'SUP_ARAZ_ORCHARD', name: 'باغات ارس آذربایجان', region: 'آذربایجان غربی', contactName: 'حاج احمد مرادی', contactPhone: '09142223344', status: 'ACTIVE' },
  { code: 'SUP_ZAGROS', name: 'مزرعه کوهستانی زاگرس شیراز', region: 'فارس', contactName: 'دکتر بهرامی', contactPhone: '09173334455', status: 'ACTIVE' },
  { code: 'SUP_KHAZAR_FRESH', name: 'کشت‌وصنعت خزر مازندران', region: 'مازندران', contactName: 'مهندس یزدانی', contactPhone: '09114445566', status: 'ACTIVE' },
];
for (const s of suppliers) {
  if (!app.state.masterData.suppliers.some((x) => x.code === s.code)) {
    app.createReference('suppliers', s, `clean-sup-${s.code}`);
  }
}

// 3. Master Data: Grades
const grades = [
  { code: 'GRADE_A', name: 'درجه یک صادراتی (گرید A)', status: 'ACTIVE' },
  { code: 'GRADE_B', name: 'درجه دو کارخانه‌ای (گرید B)', status: 'ACTIVE' },
  { code: 'GRADE_PREMIUM', name: 'سوپر لوکس ممتاز (Super Premium)', status: 'ACTIVE' },
  { code: 'UNSORTED', name: 'درهم / دست‌چین‌نشده', status: 'ACTIVE' },
];
for (const g of grades) {
  if (!app.state.masterData.grades.some((x) => x.code === g.code)) {
    app.createReference('grades', g, `clean-grade-${g.code}`);
  }
}

// 4. Master Data: Sizes
const sizes = [
  { code: 'SIZE_LARGE', name: 'درشت (L - قطر +۷۵ میلیمتر)', status: 'ACTIVE' },
  { code: 'SIZE_MEDIUM', name: 'متوسط (M - قطر ۶۵ تا ۷۵)', status: 'ACTIVE' },
  { code: 'SIZE_SMALL', name: 'ریز (S - قطر زیر ۶۵)', status: 'ACTIVE' },
  { code: 'SIZE_MIXED', name: 'مخلوط / سایزبندی‌نشده', status: 'ACTIVE' },
];
for (const s of sizes) {
  if (!app.state.masterData.sizes.some((x) => x.code === s.code)) {
    app.createReference('sizes', s, `clean-size-${s.code}`);
  }
}

// 5. Master Data: PackageTypes
const packageTypes = [
  { code: 'CARTON_5KG', name: 'کارتن مقوایی ۵ کیلویی پنج‌لایه', status: 'ACTIVE' },
  { code: 'CARTON_10KG', name: 'کارتن صادراتی ۱۰ کیلویی لمینت', status: 'ACTIVE' },
  { code: 'POUCH_500G', name: 'پاکت زیپ‌کیپ کرافت متالایز ۵۰۰ گرم', status: 'ACTIVE' },
  { code: 'PLASTIC_PUNNET', name: 'ظرف شفاف پت ۷۵۰ گرمی', status: 'ACTIVE' },
  { code: 'PALLET_WOODEN', name: 'پالت چوبی استاندارد ۱۲۰۰x۸۰۰', status: 'ACTIVE' },
];
for (const pt of packageTypes) {
  if (!app.state.masterData.packageTypes.some((x) => x.code === pt.code)) {
    app.createReference('packageTypes', pt, `clean-pt-${pt.code}`);
  }
}

// 6. Active Harvest Period for current year
const currentYear = new Date().getFullYear();
app.state.harvestPeriods = [];
app.createHarvestPeriod(
  {
    code: `HARVEST-${currentYear}-MAIN`,
    label: `فصل برداشت سراسری سال ${currentYear}`,
    startDate: `${currentYear}-01-01`,
    endDate: `${currentYear}-12-31`,
  },
  'clean-harvest-main',
);

// 7. Hardware Devices (active, fresh lastSeenAt)
const hardwareDevices = [
  { code: 'TEST-TERMINAL-01', type: 'TERMINAL', assignedStation: null },
  { code: 'SCALE-RECV-01', type: 'SCALE', assignedStation: null },
  { code: 'SCALE-PKG-01', type: 'SCALE', assignedStation: null },
  { code: 'PRINTER-ZEBRA-01', type: 'PRINTER', assignedStation: null },
];
for (const hw of hardwareDevices) {
  const existing = app.state.devices.find((d) => d.code === hw.code);
  if (existing) {
    existing.status = 'ACTIVE';
    existing.assignedStation = hw.assignedStation;
    existing.lastSeenAt = new Date().toISOString();
  } else {
    const dev = app.registerDevice(hw, `clean-device-${hw.code}`);
    dev.lastSeenAt = new Date().toISOString();
  }
}

// 8. Clean Empty AVAILABLE Containers across zones (no active sessions, no batches)
app.state.containers = [];
const containerSpecs = [
  // 12 RECEIVING baskets
  ...Array.from({ length: 12 }, (_, i) => ({
    key: `rcv-${i + 1}`,
    type: 'BASKET',
    capacityKg: 25,
    tareWeightKg: 1.28,
    zone: 'RECEIVING',
    stage: 'PRE_SORT',
    designatedZones: ['RECEIVING', 'COLD_ROOM_DIRTY', 'SORTING'],
  })),
  // 4 SORTING baskets
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `sort-${i + 1}`,
    type: 'BASKET',
    capacityKg: 25,
    tareWeightKg: 1.28,
    zone: 'SORTING',
    stage: 'POST_SORT',
    designatedZones: ['SORTING', 'WASHING', 'COLD_ROOM_CLEAN'],
  })),
  // 4 WASHING crates
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `wash-${i + 1}`,
    type: 'CRATE',
    capacityKg: 30,
    tareWeightKg: 1.5,
    zone: 'WASHING',
    stage: 'POST_SORT',
    designatedZones: ['WASHING', 'SLICING'],
  })),
  // 4 SLICING trays
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `slice-${i + 1}`,
    type: 'TRAY',
    capacityKg: 15,
    tareWeightKg: 0.8,
    zone: 'SLICING',
    stage: 'POST_SORT',
    designatedZones: ['SLICING', 'FREEZING', 'DRYING', 'FREEZE_DRYING'],
  })),
];
for (const spec of containerSpecs) {
  app.createContainer(
    {
      type: spec.type,
      capacityKg: spec.capacityKg,
      tareWeightKg: spec.tareWeightKg,
      zone: spec.zone,
      stage: spec.stage,
      designatedZones: spec.designatedZones,
    },
    `clean-container-${spec.key}`,
  );
}

// 9. Consumables with initial stock
const consumablesData = [
  { code: 'BOX-5KG', name: 'کارتن مقوایی صادراتی ۵ کیلویی پنج‌لایه', unit: 'عدد', quantity: 2450, reorderThreshold: 500, source: 'شرکت کارتن‌سازی میهن' },
  { code: 'BOX-10KG', name: 'کارتن صادراتی ۱۰ کیلویی لمینت براق', unit: 'عدد', quantity: 1200, reorderThreshold: 300, source: 'صنایع بسته‌بندی سپیدار' },
  { code: 'POUCH-250G', name: 'پاکت زیپ‌کیپ کرافت ۲۵۰ گرم پنجره‌دار', unit: 'عدد', quantity: 5800, reorderThreshold: 1000, source: 'پلیمر گستر پارس' },
  { code: 'GEL-PACK-500G', name: 'آیس‌پک یخ ژله‌ای خشک ۵۰۰ گرمی حمل صادراتی', unit: 'عدد', quantity: 2100, reorderThreshold: 400, source: 'سرماسازان البرز' },
  { code: 'LABEL-ROLL-100X150', name: 'رول لیبل حرارتی زبرا ۱۰۰x۱۵۰ میلیمتر ضدآب', unit: 'رول', quantity: 180, reorderThreshold: 30, source: 'فناوری برچسب آوا' },
  { code: 'TAPE-CRYSTAL', name: 'چسب پهن شیشه‌ای ۵ سانتی ۹۰ یارد', unit: 'حلقه', quantity: 340, reorderThreshold: 50, source: 'چسب خاورمیانه' },
];
for (const item of consumablesData) {
  const c = app.createConsumable(
    {
      code: item.code,
      name: item.name,
      unit: item.unit,
      reorderThreshold: item.reorderThreshold,
    },
    `clean-consumable-${item.code}`,
  );
  app.receiveConsumable(
    c.id,
    {
      quantity: item.quantity,
      source: item.source,
      receivedAt: new Date().toISOString(),
    },
    `clean-c-rcv-${item.code}`,
  );
}

// 10. QC Checklist
app.createQcChecklist(
  {
    code: 'QC-CHK-TOMATO-IN',
    name: 'چک‌لیست کنترل کیفیت گوجه گیلاسی ورودی',
    product: 'TOMATO_CHERRY',
    stage: 'RECEIVING',
    items: [
      { code: 'COLOR_UNIFORMITY', prompt: 'یکنواختی رنگ قرمز و رسیدگی میوه (+۸۵٪)', required: true },
      { code: 'BRIX_SUGAR', prompt: 'درجه بریکس قند میوه (حداقل ۵.۵)', required: true },
      { code: 'FIRM_TEXTURE', prompt: 'سفتی بافت و عدم نرمی یا له‌شدگی', required: true },
      { code: 'PEST_FREE', prompt: 'عدم وجود آفت، لک یا کپک قارچی', required: true },
      { code: 'PUDICLE_INTACT', prompt: 'سالم بودن کاسبرگ سبز میوه', required: false },
    ],
  },
  'clean-qc-checklist-tomato',
);

// 11. Sample Customers
const customers = [
  { code: 'CUST_DUBAI_FRESH', name: 'Al Noor Fresh Produce LLC (دبی)', address: 'Al Aweer Fruit & Vegetable Market, Dubai', contact: '+971-4-3331122' },
  { code: 'CUST_TEHRAN_MARKET', name: 'هایپرمیوه زیتون تهران', address: 'تهران، میدان میوه و تره‌بار مرکزی', contact: '021-55001122' },
];
for (const cust of customers) {
  if (!app.state.customers.some((x) => x.code === cust.code)) {
    app.createCustomer(cust, `clean-cust-${cust.code}`);
  }
}

// Ensure zero deliveries, batches, sessions, exceptions
app.state.deliveries = [];
app.state.deliveryBaskets = [];
app.state.batches = [];
app.state.sessions = [];
app.state.exceptions = [];

app.persist();
await app.flush();

console.log(
  JSON.stringify(
    {
      ok: true,
      dataFile,
      products: app.state.masterData.products.length,
      suppliers: app.state.masterData.suppliers.length,
      grades: app.state.masterData.grades.length,
      sizes: app.state.masterData.sizes.length,
      devices: app.state.devices.length,
      containers: app.state.containers.length,
      consumables: app.state.consumables.length,
      customers: app.state.customers.length,
      deliveries: app.state.deliveries.length,
      batches: app.state.batches.length,
    },
    null,
    2,
  ),
);
