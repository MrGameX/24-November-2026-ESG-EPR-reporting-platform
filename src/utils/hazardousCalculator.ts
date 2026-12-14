import {
  HazardousWasteEntry,
  HazardousTreatmentRoute,
  HAZARDOUS_STREAM_PRESETS,
} from '../types/hazardous';
import { formatFixedWithCommas } from './formatters';

export interface HazardousItemMetrics {
  sanitizedQuantity: number;
  appliedDensityKgPerLitre: number;
  hasValidDensity: boolean;
  massKg: number;
  massTons: number;
  divertedKg: number;
  divertedTons: number;
  landfilledKg: number;
  landfilledTons: number;
  hasPartialLandfillSplit: boolean;
  isModeledVolumeConversion: boolean;
  conversionFormulaText: string;
  isDivertedOrTreated: boolean;
  isLandfilled: boolean;
  modeledCo2eAvoidedKg: number;
  modeledEnergyRecoveredKwh: number;
  modeledFactorBasis: string;
  missingComplianceFields: string[];
  complianceCheckNeeded: boolean;
}

export interface HazardousSummary {
  totalEntriesCount: number;
  totalGeneratedKg: number;
  totalGeneratedTons: number;
  totalDivertedKg: number;
  totalDivertedTons: number;
  totalLandfilledKg: number;
  totalLandfilledTons: number;
  hazardousDiversionRatePct: number;
  totalModeledCo2eAvoidedKg: number;
  totalModeledEnergyRecoveredKwh: number;
  complianceCompleteCount: number;
  complianceFlaggedCount: number;
  hasModeledVolumeConversions: boolean;
}

const DIVERTED_OR_TREATED_ROUTES: HazardousTreatmentRoute[] = [
  'Licensed Hazardous Treatment / Pre-Treatment',
  'Solvent Recovery / Re-Refining',
  'Co-Processing / Alternative Fuel',
  'Authorized Recycler / Collector',
];

const RECOVERY_EQUIVALENCY_ROUTES: HazardousTreatmentRoute[] = [
  'Solvent Recovery / Re-Refining',
  'Co-Processing / Alternative Fuel',
  'Authorized Recycler / Collector',
  'Licensed Hazardous Treatment / Pre-Treatment',
];

const PLACEHOLDER_HAZ_TOKENS = new Set([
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
  'tbd',
  '-',
  '--',
  'null',
  'undefined',
]);

export const isValidHazText = (value?: string): boolean => {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized.length > 0 && !PLACEHOLDER_HAZ_TOKENS.has(normalized);
};

export const isValidHazFile = (fileName?: string): boolean => {
  if (!fileName) return false;
  const normalized = fileName.trim().toLowerCase();
  return normalized.length > 0 && !PLACEHOLDER_HAZ_TOKENS.has(normalized);
};

export const createBlankHazardousEntry = (): HazardousWasteEntry => ({
  id: `haz-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
  presetCategory: 'Contaminated Packaging',
  streamDescription: '',
  sawicCode: 'HW 03 (Contaminated Packaging & Absorbents)',
  hazardRating: 'Unverified / Pending Lab SDS & TCLP',
  landfillType: 'Not Assessed / Pending TCLP',
  quantity: 0,
  unit: 'kg',
  densityKgPerLitre: 0.45,
  nonRecoveredResidueKg: 0,
  treatmentRoute: 'Licensed Hazardous Treatment / Pre-Treatment',
  weighbridgeTicketNo: '',
  transporterRef: '',
  receivingFacility: '',
  certificateStatus: 'Pending Verification / Not Provided',
  certificateRef: '',
});

export const SAMPLE_HAZARDOUS_DEMO_ENTRY: HazardousWasteEntry = {
  id: 'haz-demo-1',
  presetCategory: 'Waste Oil & Hydrocarbons',
  streamDescription: 'Used Hydraulic & Gear Oil (Workshop Drums)',
  sawicCode: 'HW 01 (Waste Oils & Hydrocarbons)',
  hazardRating: 'Hazard Rating 2 (High Hazard)',
  landfillType: 'Type 1 (High Hazard — Class A Containment)',
  quantity: 2000,
  unit: 'litres',
  densityKgPerLitre: 0.85,
  nonRecoveredResidueKg: 200,
  treatmentRoute: 'Solvent Recovery / Re-Refining',
  weighbridgeTicketNo: 'WB-HW-2026-014',
  transporterRef: 'TRN-ZA-HAZ-109',
  receivingFacility: 'Gauteng Licensed Oil Re-Refinery (Pty) Ltd',
  certificateStatus: 'Safe Disposal Certificate Issued',
  certificateRef: 'SDC-HW-2026-881',
  fileName: 'SDC_HW_2026_881_Oil_Refinery.pdf',
  fileSize: '342 KB',
};

export const SAMPLE_HAZARDOUS_WORKED_ENTRIES: HazardousWasteEntry[] = [
  {
    ...SAMPLE_HAZARDOUS_DEMO_ENTRY,
    id: 'haz-worked-1',
  },
  {
    id: 'haz-worked-2',
    presetCategory: 'Oily Rags & Absorbents',
    streamDescription: 'Contaminated Packaging & Oily Absorbents',
    sawicCode: 'HW 03 (Contaminated Packaging & Absorbents)',
    hazardRating: 'Hazard Rating 3 (Moderate Hazard)',
    landfillType: 'Type 2 (Moderate Hazard — Class B Containment)',
    quantity: 800,
    unit: 'kg',
    densityKgPerLitre: 0.65,
    nonRecoveredResidueKg: 500,
    treatmentRoute: 'Co-Processing / Alternative Fuel',
    weighbridgeTicketNo: 'WB-HW-2026-019',
    transporterRef: 'TRN-ZA-HAZ-109',
    receivingFacility: 'Highveld Class A/B Hazardous Treatment & Landfill',
    certificateStatus: 'Hazardous Waste Manifest Logged',
    certificateRef: 'MNF-HW-2026-304',
    fileName: 'MNF_HW_2026_304_ClassAB_Manifest.pdf',
    fileSize: '418 KB',
  },
  {
    id: 'haz-worked-3',
    presetCategory: 'Solvent & Chemical Containers',
    streamDescription: 'Spent Solvent Wash & Chemical Residue Drums',
    sawicCode: 'HW 02 (Solvents & Organic Chemicals)',
    hazardRating: 'Hazard Rating 2 (High Hazard)',
    landfillType: 'Type 0 (Very High Hazard — Landfill Prohibited Without Treatment)',
    quantity: 450,
    unit: 'kg',
    densityKgPerLitre: 0.85,
    nonRecoveredResidueKg: 0,
    treatmentRoute: 'Licensed Hazardous Treatment / Pre-Treatment',
    weighbridgeTicketNo: 'WB-HW-2026-022',
    transporterRef: 'TRN-ZA-HAZ-109',
    receivingFacility: '',
    certificateStatus: 'Pending Verification / Not Provided',
    certificateRef: '',
  },
];

const formatCompactKg = (kg: number): string =>
  Number.isInteger(kg)
    ? kg.toLocaleString()
    : kg.toLocaleString(undefined, { maximumFractionDigits: 2 });

export const calculateHazardousItemMetrics = (
  entry: HazardousWasteEntry
): HazardousItemMetrics => {
  const rawQty = Number(entry.quantity);
  const safeRawQty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 0;
  const qty =
    entry.unit === 'tonnes'
      ? Math.min(safeRawQty, 1e9)
      : Math.min(safeRawQty, 1e12);

  const rawDensity = Number(entry.densityKgPerLitre);
  const hasValidDensity =
    entry.unit !== 'litres' ||
    (Number.isFinite(rawDensity) && rawDensity > 0 && rawDensity <= 25);
  const appliedDensityKgPerLitre =
    entry.unit === 'litres'
      ? Number.isFinite(rawDensity) && rawDensity > 0
        ? Math.min(rawDensity, 25)
        : 0
      : 0;

  let massKg = 0;
  let isModeledVolumeConversion = false;
  let conversionFormulaText = '';

  if (entry.unit === 'kg') {
    massKg = qty;
    conversionFormulaText = `${formatCompactKg(qty)} kg ÷ 1,000 = ${formatFixedWithCommas(
      massKg / 1000,
      3
    )} t [Direct Scale Weight]`;
  } else if (entry.unit === 'tonnes') {
    massKg = qty * 1000;
    conversionFormulaText = `${formatCompactKg(qty)} t × 1,000 = ${formatCompactKg(
      massKg
    )} kg (${formatFixedWithCommas(qty, 3)} t) [Direct Scale Weight]`;
  } else {
    isModeledVolumeConversion = true;
    if (hasValidDensity && appliedDensityKgPerLitre > 0) {
      massKg = qty * appliedDensityKgPerLitre;
      conversionFormulaText = `${formatCompactKg(
        qty
      )} L × ${appliedDensityKgPerLitre} kg/L = ${formatCompactKg(
        massKg
      )} kg (${formatFixedWithCommas(massKg / 1000, 3)} t) [Modeled Density Conversion]`;
    } else {
      massKg = 0;
      conversionFormulaText = `${formatCompactKg(
        qty
      )} L × [Density Factor Pending] = 0 kg (0.000 t) [Modeled Density Conversion — Compliance Check Needed]`;
    }
  }

  const massTons = massKg / 1000;
  const routeIsLandfillOnly =
    entry.treatmentRoute === 'Licensed Hazardous Landfill Disposal';
  const routeSupportsDiversion = DIVERTED_OR_TREATED_ROUTES.includes(
    entry.treatmentRoute
  );

  let divertedKg = 0;
  let landfilledKg = 0;

  if (routeIsLandfillOnly || !routeSupportsDiversion) {
    divertedKg = 0;
    landfilledKg = massKg;
  } else {
    const rawResidueKg = Number(entry.nonRecoveredResidueKg);
    const safeResidueKg =
      Number.isFinite(rawResidueKg) && rawResidueKg > 0 ? rawResidueKg : 0;
    landfilledKg = Math.min(safeResidueKg, massKg);
    divertedKg = Math.max(0, massKg - landfilledKg);
  }

  const divertedTons = divertedKg / 1000;
  const landfilledTons = landfilledKg / 1000;
  const isLandfilled =
    routeIsLandfillOnly || (massKg > 0 && divertedKg === 0);
  const isDivertedOrTreated = divertedKg > 0;
  const hasPartialLandfillSplit = divertedKg > 0 && landfilledKg > 0;

  const presetMeta = HAZARDOUS_STREAM_PRESETS[entry.presetCategory];
  let modeledCo2eAvoidedKg = 0;
  let modeledEnergyRecoveredKwh = 0;
  let modeledFactorBasis =
    'Zero modeled recovery offset applied for landfill disposal (GN R.634).';

  if (
    divertedTons > 0 &&
    RECOVERY_EQUIVALENCY_ROUTES.includes(entry.treatmentRoute) &&
    presetMeta
  ) {
    // Treatment/pre-treatment gets conservative 50% of full recovery factor; landfill/residue receives 0 credit
    const routeMultiplier =
      entry.treatmentRoute === 'Licensed Hazardous Treatment / Pre-Treatment'
        ? 0.5
        : 1.0;
    modeledCo2eAvoidedKg =
      divertedTons * presetMeta.modeledRecoveryCo2eKgPerTon * routeMultiplier;
    modeledEnergyRecoveredKwh =
      divertedTons * presetMeta.modeledRecoveryEnergyKwhPerTon * routeMultiplier;
    modeledFactorBasis = `${presetMeta.modeledBasisNote}${
      routeMultiplier < 1
        ? ' (Conservative 0.5x factor applied for pre-treatment/stabilization route.)'
        : ''
    }${
      landfilledKg > 0
        ? ` Zero recovery credit applied to ${formatCompactKg(
            landfilledKg
          )} kg (${formatFixedWithCommas(landfilledTons, 3)} t) non-recovered residue / landfill fraction.`
        : ''
    }`;
  } else if (!routeIsLandfillOnly && divertedKg === 0 && massKg > 0) {
    modeledFactorBasis =
      '100% non-recovered residue / landfill disposal; zero modeled recovery offset applied (GN R.634).';
  }

  // Strict chain-of-custody & classification completeness rules (no silent passing or placeholders)
  const missingComplianceFields: string[] = [];

  if (qty <= 0) {
    missingComplianceFields.push('Quantity > 0');
  }
  if (entry.unit === 'litres' && !hasValidDensity) {
    missingComplianceFields.push('Explicit Density Factor (kg/L)');
  }
  if (!isValidHazText(entry.streamDescription)) {
    missingComplianceFields.push('Stream Description');
  }
  if (entry.hazardRating === 'Unverified / Pending Lab SDS & TCLP') {
    missingComplianceFields.push('Verified Hazard Rating (1–4)');
  }
  if (entry.landfillType === 'Not Assessed / Pending TCLP') {
    missingComplianceFields.push('GN R.635 Waste Type (0–4)');
  }
  if (!isValidHazText(entry.weighbridgeTicketNo)) {
    missingComplianceFields.push('Weighbridge / Dispatch Ticket #');
  }
  if (!isValidHazText(entry.transporterRef)) {
    missingComplianceFields.push('Transporter / Collector Ref');
  }
  if (!isValidHazText(entry.receivingFacility)) {
    missingComplianceFields.push('Receiving Facility / Partner');
  }
  if (entry.certificateStatus === 'Pending Verification / Not Provided') {
    missingComplianceFields.push('SDC / Manifest Status');
  }
  const hasCertRefOrFile =
    (entry.certificateStatus !== 'Pending Verification / Not Provided' &&
      isValidHazText(entry.certificateRef)) ||
    isValidHazFile(entry.fileName);
  if (!hasCertRefOrFile) {
    missingComplianceFields.push('SDC / Manifest Ref # or Uploaded File');
  }

  return {
    sanitizedQuantity: qty,
    appliedDensityKgPerLitre,
    hasValidDensity,
    massKg,
    massTons,
    divertedKg,
    divertedTons,
    landfilledKg,
    landfilledTons,
    hasPartialLandfillSplit,
    isModeledVolumeConversion,
    conversionFormulaText,
    isDivertedOrTreated,
    isLandfilled,
    modeledCo2eAvoidedKg,
    modeledEnergyRecoveredKwh,
    modeledFactorBasis,
    missingComplianceFields,
    complianceCheckNeeded: missingComplianceFields.length > 0,
  };
};

export const calculateHazardousSummary = (
  entries: HazardousWasteEntry[]
): HazardousSummary => {
  let totalGeneratedKg = 0;
  let totalDivertedKg = 0;
  let totalLandfilledKg = 0;
  let totalModeledCo2eAvoidedKg = 0;
  let totalModeledEnergyRecoveredKwh = 0;
  let complianceCompleteCount = 0;
  let complianceFlaggedCount = 0;
  let hasModeledVolumeConversions = false;

  for (const entry of entries) {
    const m = calculateHazardousItemMetrics(entry);
    totalGeneratedKg += m.massKg;
    totalDivertedKg += m.divertedKg;
    totalLandfilledKg += m.landfilledKg;
    totalModeledCo2eAvoidedKg += m.modeledCo2eAvoidedKg;
    totalModeledEnergyRecoveredKwh += m.modeledEnergyRecoveredKwh;

    if (m.complianceCheckNeeded) {
      complianceFlaggedCount += 1;
    } else {
      complianceCompleteCount += 1;
    }

    if (m.isModeledVolumeConversion) {
      hasModeledVolumeConversions = true;
    }
  }

  const totalGeneratedTons = totalGeneratedKg / 1000;
  const totalDivertedTons = totalDivertedKg / 1000;
  const totalLandfilledTons = totalLandfilledKg / 1000;
  const hazardousDiversionRatePct =
    totalGeneratedKg > 0 ? (totalDivertedKg / totalGeneratedKg) * 100 : 0;

  return {
    totalEntriesCount: entries.length,
    totalGeneratedKg,
    totalGeneratedTons,
    totalDivertedKg,
    totalDivertedTons,
    totalLandfilledKg,
    totalLandfilledTons,
    hazardousDiversionRatePct,
    totalModeledCo2eAvoidedKg,
    totalModeledEnergyRecoveredKwh,
    complianceCompleteCount,
    complianceFlaggedCount,
    hasModeledVolumeConversions,
  };
};
