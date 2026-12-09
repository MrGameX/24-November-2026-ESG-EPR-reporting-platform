import { CalculatedReportSummary, ReportParties } from '../types/report';
import { EprExposureTabSnapshot } from '../types/eprExposure';
import { HazardousWasteEntry } from '../types/hazardous';

export type ReadinessPillarStatus = 'Complete' | 'Partial' | 'Pending';

export interface IfrsReadinessPillar {
  key: 'governance' | 'riskManagement' | 'metrics' | 'targets';
  label: 'Governance' | 'Risk Management' | 'Metrics' | 'Targets';
  status: ReadinessPillarStatus;
  scorePercent: number; // 0, 12.5, or 25 per pillar (total out of 100)
  detail: string;
}

export interface IfrsS2ReadinessResult {
  overallPercent: number;
  pillars: IfrsReadinessPillar[];
  confidenceLevel:
    | 'High Substantiation'
    | 'Moderate Substantiation'
    | 'Preliminary / Self-Reported'
    | 'Awaiting Data';
  perTonneIntensities: {
    co2ePerTonne: number | null;
    kwhPerTonne: number | null;
    litresPerTonne: number | null;
  };
}

export const METHODOLOGY_VERSION_CONTROL_ROWS = [
  {
    methodology: 'DFFE GEF',
    version: '2024 (NGGEF 0.960 / DLGEF 0.071; 2022 ref: 0.931)',
    effectiveDate: 'Current',
    scope: 'South African grid electricity CO2e intensity',
  },
  {
    methodology: 'EPA WARM',
    version: 'v16 (Adjusted ×1.10231 to 1,000 kg metric tonnes)',
    effectiveDate: 'Current',
    scope: 'Material lifecycle GHG & energy baselines',
  },
  {
    methodology: 'DEFRA',
    version: '2026 (UK DESNZ / DEFRA GHG Factors)',
    effectiveDate: 'Current',
    scope: 'Cross-checked metric waste & material factors',
  },
  {
    methodology: 'IPCC',
    version: '2006 (National GHG Inventory Guidelines)',
    effectiveDate: 'Current',
    scope: 'Waste treatment & Scope 3 accounting baseline',
  },
  {
    methodology: 'IFRS S2',
    version: 'Current (ISSB Climate-Related Disclosures)',
    effectiveDate: 'Active',
    scope: 'Governance, Risk, Metrics & Targets readiness',
  },
] as const;

export function calculateIfrsS2Readiness(params: {
  parties: ReportParties;
  summary: CalculatedReportSummary;
  eprSnapshot?: EprExposureTabSnapshot;
  hazardousEntries?: HazardousWasteEntry[];
}): IfrsS2ReadinessResult {
  const { parties, summary, eprSnapshot, hazardousEntries = [] } = params;

  // 1. Governance (25%): Parties metadata + Operations sign-off + Tier 1 audit proof
  const hasClient = parties.corporateClient.trim().length > 0;
  const hasRecycler = parties.recyclerName.trim().length > 0;
  const hasSignOff = parties.opsManager.trim().length > 0;
  const hasRef = parties.reportReference.trim().length > 0;
  const govChecks = [hasClient, hasRecycler, hasSignOff, hasRef].filter(Boolean).length;

  let governance: IfrsReadinessPillar;
  if (govChecks === 4 && summary.tier1Percentage >= 50) {
    governance = {
      key: 'governance',
      label: 'Governance',
      status: 'Complete',
      scorePercent: 25,
      detail: 'Parties, operations sign-off, reference #, and ≥50% Tier 1 custody verified.',
    };
  } else if (govChecks >= 2) {
    governance = {
      key: 'governance',
      label: 'Governance',
      status: 'Partial',
      scorePercent: 12.5,
      detail: 'Core party fields present; add Operations Manager sign-off, ref #, or Tier 1 proof to complete.',
    };
  } else {
    governance = {
      key: 'governance',
      label: 'Governance',
      status: 'Pending',
      scorePercent: 0,
      detail: 'Enter client, recycler, report reference, and Operations Manager sign-off.',
    };
  }

  // 2. Risk Management (25%): Physical disruption / sensitivity / hazardous custody tracking
  const hasDisruptions = (eprSnapshot?.disruptions.length ?? 0) > 0;
  const hasSensitivity = (eprSnapshot?.sensitivityPercent ?? 0) !== 0;
  const hasProRates =
    eprSnapshot?.streamRows.some(
      (r) => r.proRateZarPerTon > 0 || (r.actualFeeOverrideZar ?? 0) > 0
    ) ?? false;
  const hasActiveHaz = hazardousEntries.some((h) => (Number(h.quantity) || 0) > 0);
  const riskSignals = [hasDisruptions, hasSensitivity, hasProRates, hasActiveHaz].filter(
    Boolean
  ).length;

  let riskManagement: IfrsReadinessPillar;
  if (hasDisruptions && (hasProRates || hasSensitivity)) {
    riskManagement = {
      key: 'riskManagement',
      label: 'Risk Management',
      status: 'Complete',
      scorePercent: 25,
      detail: 'Physical climate/supply disruptions and EPR tariff exposure modeled.',
    };
  } else if (riskSignals >= 1) {
    riskManagement = {
      key: 'riskManagement',
      label: 'Risk Management',
      status: 'Partial',
      scorePercent: 12.5,
      detail: 'Partial risk inputs active; log physical disruption events & PRO exposure to complete.',
    };
  } else {
    riskManagement = {
      key: 'riskManagement',
      label: 'Risk Management',
      status: 'Pending',
      scorePercent: 0,
      detail: 'Log El Niño / physical disruptions or PRO exposure in EPR & Risk Exposure.',
    };
  }

  // 3. Metrics (25%): Active net metric tonnes + Scope 3 intensity + Tier 1 confidence
  const hasMetricsVolume = summary.totalNetTons > 0;
  let metrics: IfrsReadinessPillar;
  if (hasMetricsVolume && summary.tier1Percentage >= 50) {
    metrics = {
      key: 'metrics',
      label: 'Metrics',
      status: 'Complete',
      scorePercent: 25,
      detail: 'Net metric tonnes, Scope 3 intensity/t, and ≥50% Tier 1 substantiation active.',
    };
  } else if (hasMetricsVolume) {
    metrics = {
      key: 'metrics',
      label: 'Metrics',
      status: 'Partial',
      scorePercent: 12.5,
      detail: 'Volume and Scope 3 intensity calculated; attach Tier 1 weighbridge/manifest proof (≥50%).',
    };
  } else {
    metrics = {
      key: 'metrics',
      label: 'Metrics',
      status: 'Pending',
      scorePercent: 0,
      detail: 'Log or scan active material streams to populate Scope 3 & per-tonne metrics.',
    };
  }

  // 4. Targets (25%): Placed on Market (POM) & EPR Target % configured
  const pomRows =
    eprSnapshot?.streamRows.filter((r) => r.placedOnMarketTons > 0) ?? [];
  const targetRows =
    eprSnapshot?.streamRows.filter(
      (r) => r.placedOnMarketTons > 0 && r.targetPercent > 0
    ) ?? [];

  let targets: IfrsReadinessPillar;
  if (targetRows.length >= 1 && targetRows.length === pomRows.length) {
    targets = {
      key: 'targets',
      label: 'Targets',
      status: 'Complete',
      scorePercent: 25,
      detail: `POM & EPR target % tracked across ${targetRows.length} active obligation stream(s).`,
    };
  } else if (pomRows.length > 0 || targetRows.length > 0) {
    targets = {
      key: 'targets',
      label: 'Targets',
      status: 'Partial',
      scorePercent: 12.5,
      detail: 'Some POM/target inputs missing; complete Target % on all active POM streams.',
    };
  } else {
    targets = {
      key: 'targets',
      label: 'Targets',
      status: 'Pending',
      scorePercent: 0,
      detail: 'Enter Placed on Market (t) and Target (%) in EPR & Risk Exposure.',
    };
  }

  const pillars = [governance, riskManagement, metrics, targets];
  const overallPercent = Math.round(
    pillars.reduce((acc, p) => acc + p.scorePercent, 0)
  );

  const confidenceLevel: IfrsS2ReadinessResult['confidenceLevel'] =
    summary.totalNetTons <= 0
      ? 'Awaiting Data'
      : summary.tier1Percentage >= 80
      ? 'High Substantiation'
      : summary.tier1Percentage >= 40
      ? 'Moderate Substantiation'
      : 'Preliminary / Self-Reported';

  const perTonneIntensities =
    summary.totalNetTons > 0
      ? {
          co2ePerTonne: summary.totalEmissionsAvoided / summary.totalNetTons,
          kwhPerTonne: summary.totalEnergySavedKwh / summary.totalNetTons,
          litresPerTonne: summary.totalWaterSavedLitres / summary.totalNetTons,
        }
      : {
          co2ePerTonne: null,
          kwhPerTonne: null,
          litresPerTonne: null,
        };

  return {
    overallPercent,
    pillars,
    confidenceLevel,
    perTonneIntensities,
  };
}
