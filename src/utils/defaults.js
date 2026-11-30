export const STORAGE_KEYS = {
  RATES: 'cadance_a1_rates_v4',
  PROJECT: 'cadance_a1_draft_v4',
  HISTORY: 'cadance_a1_history_v2',
};

export const ELECTRICITY_PRESETS = [
  { id: 'tier1', label: 'EPDK Tier 1', value: 3.24, hint: '≤ 240 kWh/mo' },
  { id: 'mid', label: 'İzmir Avg', value: 4.05, hint: 'Blended rate' },
  { id: 'tier2', label: 'EPDK Tier 2', value: 4.86, hint: '> 240 kWh/mo' },
];

export const PRICING_TIERS = [
  { id: 'student', label: 'Student', markup: 100, multiplier: '2.0×', hint: 'Friendly rate' },
  { id: 'standard', label: 'Standard', markup: 175, multiplier: '2.75×', hint: 'On-demand rate' },
  { id: 'rush', label: 'Rush / Pro', markup: 250, multiplier: '3.5×', hint: 'Urgent / complex' },
];

export const ROUNDING_OPTIONS = [
  { value: 0, label: 'Exact' },
  { value: 5, label: '5 ₺' },
  { value: 10, label: '10 ₺' },
  { value: 25, label: '25 ₺' },
];

export const DEFAULT_SHOP_RATES = {
  printerName: 'Bambu Lab A1 Combo',
  locationLabel: 'İzmir, TR',
  printerCost: 27000,
  printerLifespanHours: 2500,
  maintenancePerHour: 2.2,
  electricityRate: 4.05,
  materials: {
    pla: {
      id: 'pla',
      name: 'PLA',
      pricePerKg: 850,
      avgWatts: 110,
      wastePercent: 10,
    },
    petg: {
      id: 'petg',
      name: 'PETG',
      pricePerKg: 950,
      avgWatts: 140,
      wastePercent: 15,
    },
  },
  services: {
    modelEditingQuick: 150,
    modelEditingStandard: 400,
    modelEditingHeavy: 850,
    stlConversion: 50,
    modelCut: 100,
    connectionProfileDesign: 500,
    gluing: 150,
    extraPlate: 50,
    amsHandling: 50,
    customSpoolSharedFee: 250,
  },
  jobSetupFee: 75,
  minimumJobPrice: 150,
  roundingStep: 10,
};

export const MODEL_EDITING_TIERS = [
  {
    id: 'none',
    label: 'None',
    trLabel: '',
    hint: 'Ready file',
    rateKey: null,
  },
  {
    id: 'quick',
    label: 'Quick Fix',
    trLabel: 'Model Düzenleme (Hızlı)',
    hint: 'Few clicks',
    rateKey: 'modelEditingQuick',
  },
  {
    id: 'standard',
    label: 'Standard',
    trLabel: 'Model Düzenleme (Orta)',
    hint: '30–60m CAD',
    rateKey: 'modelEditingStandard',
  },
  {
    id: 'heavy',
    label: 'Heavy CAD',
    trLabel: 'Model Düzenleme (Detaylı)',
    hint: 'Multi-hour',
    rateKey: 'modelEditingHeavy',
  },
];

export const DESIGN_SERVICE_ITEMS = [
  {
    key: 'stlConversion',
    label: '.stl Conversion',
    trLabel: 'STL Dönüştürme',
    description: 'Format conversion & repair',
  },
  {
    key: 'modelCut',
    label: 'Model Cut / Split',
    trLabel: 'Model Kesme / Bölme',
    description: 'Split large parts to fit bed',
  },
  {
    key: 'connectionProfileDesign',
    label: 'Connection Profile',
    trLabel: 'Birleşim Profili Tasarımı',
    description: 'Pins, dovetails, snap-fits',
  },
];

export const DEFAULT_PROJECT = {
  projectName: '',
  material: 'pla',
  filamentGrams: '',
  flushGrams: '',
  printHours: '',
  printMinutes: '',
  plateCount: 1,
  quantity: 1,
  markupPercent: 175,
  modelEditingTier: 'none', // 'none' | 'quick' | 'standard' | 'heavy'
  services: {
    stlConversion: false,
    modelCut: false,
    connectionProfileDesign: false,
    gluing: false,
  },
  multiColor: false,
  customSpoolMode: 'none', // 'none' | 'shared' | 'full'
  customSpoolPrice: '',
};
