import {
  WeeeBatchEntry,
  WeeeSizeCategory,
  WeeeSizePomRow,
  WEEE_COMPONENT_FACTORS,
  WEEE_SIZE_CATEGORY_META,
} from '../types/weee';

const PLACEHOLDER_TOKENS = new Set([
  '',
  'n/a',
  'na',
  'none',
  'pending',
  'not provided',
  'tbd',
  '-',
  '--',
]);

export const isValidWeeeRef = (value?: string): boolean => {
  if (!value) return false;
  const norm = value.trim().toLowerCase();
  return norm.length > 0 && !PLACEHOLDER_TOKENS.has(norm);
};

const clampNonNeg = (val: unknown, max = 1e9): number => {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(num, max);
};

export interface WeeeBatchMetrics {
  grossIntakeKg: number;
  grossIntakeTonnes: number;
  portableBatteriesKg: number;
  lightingKg: number;
  decoupledAdjacentKg: number;
  decouplingExceedsGross: boolean;
  parentWeeeNetKg: number;
  parentWeeeNetTonnes: number;
  recoveredMetalsKg: number;
  recoveredPolymersGlassKg: number;
  potentialRecoveredKg: number;
  hazardousFractionKg: number;
  processingResidueKg: number;
  totalAccountedKg: number;
  massBalanceVarianceKg: number;
  isMassBalanced: boolean;
  isHazardousOrUnstripped: boolean;
  requiresHazardousManifest: boolean;
  hasRequiredCertificates: boolean;
  missingCertificates: string[];
  diversionGatePassed: boolean;
  gateReason: string;
  creditedDivertedKg: number;
  creditedDivertedTonnes: number;
  bulkDensityTonPerM3: number;
  landfillAirspaceSavedM3: number;
  co2eAvoidedTonnes: number;
  componentBreakdown: Array<{
    key: string;
    label: string;
    group: 'Metal' | 'Polymer / Glass';
    kg: number;
    co2eTonnes: number;
  }>;
}

export interface WeeeSizeSummaryRow {
  sizeCategory: WeeeSizeCategory;
  bulkDensityTonPerM3: number;
  placedOnMarketTons: number;
  targetPercent: number;
  targetTonnes: number;
  parentCollectedTonnes: number;
  creditedDivertedTonnes: number;
  recoveryVsPomPercent: number | null;
  gapVsTargetTonnes: number;
}

export interface WeeeSummary {
  totalBatches: number;
  depollutedBatchesCount: number;
  blockedHw19OrUnverifiedCount: number;
  totalGrossIntakeKg: number;
  totalGrossIntakeTonnes: number;
  totalPortableBatteriesKg: number;
  totalLightingKg: number;
  totalDecoupledAdjacentKg: number;
  totalParentWeeeNetKg: number;
  totalParentWeeeNetTonnes: number;
  totalRecoveredMetalsKg: number;
  totalRecoveredPolymersGlassKg: number;
  totalCreditedDivertedKg: number;
  totalCreditedDivertedTonnes: number;
  totalBlockedPotentialKg: number;
  totalHazardousHandoverKg: number;
  totalHazardousHandoverTonnes: number;
  totalProcessingResidueKg: number;
  totalLandfillAirspaceSavedM3: number;
  totalCo2eAvoidedTonnes: number;
  overallDiversionRatePct: number;
  sizeRows: WeeeSizeSummaryRow[];
}

export const createBlankWeeeBatchEntry = (): WeeeBatchEntry => ({
  id: `weee-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
  batchRef: '',
  intakeDate: new Date().toISOString().split('T')[0],
  generatorSite: '',
  sawicCode: 'GW1802 — IT & Telecoms Equipment (De-Polluted)',
  sizeCategory: 'Small Equipment (< 50 cm)',
  isDepolluted: false,
  grossIntakeKg: 0,
  portableBatteriesKg: 0,
  lightingKg: 0,
  ferrousKg: 0,
  copperKg: 0,
  aluminiumKg: 0,
  pcbKg: 0,
  absKg: 0,
  hipsKg: 0,
  pcGlassKg: 0,
  hazardousFractionKg: 0,
  hazardousFractionNotes: '',
  processingResidueKg: 0,
  weighbridgeTicketNo: '',
  receivingFacility: '',
  beneficiationCertNo: '',
  hazardousManifestRef: '',
  hazardousFacility: '',
});

export const createDefaultWeeeSizePomRows = (): WeeeSizePomRow[] => [
  {
    sizeCategory: 'Small Equipment (< 50 cm)',
    placedOnMarketTons: 0,
    targetPercent: 0,
  },
  {
    sizeCategory: 'Medium Equipment (50–100 cm)',
    placedOnMarketTons: 0,
    targetPercent: 0,
  },
  {
    sizeCategory: 'Large Equipment (> 100 cm)',
    placedOnMarketTons: 0,
    targetPercent: 0,
  },
];

export const createSampleWeeeDemoData = (): {
  batches: WeeeBatchEntry[];
  sizePomRows: WeeeSizePomRow[];
} => ({
  batches: [
    {
      id: `weee-demo-1-${Date.now()}`,
      batchRef: 'WEEE-2026-Q3-01',
      intakeDate: new Date().toISOString().split('T')[0],
      generatorSite: 'Midrand Commercial IT Hub (Gauteng)',
      sawicCode: 'GW1802 — IT & Telecoms Equipment (De-Polluted)',
      sizeCategory: 'Small Equipment (< 50 cm)',
      isDepolluted: true,
      grossIntakeKg: 2500,
      portableBatteriesKg: 120,
      lightingKg: 30,
      ferrousKg: 1050,
      copperKg: 140,
      aluminiumKg: 260,
      pcbKg: 180,
      absKg: 320,
      hipsKg: 160,
      pcGlassKg: 90,
      hazardousFractionKg: 95,
      hazardousFractionNotes:
        'Extracted swelling Li-ion packs & CRT/mercury capacitor fraction',
      processingResidueKg: 55,
      weighbridgeTicketNo: 'WB-WEEE-2026-412',
      receivingFacility: 'Licensed eWASA / SA WEEE Dismantling Facility',
      beneficiationCertNo: 'BEN-WEEE-2026-884',
      hazardousManifestRef: 'MNF-HW-WEEE-2026-091',
      hazardousFacility: 'Class A Licensed Hazardous Disposal & Battery Cell',
      attachedDocName: 'WB_WEEE_412_Beneficiation_Cert.pdf',
    },
    {
      id: `weee-demo-2-${Date.now()}`,
      batchRef: 'WEEE-2026-Q3-02',
      intakeDate: new Date().toISOString().split('T')[0],
      generatorSite: 'Cape Town Regional Warehouse (Western Cape)',
      sawicCode: 'HW19 — Hazardous / Unstripped Whole WEEE (0% Credit Gate)',
      sizeCategory: 'Large Equipment (> 100 cm)',
      isDepolluted: false,
      grossIntakeKg: 1200,
      portableBatteriesKg: 0,
      lightingKg: 40,
      ferrousKg: 0,
      copperKg: 0,
      aluminiumKg: 0,
      pcbKg: 0,
      absKg: 0,
      hipsKg: 0,
      pcGlassKg: 0,
      hazardousFractionKg: 140,
      hazardousFractionNotes:
        'Unstripped fluorescent backlights & PCB/capacitor fraction awaiting Class A manifest',
      processingResidueKg: 0,
      weighbridgeTicketNo: 'WB-WEEE-2026-419',
      receivingFacility: 'Pending De-Pollution Gate',
      beneficiationCertNo: '',
      hazardousManifestRef: '',
      hazardousFacility: '',
    },
  ],
  sizePomRows: [
    {
      sizeCategory: 'Small Equipment (< 50 cm)',
      placedOnMarketTons: 6.0,
      targetPercent: 35,
    },
    {
      sizeCategory: 'Medium Equipment (50–100 cm)',
      placedOnMarketTons: 2.5,
      targetPercent: 35,
    },
    {
      sizeCategory: 'Large Equipment (> 100 cm)',
      placedOnMarketTons: 4.0,
      targetPercent: 40,
    },
  ],
});

export function calculateWeeeBatchMetrics(
  batch: WeeeBatchEntry
): WeeeBatchMetrics {
  const grossIntakeKg = clampNonNeg(batch.grossIntakeKg);
  const portableBatteriesKg = clampNonNeg(batch.portableBatteriesKg);
  const lightingKg = clampNonNeg(batch.lightingKg);
  const decoupledAdjacentKg = portableBatteriesKg + lightingKg;
  const decouplingExceedsGross = decoupledAdjacentKg > grossIntakeKg && grossIntakeKg > 0;
  const parentWeeeNetKg = Math.max(0, grossIntakeKg - decoupledAdjacentKg);

  const ferrousKg = clampNonNeg(batch.ferrousKg);
  const copperKg = clampNonNeg(batch.copperKg);
  const aluminiumKg = clampNonNeg(batch.aluminiumKg);
  const pcbKg = clampNonNeg(batch.pcbKg);
  const absKg = clampNonNeg(batch.absKg);
  const hipsKg = clampNonNeg(batch.hipsKg);
  const pcGlassKg = clampNonNeg(batch.pcGlassKg);
  const hazardousFractionKg = clampNonNeg(batch.hazardousFractionKg);
  const processingResidueKg = clampNonNeg(batch.processingResidueKg);

  const recoveredMetalsKg = ferrousKg + copperKg + aluminiumKg + pcbKg;
  const recoveredPolymersGlassKg = absKg + hipsKg + pcGlassKg;
  const potentialRecoveredKg = recoveredMetalsKg + recoveredPolymersGlassKg;

  const totalAccountedKg =
    decoupledAdjacentKg +
    recoveredMetalsKg +
    recoveredPolymersGlassKg +
    hazardousFractionKg +
    processingResidueKg;

  const massBalanceVarianceKg = grossIntakeKg - totalAccountedKg;
  const isMassBalanced =
    grossIntakeKg > 0 && Math.abs(massBalanceVarianceKg) <= 0.5;

  const isHazardousOrUnstripped =
    batch.sawicCode.startsWith('HW19') || !batch.isDepolluted;
  const requiresHazardousManifest =
    hazardousFractionKg > 0 || batch.sawicCode.startsWith('HW19');

  const missingCertificates: string[] = [];
  if (!isValidWeeeRef(batch.weighbridgeTicketNo)) {
    missingCertificates.push('Calibrated Weighbridge Ticket #');
  }
  if (!isValidWeeeRef(batch.receivingFacility)) {
    missingCertificates.push('Licensed Recycler / Facility');
  }
  if (!isValidWeeeRef(batch.beneficiationCertNo)) {
    missingCertificates.push('Beneficiation / Safe Disposal Certificate #');
  }
  if (requiresHazardousManifest && !isValidWeeeRef(batch.hazardousManifestRef)) {
    missingCertificates.push('Hazardous Manifest # (for Class A Fraction / HW19)');
  }

  const hasRequiredCertificates = missingCertificates.length === 0;
  const diversionGatePassed =
    grossIntakeKg > 0 &&
    !isHazardousOrUnstripped &&
    hasRequiredCertificates &&
    !decouplingExceedsGross;

  let gateReason = 'De-pollution & certificate checks passed.';
  if (grossIntakeKg <= 0) {
    gateReason = 'Enter gross weighbridge intake (kg) to evaluate batch.';
  } else if (batch.sawicCode.startsWith('HW19')) {
    gateReason =
      'HW19 Unstripped / Hazardous WEEE: 0% landfill diversion credit under NEM:WA GN R.634/R.635 until de-polluted and reclassified to GW18.';
  } else if (!batch.isDepolluted) {
    gateReason =
      'De-Pollution Gate Locked: Confirm removal of batteries, lamps, CRTs & capacitors before claiming diversion credit.';
  } else if (decouplingExceedsGross) {
    gateReason =
      'Decoupled battery/lighting mass exceeds gross batch intake — verify weights.';
  } else if (!hasRequiredCertificates) {
    gateReason = `Missing required proof (${missingCertificates.join(', ')}): 0% diversion credit until verified.`;
  }

  const creditedDivertedKg = diversionGatePassed ? potentialRecoveredKg : 0;
  const creditedDivertedTonnes = creditedDivertedKg / 1000;

  const sizeMeta =
    WEEE_SIZE_CATEGORY_META[batch.sizeCategory] ||
    WEEE_SIZE_CATEGORY_META['Small Equipment (< 50 cm)'];
  const bulkDensityTonPerM3 = sizeMeta.bulkDensityTonPerM3;
  const landfillAirspaceSavedM3 =
    creditedDivertedTonnes > 0
      ? creditedDivertedTonnes / bulkDensityTonPerM3
      : 0;

  const componentBreakdown = WEEE_COMPONENT_FACTORS.map((factor) => {
    const kg = clampNonNeg(batch[factor.key]);
    const co2eTonnes = diversionGatePassed
      ? (kg / 1000) * factor.co2ePerTonne
      : 0;
    return {
      key: factor.key,
      label: factor.label,
      group: factor.group,
      kg,
      co2eTonnes,
    };
  });

  const co2eAvoidedTonnes = componentBreakdown.reduce(
    (sum, item) => sum + item.co2eTonnes,
    0
  );

  return {
    grossIntakeKg,
    grossIntakeTonnes: grossIntakeKg / 1000,
    portableBatteriesKg,
    lightingKg,
    decoupledAdjacentKg,
    decouplingExceedsGross,
    parentWeeeNetKg,
    parentWeeeNetTonnes: parentWeeeNetKg / 1000,
    recoveredMetalsKg,
    recoveredPolymersGlassKg,
    potentialRecoveredKg,
    hazardousFractionKg,
    processingResidueKg,
    totalAccountedKg,
    massBalanceVarianceKg,
    isMassBalanced,
    isHazardousOrUnstripped,
    requiresHazardousManifest,
    hasRequiredCertificates,
    missingCertificates,
    diversionGatePassed,
    gateReason,
    creditedDivertedKg,
    creditedDivertedTonnes,
    bulkDensityTonPerM3,
    landfillAirspaceSavedM3,
    co2eAvoidedTonnes,
    componentBreakdown,
  };
}

export function calculateWeeeSummary(
  batches: WeeeBatchEntry[],
  sizePomRows: WeeeSizePomRow[]
): WeeeSummary {
  let depollutedBatchesCount = 0;
  let blockedHw19OrUnverifiedCount = 0;
  let totalGrossIntakeKg = 0;
  let totalPortableBatteriesKg = 0;
  let totalLightingKg = 0;
  let totalParentWeeeNetKg = 0;
  let totalRecoveredMetalsKg = 0;
  let totalRecoveredPolymersGlassKg = 0;
  let totalCreditedDivertedKg = 0;
  let totalBlockedPotentialKg = 0;
  let totalHazardousHandoverKg = 0;
  let totalProcessingResidueKg = 0;
  let totalLandfillAirspaceSavedM3 = 0;
  let totalCo2eAvoidedTonnes = 0;

  const sizeBuckets = new Map<
    WeeeSizeCategory,
    { parentCollectedKg: number; creditedDivertedKg: number }
  >([
    ['Small Equipment (< 50 cm)', { parentCollectedKg: 0, creditedDivertedKg: 0 }],
    ['Medium Equipment (50–100 cm)', { parentCollectedKg: 0, creditedDivertedKg: 0 }],
    ['Large Equipment (> 100 cm)', { parentCollectedKg: 0, creditedDivertedKg: 0 }],
  ]);

  for (const batch of batches) {
    const m = calculateWeeeBatchMetrics(batch);
    if (m.grossIntakeKg > 0) {
      if (m.diversionGatePassed) {
        depollutedBatchesCount += 1;
      } else {
        blockedHw19OrUnverifiedCount += 1;
      }
    }

    totalGrossIntakeKg += m.grossIntakeKg;
    totalPortableBatteriesKg += m.portableBatteriesKg;
    totalLightingKg += m.lightingKg;
    totalParentWeeeNetKg += m.parentWeeeNetKg;
    totalRecoveredMetalsKg += m.recoveredMetalsKg;
    totalRecoveredPolymersGlassKg += m.recoveredPolymersGlassKg;
    totalCreditedDivertedKg += m.creditedDivertedKg;
    if (!m.diversionGatePassed) {
      totalBlockedPotentialKg += m.potentialRecoveredKg;
    }
    totalHazardousHandoverKg += m.hazardousFractionKg;
    totalProcessingResidueKg += m.processingResidueKg;
    totalLandfillAirspaceSavedM3 += m.landfillAirspaceSavedM3;
    totalCo2eAvoidedTonnes += m.co2eAvoidedTonnes;

    const bucket = sizeBuckets.get(batch.sizeCategory);
    if (bucket) {
      bucket.parentCollectedKg += m.parentWeeeNetKg;
      bucket.creditedDivertedKg += m.creditedDivertedKg;
    }
  }

  const sizeCategoriesOrder: WeeeSizeCategory[] = [
    'Small Equipment (< 50 cm)',
    'Medium Equipment (50–100 cm)',
    'Large Equipment (> 100 cm)',
  ];

  const sizeRows: WeeeSizeSummaryRow[] = sizeCategoriesOrder.map((cat) => {
    const cfg = sizePomRows.find((r) => r.sizeCategory === cat);
    const placedOnMarketTons = clampNonNeg(cfg?.placedOnMarketTons);
    const targetPercent = Math.min(clampNonNeg(cfg?.targetPercent), 100);
    const targetTonnes = placedOnMarketTons * (targetPercent / 100);
    const bucket = sizeBuckets.get(cat)!;
    const parentCollectedTonnes = bucket.parentCollectedKg / 1000;
    const creditedDivertedTonnes = bucket.creditedDivertedKg / 1000;
    const recoveryVsPomPercent =
      placedOnMarketTons > 0
        ? (creditedDivertedTonnes / placedOnMarketTons) * 100
        : null;
    const gapVsTargetTonnes = creditedDivertedTonnes - targetTonnes;

    return {
      sizeCategory: cat,
      bulkDensityTonPerM3: WEEE_SIZE_CATEGORY_META[cat].bulkDensityTonPerM3,
      placedOnMarketTons,
      targetPercent,
      targetTonnes,
      parentCollectedTonnes,
      creditedDivertedTonnes,
      recoveryVsPomPercent,
      gapVsTargetTonnes,
    };
  });

  const overallDiversionRatePct =
    totalParentWeeeNetKg > 0
      ? (totalCreditedDivertedKg / totalParentWeeeNetKg) * 100
      : 0;

  return {
    totalBatches: batches.length,
    depollutedBatchesCount,
    blockedHw19OrUnverifiedCount,
    totalGrossIntakeKg,
    totalGrossIntakeTonnes: totalGrossIntakeKg / 1000,
    totalPortableBatteriesKg,
    totalLightingKg,
    totalDecoupledAdjacentKg: totalPortableBatteriesKg + totalLightingKg,
    totalParentWeeeNetKg,
    totalParentWeeeNetTonnes: totalParentWeeeNetKg / 1000,
    totalRecoveredMetalsKg,
    totalRecoveredPolymersGlassKg,
    totalCreditedDivertedKg,
    totalCreditedDivertedTonnes: totalCreditedDivertedKg / 1000,
    totalBlockedPotentialKg,
    totalHazardousHandoverKg,
    totalHazardousHandoverTonnes: totalHazardousHandoverKg / 1000,
    totalProcessingResidueKg,
    totalLandfillAirspaceSavedM3,
    totalCo2eAvoidedTonnes,
    overallDiversionRatePct,
    sizeRows,
  };
}
