export type WeeeSawicCode =
  | 'GW1801 — Large Appliances (De-Polluted > 100 cm)'
  | 'GW1802 — IT & Telecoms Equipment (De-Polluted)'
  | 'GW1803 — Consumer Electronics & Screens (De-Polluted)'
  | 'GW1804 — Small Household & Commercial EEE (De-Polluted)'
  | 'GW18 — General De-Polluted WEEE'
  | 'HW19 — Hazardous / Unstripped Whole WEEE (0% Credit Gate)';

export type WeeeSizeCategory =
  | 'Small Equipment (< 50 cm)'
  | 'Medium Equipment (50–100 cm)'
  | 'Large Equipment (> 100 cm)';

export interface WeeeSizeCategoryMeta {
  label: WeeeSizeCategory;
  shortLabel: string;
  measurementRule: string;
  bulkDensityTonPerM3: number; // WEEE equipment-class bulk density (0.15–0.35 t/m³)
  defaultTargetPercent: number; // Editable Section 18 GN R.1185 reference target
}

export const WEEE_SIZE_CATEGORY_META: Record<
  WeeeSizeCategory,
  WeeeSizeCategoryMeta
> = {
  'Small Equipment (< 50 cm)': {
    label: 'Small Equipment (< 50 cm)',
    shortLabel: 'Small (< 50 cm)',
    measurementRule:
      'Longest external edge under 50 cm (e.g., laptops, phones, routers, small appliances).',
    bulkDensityTonPerM3: 0.35,
    defaultTargetPercent: 35,
  },
  'Medium Equipment (50–100 cm)': {
    label: 'Medium Equipment (50–100 cm)',
    shortLabel: 'Medium (50–100 cm)',
    measurementRule:
      'Longest external edge between 50 cm and 100 cm (e.g., desktop towers, printers, monitors, microwaves).',
    bulkDensityTonPerM3: 0.25,
    defaultTargetPercent: 35,
  },
  'Large Equipment (> 100 cm)': {
    label: 'Large Equipment (> 100 cm)',
    shortLabel: 'Large (> 100 cm)',
    measurementRule:
      'Longest external edge over 100 cm (e.g., server racks, refrigerators, washing machines, photocopiers).',
    bulkDensityTonPerM3: 0.15,
    defaultTargetPercent: 40,
  },
};

export interface WeeeComponentFactorMeta {
  key:
    | 'ferrousKg'
    | 'copperKg'
    | 'aluminiumKg'
    | 'pcbKg'
    | 'absKg'
    | 'hipsKg'
    | 'pcGlassKg';
  label: string;
  group: 'Metal' | 'Polymer / Glass';
  co2ePerTonne: number; // Metric tonne (1,000 kg) DFFE / IPCC / UNEP embodied-carbon avoidance
  typicalYieldRange: string;
  basisNote: string;
}

export const WEEE_COMPONENT_FACTORS: WeeeComponentFactorMeta[] = [
  {
    key: 'ferrousKg',
    label: 'Ferrous Steel / Iron',
    group: 'Metal',
    co2ePerTonne: 1.8,
    typicalYieldRange: '35%–55%',
    basisNote: 'Avoided primary steel smelting (IPCC / WARM v16 metric-adjusted).',
  },
  {
    key: 'copperKg',
    label: 'Copper (Windings / Harness)',
    group: 'Metal',
    co2ePerTonne: 4.2,
    typicalYieldRange: '3%–8%',
    basisNote:
      'Avoided primary copper ore extraction & electro-refining (UNEP / IPCC).',
  },
  {
    key: 'aluminiumKg',
    label: 'Aluminium (Chassis / Heat Sinks)',
    group: 'Metal',
    co2ePerTonne: 9.2,
    typicalYieldRange: '5%–14%',
    basisNote:
      'Avoided energy-intensive primary bauxite/smelting (DFFE SA grid 0.960 tCO2e/MWh).',
  },
  {
    key: 'pcbKg',
    label: 'Printed Circuit Boards (PCBs · Au/Pd/Cu)',
    group: 'Metal',
    co2ePerTonne: 16.5,
    typicalYieldRange: '2%–9%',
    basisNote:
      'Avoided primary gold, palladium & copper extraction from complex electronics (UNEP / eWASA).',
  },
  {
    key: 'absKg',
    label: 'ABS Polymer (Casings)',
    group: 'Polymer / Glass',
    co2ePerTonne: 2.35,
    typicalYieldRange: '8%–16%',
    basisNote: 'Avoided virgin acrylonitrile-butadiene-styrene resin synthesis.',
  },
  {
    key: 'hipsKg',
    label: 'HIPS Polymer (Housings)',
    group: 'Polymer / Glass',
    co2ePerTonne: 2.1,
    typicalYieldRange: '4%–10%',
    basisNote: 'Avoided virgin high-impact polystyrene resin manufacturing.',
  },
  {
    key: 'pcGlassKg',
    label: 'PC Polymer & Clean Non-CRT Glass',
    group: 'Polymer / Glass',
    co2ePerTonne: 1.45,
    typicalYieldRange: '3%–12%',
    basisNote: 'Avoided polycarbonate & clean non-leaded glass cullet.',
  },
];

export interface WeeeBatchEntry {
  id: string;
  batchRef: string;
  intakeDate: string;
  generatorSite: string;
  sawicCode: WeeeSawicCode;
  sizeCategory: WeeeSizeCategory;
  isDepolluted: boolean;
  grossIntakeKg: number;
  // Adjacent Section 18 EPR sub-stream decoupling (automatically deducted from parent WEEE mass)
  portableBatteriesKg: number;
  lightingKg: number;
  // Component-level closed-loop mass balance (kg)
  ferrousKg: number;
  copperKg: number;
  aluminiumKg: number;
  pcbKg: number;
  absKg: number;
  hipsKg: number;
  pcGlassKg: number;
  hazardousFractionKg: number; // Auto-routed to Class A Hazardous Disposal (0% diversion credit)
  hazardousFractionNotes: string;
  processingResidueKg: number; // Non-recovered fluff / residue (0% diversion credit)
  // Chain-of-custody & certificate anchoring
  weighbridgeTicketNo: string;
  receivingFacility: string;
  beneficiationCertNo: string;
  hazardousManifestRef: string;
  hazardousFacility: string;
  attachedDocName?: string;
}

export interface WeeeSizePomRow {
  sizeCategory: WeeeSizeCategory;
  placedOnMarketTons: number;
  targetPercent: number;
}
