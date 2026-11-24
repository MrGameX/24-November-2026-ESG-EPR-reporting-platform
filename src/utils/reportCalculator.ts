import {
  MaterialEntry,
  ReportParties,
  SA_CONVERSION_FACTORS,
  CalculatedReportSummary,
} from '../types/report';

export const SAMPLE_PARTIES: ReportParties = {
  recyclerName: 'Vuka Circular Recovery (Pty) Ltd',
  corporateClient: 'Highveld Beverage & Packaging Depot',
  siteProvince: 'Rosslyn Industrial Park, Pretoria, Gauteng',
  reportingPeriod: 'Q3 2026 (Jul–Sep 2026)',
  opsManager: 'Thabo Mokoena',
  reportDate: '2026-10-08',
  reportReference: 'B2B-RPT-2026-Q3',
};

export const SAMPLE_ENTRIES: MaterialEntry[] = [
  {
    id: 'entry-1',
    materialStream: 'Paper & Cardboard',
    grossKg: 42000,
    contaminationPercent: 5.0,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'Weighbridge Ticket',
    documentRef: 'WB-2026-4410',
    fileName: 'WB-2026-4410_scale_slip.pdf',
    fileSize: '342 KB',
    uploadTimestamp: '2026-09-28 14:22',
  },
  {
    id: 'entry-2',
    materialStream: 'PET Plastic',
    grossKg: 16500,
    contaminationPercent: 7.0,
    sourcingChannel: 'Informal Waste Reclaimers',
    buyBackValueZar: 46200,
    documentProofType: 'Safe Disposal Certificate [SDC]',
    documentRef: 'SDC-WC-2026-0819',
    fileName: 'SDC_WC_2026_0819_signed.pdf',
    fileSize: '512 KB',
    uploadTimestamp: '2026-09-29 11:05',
  },
  {
    id: 'entry-3',
    materialStream: 'HDPE / LDPE / PP Plastics',
    grossKg: 11200,
    contaminationPercent: 6.0,
    sourcingChannel: 'SMME Buy-Back Centre',
    buyBackValueZar: 26880,
    documentProofType: 'Weighbridge Ticket',
    documentRef: 'WB-2026-4428',
    fileName: 'WB-2026-4428_net_scale_ticket.pdf',
    fileSize: '298 KB',
    uploadTimestamp: '2026-09-30 09:40',
  },
  {
    id: 'entry-4',
    materialStream: 'Aluminium & Non-Ferrous Metals',
    grossKg: 3800,
    contaminationPercent: 2.5,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'Recycler Manifest',
    documentRef: 'MNF-2026-0922',
    fileName: 'MNF-2026-0922_collection_manifest.pdf',
    fileSize: '184 KB',
    uploadTimestamp: '2026-10-01 16:15',
  },
  {
    id: 'entry-5',
    materialStream: 'Glass',
    grossKg: 18400,
    contaminationPercent: 4.0,
    sourcingChannel: 'SMME Buy-Back Centre',
    buyBackValueZar: 9200,
    documentProofType: 'Weighbridge Ticket',
    documentRef: 'WB-2026-4451',
    fileName: 'WB-2026-4451_cullet_weigh_slip.pdf',
    fileSize: '310 KB',
    uploadTimestamp: '2026-10-02 10:12',
  },
  {
    id: 'entry-6',
    materialStream: 'Textiles & Cotton',
    grossKg: 5600,
    contaminationPercent: 5.0,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'Safe Disposal Certificate [SDC]',
    documentRef: 'SDC-WC-2026-0834',
    fileName: 'SDC-WC-2026-0834_textiles_consignment.pdf',
    fileSize: '420 KB',
    uploadTimestamp: '2026-10-03 13:50',
  },
  {
    id: 'entry-7',
    materialStream: 'Ferrous Metals (Steel/Tin)',
    grossKg: 14200,
    contaminationPercent: 3.5,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'None / Self-Reported',
    documentRef: '',
  },
];

export const EMPTY_PARTIES: ReportParties = {
  recyclerName: '',
  corporateClient: '',
  siteProvince: '',
  reportingPeriod: '',
  opsManager: '',
  reportDate: new Date().toISOString().split('T')[0],
  reportReference: '',
};

export const createBlankMaterialEntry = (
  materialStream: MaterialEntry['materialStream'] = 'Paper & Cardboard',
  contaminationPercent = 5.0
): MaterialEntry => ({
  id: `entry-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
  materialStream,
  grossKg: 0,
  contaminationPercent,
  sourcingChannel: 'Formal Commercial Collection',
  buyBackValueZar: 0,
  documentProofType: 'None / Self-Reported',
  documentRef: '',
  ...(materialStream === 'Organic Waste (SAWIC GW 20)'
    ? { organicTreatmentMethod: 'Composting' as const }
    : {}),
});

export const SMALL_CLIENT_PARTIES: ReportParties = {
  recyclerName: 'Vuka Circular Recovery (Pty) Ltd',
  corporateClient: 'Table Bay Roastery & Commercial Café (<1 t/yr)',
  siteProvince: 'Green Point Commercial Hub, Western Cape',
  reportingPeriod: 'Annual 2026 (Jan–Dec 2026 · Sub-1 t Client)',
  opsManager: 'Naledi Khumalo',
  reportDate: '2026-12-10',
  reportReference: 'SMME-RPT-2026',
};

export const SMALL_CLIENT_ENTRIES: MaterialEntry[] = [
  {
    id: 'smme-1',
    materialStream: 'Paper & Cardboard',
    grossKg: 240,
    contaminationPercent: 4.0,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'Weighbridge Ticket',
    documentRef: 'WB-2026-0118',
  },
  {
    id: 'smme-2',
    materialStream: 'Glass',
    grossKg: 180,
    contaminationPercent: 2.0,
    sourcingChannel: 'SMME Buy-Back Centre',
    buyBackValueZar: 120,
    documentProofType: 'Recycler Manifest',
    documentRef: 'MNF-2026-0042',
  },
  {
    id: 'smme-3',
    materialStream: 'PET Plastic',
    grossKg: 75,
    contaminationPercent: 5.0,
    sourcingChannel: 'Informal Waste Reclaimers',
    buyBackValueZar: 210,
    documentProofType: 'Safe Disposal Certificate [SDC]',
    documentRef: 'SDC-WC-2026-0091',
  },
  {
    id: 'smme-4',
    materialStream: 'Organic Waste (SAWIC GW 20)',
    grossKg: 185,
    contaminationPercent: 0,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'Recycler Manifest',
    documentRef: 'MNF-2026-0045',
    organicSubType: 'GW 20.02 Food Waste',
    organicTreatmentMethod: 'Composting',
  },
];

export const BENCHMARK_1000T_PARTIES: ReportParties = {
  recyclerName: 'Vuka Circular Recovery (Pty) Ltd',
  corporateClient: 'National Retail & Logistics Hub (1,000 t Audit Benchmark)',
  siteProvince: 'Midrand Distribution Corridor, Gauteng',
  reportingPeriod: 'FY 2026 PRO Audit Verification',
  opsManager: 'Thabo Mokoena',
  reportDate: '2026-10-15',
  reportReference: 'BENCH-1000T-2026',
};

export const BENCHMARK_1000T_ENTRIES: MaterialEntry[] = [
  {
    id: 'bench-1',
    materialStream: 'Paper & Cardboard',
    grossKg: 600000,
    contaminationPercent: 5.0,
    sourcingChannel: 'Formal Commercial Collection',
    buyBackValueZar: 0,
    documentProofType: 'Weighbridge Ticket',
    documentRef: 'WB-2026-1001',
    fileName: 'WB-2026-1001_paper_bales.pdf',
    fileSize: '410 KB',
    uploadTimestamp: '2026-10-10 09:15',
  },
  {
    id: 'bench-2',
    materialStream: 'PET Plastic',
    grossKg: 250000,
    contaminationPercent: 7.0,
    sourcingChannel: 'Informal Waste Reclaimers',
    buyBackValueZar: 750000,
    documentProofType: 'Safe Disposal Certificate [SDC]',
    documentRef: 'SDC-2026-2002',
    fileName: 'SDC-2026-2002_rpet_manifest.pdf',
    fileSize: '365 KB',
    uploadTimestamp: '2026-10-11 14:30',
  },
  {
    id: 'bench-3',
    materialStream: 'HDPE / LDPE / PP Plastics',
    grossKg: 150000,
    contaminationPercent: 6.0,
    sourcingChannel: 'SMME Buy-Back Centre',
    buyBackValueZar: 360000,
    documentProofType: 'None / Self-Reported',
    documentRef: '',
  },
];

const PLACEHOLDER_EVIDENCE_TOKENS = new Set([
  '',
  '(none logged)',
  'none logged',
  'none',
  'n/a',
  'na',
  'pending',
  'pending verification',
  'pending verification / not provided',
  'not provided',
  'self-reported',
  'self-reported (no doc)',
  'tbd',
  '-',
  '--',
  'null',
  'undefined',
]);

export const isValidEvidenceRef = (documentRef?: string): boolean => {
  if (!documentRef) return false;
  const normalized = documentRef.trim().toLowerCase();
  return normalized.length > 0 && !PLACEHOLDER_EVIDENCE_TOKENS.has(normalized);
};

export const isValidAttachedFile = (fileName?: string): boolean => {
  if (!fileName) return false;
  const normalized = fileName.trim().toLowerCase();
  return normalized.length > 0 && !PLACEHOLDER_EVIDENCE_TOKENS.has(normalized);
};

export const isEntryTier1 = (entry: MaterialEntry): boolean => {
  return Boolean(
    entry.documentProofType !== 'None / Self-Reported' &&
      (isValidEvidenceRef(entry.documentRef) || isValidAttachedFile(entry.fileName))
  );
};

export const getEntryEvidenceStatus = (
  entry: MaterialEntry
): {
  isTier1: boolean;
  label: string;
  shortLabel: string;
} => {
  if (isEntryTier1(entry)) {
    return {
      isTier1: true,
      label: 'Tier 1: Substantiated (Physical Evidence)',
      shortLabel: 'Tier 1: Substantiated',
    };
  }
  if (entry.documentProofType !== 'None / Self-Reported') {
    return {
      isTier1: false,
      label: 'Tier 2: Pending Verification',
      shortLabel: 'Tier 2: Pending Verification',
    };
  }
  return {
    isTier1: false,
    label: 'Tier 2: Self-Reported',
    shortLabel: 'Tier 2: Self-Reported',
  };
};

const MAX_SAFE_KG = 1e12;

const sanitizeNonNegative = (value: unknown, max = MAX_SAFE_KG): number => {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(num, max);
};

const sanitizePercentage = (value: unknown): number => {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(num, 100);
};

export const calculateItemMetrics = (entry: MaterialEntry) => {
  const factors = SA_CONVERSION_FACTORS[entry.materialStream];
  const grossKg = sanitizeNonNegative(entry.grossKg);
  const contaminationRate = sanitizePercentage(entry.contaminationPercent);
  
  const rejectedKg = (grossKg * contaminationRate) / 100;
  const netRecycledKg = Math.max(0, grossKg - rejectedKg);
  const netRecycledTons = netRecycledKg / 1000;
  const grossTons = grossKg / 1000;
  const rejectedTons = rejectedKg / 1000;
  
  const emissionsAvoided = netRecycledTons * factors.carbonFactor;
  const energySavedKwh = netRecycledTons * factors.energyFactor;
  const landfillSpaceSavedM3 = netRecycledTons * factors.landfillFactor;
  const waterSavedLitres = netRecycledTons * factors.waterFactor;
  const treesSpared = factors.treesFactor > 0 ? netRecycledTons * factors.treesFactor : 0;
  
  const tier1 = isEntryTier1(entry);

  return {
    grossKg,
    contaminationRate,
    netRecycledKg,
    grossTons,
    netRecycledTons,
    rejectedTons,
    emissionsAvoided,
    energySavedKwh,
    landfillSpaceSavedM3,
    waterSavedLitres,
    treesSpared,
    tier1,
    factors,
  };
};

export const calculateReportSummary = (entries: MaterialEntry[]): CalculatedReportSummary => {
  let totalGrossTons = 0;
  let totalNetTons = 0;
  let totalRejectedTons = 0;
  let totalEmissionsAvoided = 0;
  let totalEnergySavedKwh = 0;
  let totalLandfillSpaceSavedM3 = 0;
  let totalWaterSavedLitres = 0;
  let paperCardboardNetTons = 0;
  let tier1Tons = 0;
  let tier2Tons = 0;
  let informalTons = 0;
  let totalBuyBackZar = 0;

  for (const entry of entries) {
    const metrics = calculateItemMetrics(entry);
    totalGrossTons += metrics.grossTons;
    totalNetTons += metrics.netRecycledTons;
    totalRejectedTons += metrics.rejectedTons;
    totalEmissionsAvoided += metrics.emissionsAvoided;
    totalEnergySavedKwh += metrics.energySavedKwh;
    totalLandfillSpaceSavedM3 += metrics.landfillSpaceSavedM3;
    totalWaterSavedLitres += metrics.waterSavedLitres;

    if (entry.materialStream === 'Paper & Cardboard') {
      paperCardboardNetTons += metrics.netRecycledTons;
    }

    if (metrics.tier1) {
      tier1Tons += metrics.netRecycledTons;
    } else {
      tier2Tons += metrics.netRecycledTons;
    }

    if (
      entry.sourcingChannel === 'Informal Waste Reclaimers' ||
      entry.sourcingChannel === 'SMME Buy-Back Centre'
    ) {
      informalTons += metrics.netRecycledTons;
    }

    if (entry.buyBackValueZar) {
      totalBuyBackZar += sanitizeNonNegative(entry.buyBackValueZar);
    }
  }

  const tier1Percentage = totalNetTons > 0 ? (tier1Tons / totalNetTons) * 100 : 0;
  const informalPercentage = totalNetTons > 0 ? (informalTons / totalNetTons) * 100 : 0;
  const totalEnergySavedMwh = totalEnergySavedKwh / 1000;

  // Relatable South African Impact Equivalents:
  // 1. Water Conserved Litres (totalWaterSavedLitres)
  // 2. Household Electricity Days Powered: total kWh / 30 kWh/day (SA Municipal / Eskom avg residential)
  const householdElectricityDays = totalEnergySavedKwh / 30;
  // 3. Passenger Car Days Removed: total tCO2e / 0.0126 tCO2e/day (based on 4.6 tCO2e/yr)
  const carDaysRemoved = totalEmissionsAvoided / 0.0126;
  // 4. Mature Trees Spared: Net Paper & Cardboard Tons * 17 trees/ton (PRASA / Fibre Circle)
  const treesSpared = paperCardboardNetTons * 17;

  return {
    totalGrossTons,
    totalNetTons,
    totalRejectedTons,
    totalEmissionsAvoided,
    totalEnergySavedKwh,
    totalEnergySavedMwh,
    totalLandfillSpaceSavedM3,
    totalWaterSavedLitres,
    householdElectricityDays,
    carDaysRemoved,
    treesSpared,
    paperCardboardNetTons,
    tier1Tons,
    tier2Tons,
    tier1Percentage,
    informalTons,
    informalPercentage,
    totalBuyBackZar,
  };
};
