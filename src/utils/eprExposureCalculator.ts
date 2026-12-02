import { MaterialCategory, MaterialEntry, SA_CONVERSION_FACTORS } from '../types/report';
import { calculateItemMetrics } from './reportCalculator';
import {
  CalculatedEprStreamRow,
  EprExposureSummary,
  EprExposureTabSnapshot,
  EprStreamConfigRow,
  PhysicalDisruptionEntry,
  WeatherDisruptionEventType,
} from '../types/eprExposure';

export const WEATHER_DISRUPTION_EVENTS: WeatherDisruptionEventType[] = [
  'Drought / Water Restrictions',
  'Heavy Rain / Flood Washout',
  'Extreme Heat / Power Outage',
  'Supply / Feedstock Delay',
];

const DEFAULT_EPR_STREAM_TEMPLATES: Array<{
  id: string;
  streamName: string;
  sawicCode: string;
  proContext: string;
  mappedMaterialCategory: MaterialCategory;
}> = [
  {
    id: 'epr-paper',
    streamName: 'Paper & Cardboard',
    sawicCode: 'GW 50',
    proContext: 'Fibre Circle (Indicative Ref.)',
    mappedMaterialCategory: 'Paper & Cardboard',
  },
  {
    id: 'epr-pet',
    streamName: 'PET Plastic',
    sawicCode: 'GW 51 (PET)',
    proContext: 'PETCO (Indicative Ref.)',
    mappedMaterialCategory: 'PET Plastic',
  },
  {
    id: 'epr-polyolefins',
    streamName: 'Polyolefins (HDPE / LDPE / PP)',
    sawicCode: 'GW 51 (Poly)',
    proContext: 'Polyco (Indicative Ref.)',
    mappedMaterialCategory: 'HDPE / LDPE / PP Plastics',
  },
  {
    id: 'epr-glass',
    streamName: 'Glass',
    sawicCode: 'GW 52',
    proContext: 'TGRC (Indicative Ref.)',
    mappedMaterialCategory: 'Glass',
  },
  {
    id: 'epr-alu',
    streamName: 'Aluminium & Non-Ferrous Metals',
    sawicCode: 'GW 53 (Non-Ferrous)',
    proContext: 'MetPac-SA (Indicative Ref.)',
    mappedMaterialCategory: 'Aluminium & Non-Ferrous Metals',
  },
  {
    id: 'epr-ferrous',
    streamName: 'Ferrous Metals (Steel/Tin)',
    sawicCode: 'GW 53 (Ferrous)',
    proContext: 'MetPac-SA (Indicative Ref.)',
    mappedMaterialCategory: 'Ferrous Metals (Steel/Tin)',
  },
  {
    id: 'epr-weee',
    streamName: 'E-Waste (Decontaminated WEEE)',
    sawicCode: 'GW 18',
    proContext: 'eWASA / ERA SA (Indicative Ref.)',
    mappedMaterialCategory: 'E-Waste (WEEE)',
  },
];

export const createEmptyEprExposureSnapshot = (): EprExposureTabSnapshot => ({
  streamRows: DEFAULT_EPR_STREAM_TEMPLATES.map((tpl) => ({
    ...tpl,
    isCustomStream: false,
    divertedOverrideTons: null,
    placedOnMarketTons: 0,
    targetPercent: 0,
    proRateZarPerTon: 0,
    actualFeeOverrideZar: null,
  })),
  disruptions: [],
  sensitivityPercent: 0,
});

export const createBlankCustomEprRow = (
  streamName = 'Custom / Other Packaging Stream',
  sawicCode = 'GW 99',
  proContext = 'Custom / Verify PRO Schedule',
  mappedMaterialCategory?: MaterialCategory
): EprStreamConfigRow => ({
  id: `epr-custom-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
  streamName,
  sawicCode,
  proContext,
  mappedMaterialCategory,
  isCustomStream: true,
  divertedOverrideTons: null,
  placedOnMarketTons: 0,
  targetPercent: 0,
  proRateZarPerTon: 0,
  actualFeeOverrideZar: null,
});

export const createBlankDisruptionRow = (): PhysicalDisruptionEntry => ({
  id: `disrupt-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
  location: '',
  eventType: 'Heavy Rain / Flood Washout',
  period: '',
  downtimeDays: 0,
  financialImpactZar: 0,
  persistenceNote: '',
});

/**
 * Sample South African Demo Data (strictly illustrative planning figures —
 * users must verify actual PRO schedules/invoices and site financial records).
 */
export const createSampleSaEprSnapshot = (): EprExposureTabSnapshot => ({
  streamRows: [
    {
      id: 'epr-paper',
      streamName: 'Paper & Cardboard',
      sawicCode: 'GW 50',
      proContext: 'Fibre Circle (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'Paper & Cardboard',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 55,
      targetPercent: 68,
      proRateZarPerTon: 295,
      actualFeeOverrideZar: null,
    },
    {
      id: 'epr-pet',
      streamName: 'PET Plastic',
      sawicCode: 'GW 51 (PET)',
      proContext: 'PETCO (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'PET Plastic',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 28,
      targetPercent: 58,
      proRateZarPerTon: 1450,
      actualFeeOverrideZar: null,
    },
    {
      id: 'epr-polyolefins',
      streamName: 'Polyolefins (HDPE / LDPE / PP)',
      sawicCode: 'GW 51 (Poly)',
      proContext: 'Polyco (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'HDPE / LDPE / PP Plastics',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 22,
      targetPercent: 52,
      proRateZarPerTon: 980,
      actualFeeOverrideZar: null,
    },
    {
      id: 'epr-glass',
      streamName: 'Glass',
      sawicCode: 'GW 52',
      proContext: 'TGRC (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'Glass',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 32,
      targetPercent: 60,
      proRateZarPerTon: 240,
      actualFeeOverrideZar: null,
    },
    {
      id: 'epr-alu',
      streamName: 'Aluminium & Non-Ferrous Metals',
      sawicCode: 'GW 53 (Non-Ferrous)',
      proContext: 'MetPac-SA (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'Aluminium & Non-Ferrous Metals',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 6.5,
      targetPercent: 65,
      proRateZarPerTon: 820,
      actualFeeOverrideZar: null,
    },
    {
      id: 'epr-ferrous',
      streamName: 'Ferrous Metals (Steel/Tin)',
      sawicCode: 'GW 53 (Ferrous)',
      proContext: 'MetPac-SA (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'Ferrous Metals (Steel/Tin)',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 24,
      targetPercent: 55,
      proRateZarPerTon: 390,
      actualFeeOverrideZar: null,
    },
    {
      id: 'epr-weee',
      streamName: 'E-Waste (Decontaminated WEEE)',
      sawicCode: 'GW 18',
      proContext: 'eWASA / ERA SA (Illustrative Demo Ref.)',
      mappedMaterialCategory: 'E-Waste (WEEE)',
      isCustomStream: false,
      divertedOverrideTons: null,
      placedOnMarketTons: 1.5,
      targetPercent: 35,
      proRateZarPerTon: 2100,
      actualFeeOverrideZar: null,
    },
  ],
  disruptions: [
    {
      id: 'disrupt-demo-1',
      location: 'Durban South Basin / N3 Corridor, KwaZulu-Natal',
      eventType: 'Heavy Rain / Flood Washout',
      period: 'Apr 2026 (14–18 Apr)',
      downtimeDays: 4,
      financialImpactZar: 48500,
      persistenceNote:
        'Stormwater flooding damaged access culverts and soaked unbaled K4 cardboard; 2-week hauling backlog and wet-bale rejection surcharges persisted.',
    },
    {
      id: 'disrupt-demo-2',
      location: 'Nelson Mandela Bay / Kariega Depot, Eastern Cape',
      eventType: 'Drought / Water Restrictions',
      period: 'Feb–Mar 2026',
      downtimeDays: 3,
      financialImpactZar: 31200,
      persistenceNote:
        'Municipal pressure throttling forced tankered wash-water deliveries for HDPE/PET flake pre-rinsing, slowing shift throughput by 18%.',
    },
    {
      id: 'disrupt-demo-3',
      location: 'Rosslyn Industrial Hub, Pretoria, Gauteng',
      eventType: 'Extreme Heat / Power Outage',
      period: 'Jan 2026',
      downtimeDays: 2.5,
      financialImpactZar: 27800,
      persistenceNote:
        'Sustained 37°C heatwave tripped substation feeders; emergency diesel generator hire required to clear PET baler backlog.',
    },
  ],
  sensitivityPercent: 10,
});

const sanitizeNonNegative = (val: unknown, max = 1e11): number => {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(num, max);
};

const clampPercent = (val: unknown, min = 0, max = 100): number => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.min(Math.max(num, min), max);
};

/**
 * Pure read-only aggregation of General & EPR Recycling entries by MaterialCategory.
 * Uses the exact canonical calculateItemMetrics() without mutating source entries.
 */
export const aggregateSyncedDiversionByCategory = (
  entries: MaterialEntry[]
): Record<MaterialCategory, number> => {
  const totals: Record<MaterialCategory, number> = {
    'Paper & Cardboard': 0,
    'PET Plastic': 0,
    'HDPE / LDPE / PP Plastics': 0,
    Glass: 0,
    'Aluminium & Non-Ferrous Metals': 0,
    'Ferrous Metals (Steel/Tin)': 0,
    'E-Waste (WEEE)': 0,
    'Textiles & Cotton': 0,
    'Organic Waste (SAWIC GW 20)': 0,
  };

  for (const entry of entries) {
    const m = calculateItemMetrics(entry);
    totals[entry.materialStream] =
      (totals[entry.materialStream] || 0) + m.netRecycledTons;
  }

  return totals;
};

export const calculateEprExposureSummary = (
  snapshot: EprExposureTabSnapshot,
  readOnlyDiversionEntries: MaterialEntry[]
): EprExposureSummary => {
  const syncedByCategory = aggregateSyncedDiversionByCategory(readOnlyDiversionEntries);

  const mappedCategoriesInRows = new Set<MaterialCategory>();

  const calculatedRows: CalculatedEprStreamRow[] = snapshot.streamRows.map((row) => {
    if (row.mappedMaterialCategory) {
      mappedCategoriesInRows.add(row.mappedMaterialCategory);
    }

    const syncedDivertedTons = row.mappedMaterialCategory
      ? syncedByCategory[row.mappedMaterialCategory] || 0
      : 0;

    const hasOverride =
      row.divertedOverrideTons !== null &&
      row.divertedOverrideTons !== undefined &&
      Number.isFinite(Number(row.divertedOverrideTons)) &&
      Number(row.divertedOverrideTons) >= 0;

    const effectiveDivertedTons = hasOverride
      ? sanitizeNonNegative(row.divertedOverrideTons)
      : syncedDivertedTons;

    const divertedOrigin = hasOverride
      ? 'Tab Scenario Override'
      : row.mappedMaterialCategory
      ? 'Synced from Diversion Engine (Read-Only)'
      : 'Client Input';

    const pom = sanitizeNonNegative(row.placedOnMarketTons);
    const targetPct = clampPercent(row.targetPercent, 0, 100);
    const proRate = sanitizeNonNegative(row.proRateZarPerTon);

    const targetTonnes = pom * (targetPct / 100);
    const gapVsTargetTons = effectiveDivertedTons - targetTonnes;
    const recoveryVsPomPercent =
      pom > 0 ? (effectiveDivertedTons / pom) * 100 : null;

    const hasFeeOverride =
      row.actualFeeOverrideZar !== null &&
      row.actualFeeOverrideZar !== undefined &&
      Number.isFinite(Number(row.actualFeeOverrideZar)) &&
      Number(row.actualFeeOverrideZar) >= 0;

    const estimatedEprCostZar = hasFeeOverride
      ? sanitizeNonNegative(row.actualFeeOverrideZar)
      : pom * proRate;

    const costOrigin = hasFeeOverride
      ? 'Actual Invoice Override'
      : proRate > 0
      ? 'Editable Reference Rate'
      : 'Estimated / Needs Input';

    const needsRateOrTarget =
      (pom > 0 || effectiveDivertedTons > 0) &&
      (targetPct <= 0 || (proRate <= 0 && !hasFeeOverride));

    const exceedsPom = pom > 0 && effectiveDivertedTons > pom;

    return {
      row,
      syncedDivertedTons,
      effectiveDivertedTons,
      divertedOrigin,
      targetTonnes,
      gapVsTargetTons,
      recoveryVsPomPercent,
      estimatedEprCostZar,
      costOrigin,
      needsRateOrTarget,
      exceedsPom,
    };
  });

  const totalPlacedOnMarketTons = calculatedRows.reduce(
    (sum, r) => sum + sanitizeNonNegative(r.row.placedOnMarketTons),
    0
  );
  const totalEffectiveDivertedTons = calculatedRows.reduce(
    (sum, r) => sum + r.effectiveDivertedTons,
    0
  );
  const totalSyncedEngineTons = Object.values(syncedByCategory).reduce(
    (sum, v) => sum + v,
    0
  );
  const totalTargetTonnes = calculatedRows.reduce(
    (sum, r) => sum + r.targetTonnes,
    0
  );
  const totalGapVsTargetTons = totalEffectiveDivertedTons - totalTargetTonnes;
  const overallRecoveryVsPomPercent =
    totalPlacedOnMarketTons > 0
      ? (totalEffectiveDivertedTons / totalPlacedOnMarketTons) * 100
      : null;
  const totalEstimatedEprCostZar = calculatedRows.reduce(
    (sum, r) => sum + r.estimatedEprCostZar,
    0
  );

  const totalDowntimeDays = snapshot.disruptions.reduce(
    (sum, d) => sum + sanitizeNonNegative(d.downtimeDays, 36500),
    0
  );
  const totalDisruptionCostZar = snapshot.disruptions.reduce(
    (sum, d) => sum + sanitizeNonNegative(d.financialImpactZar),
    0
  );
  const avgDisruptionCostPerDayZar =
    totalDowntimeDays > 0 ? totalDisruptionCostZar / totalDowntimeDays : null;

  const baseCombinedExposureZar =
    totalEstimatedEprCostZar + totalDisruptionCostZar;

  const safeSensitivity = clampPercent(snapshot.sensitivityPercent, -20, 50);
  const sensitivityDeltaZar =
    baseCombinedExposureZar * (safeSensitivity / 100);
  const adjustedCombinedExposureZar = Math.max(
    0,
    baseCombinedExposureZar + sensitivityDeltaZar
  );

  const rowsNeedingRateOrTargetCount = calculatedRows.filter(
    (r) => r.needsRateOrTarget
  ).length;
  const rowsExceedingPomCount = calculatedRows.filter(
    (r) => r.exceedsPom
  ).length;

  const unmappedGeneralStreams = (
    Object.keys(syncedByCategory) as MaterialCategory[]
  )
    .filter((cat) => !mappedCategoriesInRows.has(cat) && syncedByCategory[cat] > 0)
    .map((cat) => ({
      category: cat,
      sawicCode: SA_CONVERSION_FACTORS[cat].sawicCode,
      netTons: syncedByCategory[cat],
    }));

  return {
    calculatedRows,
    totalPlacedOnMarketTons,
    totalEffectiveDivertedTons,
    totalSyncedEngineTons,
    totalTargetTonnes,
    totalGapVsTargetTons,
    overallRecoveryVsPomPercent,
    totalEstimatedEprCostZar,
    totalDowntimeDays,
    totalDisruptionCostZar,
    avgDisruptionCostPerDayZar,
    baseCombinedExposureZar,
    sensitivityDeltaZar,
    adjustedCombinedExposureZar,
    rowsNeedingRateOrTargetCount,
    rowsExceedingPomCount,
    unmappedGeneralStreams,
  };
};

const MATCH_MATERIAL_ALIASES: Array<{ keywords: string[]; rowId: string }> = [
  { keywords: ['paper', 'cardboard', 'k4', 'gw 50', 'fibre'], rowId: 'epr-paper' },
  { keywords: ['pet', 'petco'], rowId: 'epr-pet' },
  {
    keywords: ['poly', 'hdpe', 'ldpe', 'pp', 'polyco'],
    rowId: 'epr-polyolefins',
  },
  { keywords: ['glass', 'cullet', 'gw 52', 'tgrc'], rowId: 'epr-glass' },
  {
    keywords: ['alum', 'non-ferrous', 'non ferrous'],
    rowId: 'epr-alu',
  },
  { keywords: ['ferrous', 'steel', 'tin', 'metpac'], rowId: 'epr-ferrous' },
  { keywords: ['weee', 'e-waste', 'ewaste', 'gw 18', 'ewasa'], rowId: 'epr-weee' },
];

export const EPR_CSV_TEMPLATE = [
  'Stream, Placed on Market (t), Target (%), PRO Rate (R/t), Actual Fee Override (ZAR)',
  'Paper & Cardboard, 55, 68, 295, ',
  'PET Plastic, 28, 58, 1450, ',
  'Polyolefins (HDPE / LDPE / PP), 22, 52, 980, ',
  'Glass, 32, 60, 240, ',
  'Aluminium & Non-Ferrous Metals, 6.5, 65, 820, ',
  'Ferrous Metals (Steel/Tin), 24, 55, 390, ',
  'E-Waste (Decontaminated WEEE), 1.5, 35, 2100, ',
].join('\n');

export const parseEprRatesAndPomImport = (
  rawText: string,
  currentRows: EprStreamConfigRow[]
): {
  nextRows: EprStreamConfigRow[];
  updatedCount: number;
  addedCustomCount: number;
  warnings: string[];
} => {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      nextRows: currentRows,
      updatedCount: 0,
      addedCustomCount: 0,
      warnings: ['Paste CSV/TSV rows or JSON data before importing.'],
    };
  }

  const warnings: string[] = [];
  const workingRows = currentRows.map((r) => ({ ...r }));
  let updatedCount = 0;
  let addedCustomCount = 0;

  const applyRecord = (
    nameRaw: string,
    pomVal: unknown,
    targetVal: unknown,
    rateVal: unknown,
    overrideVal: unknown,
    rowIndexLabel: string
  ) => {
    const cleanName = String(nameRaw || '').trim();
    if (!cleanName) {
      warnings.push(`${rowIndexLabel}: Missing stream name — skipped.`);
      return;
    }

    const pom = Number(pomVal);
    const target = Number(targetVal);
    const rate = Number(rateVal);
    const hasOverride =
      overrideVal !== undefined &&
      overrideVal !== null &&
      String(overrideVal).trim() !== '';
    const overrideNum = hasOverride ? Number(overrideVal) : null;

    if (
      (pomVal !== '' && pomVal !== undefined && !Number.isFinite(pom)) ||
      (targetVal !== '' && targetVal !== undefined && !Number.isFinite(target)) ||
      (rateVal !== '' && rateVal !== undefined && !Number.isFinite(rate)) ||
      (hasOverride && !Number.isFinite(overrideNum))
    ) {
      warnings.push(
        `${rowIndexLabel} ("${cleanName}"): Contains non-numeric values — skipped.`
      );
      return;
    }

    const safePom = sanitizeNonNegative(pomVal);
    const safeTarget = clampPercent(targetVal, 0, 100);
    const safeRate = sanitizeNonNegative(rateVal);
    const safeOverride =
      overrideNum !== null && Number.isFinite(overrideNum) && overrideNum >= 0
        ? sanitizeNonNegative(overrideNum)
        : null;

    const lower = cleanName.toLowerCase();
    let matchIdx = workingRows.findIndex(
      (r) =>
        r.streamName.toLowerCase() === lower || r.sawicCode.toLowerCase() === lower
    );

    if (matchIdx < 0) {
      const alias = MATCH_MATERIAL_ALIASES.find((a) =>
        a.keywords.some((kw) => lower.includes(kw))
      );
      if (alias) {
        matchIdx = workingRows.findIndex((r) => r.id === alias.rowId);
      }
    }

    if (matchIdx >= 0) {
      workingRows[matchIdx] = {
        ...workingRows[matchIdx],
        placedOnMarketTons: safePom,
        targetPercent: safeTarget,
        proRateZarPerTon: safeRate,
        actualFeeOverrideZar: safeOverride,
      };
      updatedCount += 1;
    } else {
      const custom = createBlankCustomEprRow(cleanName, 'GW 99', 'Imported Custom Stream');
      custom.placedOnMarketTons = safePom;
      custom.targetPercent = safeTarget;
      custom.proRateZarPerTon = safeRate;
      custom.actualFeeOverrideZar = safeOverride;
      workingRows.push(custom);
      addedCustomCount += 1;
    }
  };

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list: unknown[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.streamRows)
        ? parsed.streamRows
        : Array.isArray(parsed?.streams)
        ? parsed.streams
        : [];

      if (list.length === 0) {
        return {
          nextRows: currentRows,
          updatedCount: 0,
          addedCustomCount: 0,
          warnings: [
            'JSON parsed, but no array of streams was found. Expected an array or { "streamRows": [...] }.',
          ],
        };
      }

      list.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          warnings.push(`JSON item #${idx + 1}: Not an object — skipped.`);
          return;
        }
        const rec = item as Record<string, unknown>;
        const name =
          rec.streamName ?? rec.stream ?? rec.material ?? rec.name ?? '';
        const pom =
          rec.placedOnMarketTons ?? rec.placedOnMarket ?? rec.pom ?? 0;
        const target = rec.targetPercent ?? rec.target ?? 0;
        const rate = rec.proRateZarPerTon ?? rec.proRate ?? rec.rate ?? 0;
        const override =
          rec.actualFeeOverrideZar ?? rec.actualFeeOverride ?? null;
        applyRecord(String(name), pom, target, rate, override, `JSON #${idx + 1}`);
      });

      return {
        nextRows: workingRows,
        updatedCount,
        addedCustomCount,
        warnings,
      };
    } catch {
      return {
        nextRows: currentRows,
        updatedCount: 0,
        addedCustomCount: 0,
        warnings: [
          'Invalid JSON syntax. Fix brackets/quotes or switch to CSV format.',
        ],
      };
    }
  }

  // CSV / TSV parsing
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  lines.forEach((line, idx) => {
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^["']|["']$/g, ''));

    // Skip header row if first row looks like column titles
    if (
      idx === 0 &&
      /stream|material/i.test(cols[0] || '') &&
      (/pom|placed|target|rate/i.test(cols[1] || '') ||
        /target|rate/i.test(cols[2] || ''))
    ) {
      return;
    }

    if (cols.length < 4) {
      warnings.push(
        `Line ${idx + 1}: Expected at least 4 columns (Stream, Placed on Market t, Target %, PRO Rate R/t) — skipped.`
      );
      return;
    }

    applyRecord(
      cols[0],
      cols[1],
      cols[2],
      cols[3],
      cols[4],
      `Line ${idx + 1}`
    );
  });

  return {
    nextRows: workingRows,
    updatedCount,
    addedCustomCount,
    warnings,
  };
};
