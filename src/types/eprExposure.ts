import { MaterialCategory } from './report';

export type WeatherDisruptionEventType =
  | 'Drought / Water Restrictions'
  | 'Heavy Rain / Flood Washout'
  | 'Extreme Heat / Power Outage'
  | 'Supply / Feedstock Delay';

export type DataOriginLabel =
  | 'Synced from Diversion Engine (Read-Only)'
  | 'Tab Scenario Override'
  | 'Client Input'
  | 'Editable Reference Rate'
  | 'Estimated / Needs Input'
  | 'Actual Invoice Override';

export interface EprStreamConfigRow {
  id: string;
  streamName: string;
  sawicCode: string;
  proContext: string;
  mappedMaterialCategory?: MaterialCategory; // Links read-only to General Diversion netRecycledTons
  isCustomStream: boolean;
  divertedOverrideTons: number | null; // Optional scenario override inside this tab ONLY
  placedOnMarketTons: number;
  targetPercent: number;
  proRateZarPerTon: number;
  actualFeeOverrideZar: number | null;
}

export interface CalculatedEprStreamRow {
  row: EprStreamConfigRow;
  syncedDivertedTons: number;
  effectiveDivertedTons: number;
  divertedOrigin: DataOriginLabel;
  targetTonnes: number;
  gapVsTargetTons: number;
  recoveryVsPomPercent: number | null; // null when POM === 0
  estimatedEprCostZar: number;
  costOrigin: DataOriginLabel;
  needsRateOrTarget: boolean;
  exceedsPom: boolean;
}

export interface PhysicalDisruptionEntry {
  id: string;
  location: string; // City / Province / Site or Route
  eventType: WeatherDisruptionEventType;
  period: string;
  downtimeDays: number;
  financialImpactZar: number;
  persistenceNote: string;
}

export interface EprExposureTabSnapshot {
  streamRows: EprStreamConfigRow[];
  disruptions: PhysicalDisruptionEntry[];
  sensitivityPercent: number; // -20 to +50
}

export interface EprExposureSummary {
  calculatedRows: CalculatedEprStreamRow[];
  totalPlacedOnMarketTons: number;
  totalEffectiveDivertedTons: number;
  totalSyncedEngineTons: number;
  totalTargetTonnes: number;
  totalGapVsTargetTons: number;
  overallRecoveryVsPomPercent: number | null;
  totalEstimatedEprCostZar: number;
  totalDowntimeDays: number;
  totalDisruptionCostZar: number;
  avgDisruptionCostPerDayZar: number | null;
  baseCombinedExposureZar: number;
  sensitivityDeltaZar: number;
  adjustedCombinedExposureZar: number;
  rowsNeedingRateOrTargetCount: number;
  rowsExceedingPomCount: number;
  unmappedGeneralStreams: Array<{
    category: MaterialCategory;
    sawicCode: string;
    netTons: number;
  }>;
}
