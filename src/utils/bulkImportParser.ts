import {
  MaterialCategory,
  MaterialEntry,
  SourcingChannel,
  DocumentaryProofType,
  OrganicSubType,
  OrganicTreatmentMethod,
} from '../types/report';
import { normalizeDocNumber } from './documentScannerMapper';
import { isValidEvidenceRef } from './reportCalculator';

export interface BulkCsvParseResult {
  entries: MaterialEntry[];
  warnings: string[];
  skippedHazardousCount: number;
  skippedInvalidCount: number;
}

const HAZARDOUS_ROW_KEYWORDS = [
  'hazardous',
  'hw 0',
  'hw0',
  'hw 18',
  'hw18',
  'hw 19',
  'hw19',
  'hw 99',
  'hw99',
  'solvent',
  'waste oil',
  'used oil',
  'engine oil',
  'motor oil',
  'lubricant',
  'hydrocarbon',
  'sludge',
  'asbestos',
  'mercury',
  'fluorescent',
  'infectious',
  'healthcare risk',
  'oily rag',
  'acid',
  'alkali',
  'chemical container',
  'pcb',
  'lead-acid',
  'lithium',
];

const clampSafeNonNegative = (raw: string | undefined, max = 1e12): number => {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9eE.+-]/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(parsed, max);
};

const clampSafePct = (raw: string | undefined, fallback: number): number => {
  if (!raw || raw.trim() === '') return fallback;
  const cleaned = raw.replace(/[^0-9eE.+-]/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return fallback;
  if (parsed <= 0) return 0;
  return Math.min(parsed, 100);
};

const resolveMaterialCategory = (
  raw: string
): {
  category?: MaterialCategory;
  organicSubType?: OrganicSubType;
  defaultContam: number;
} => {
  const s = raw.trim().toLowerCase();
  if (!s) return { defaultContam: 5 };

  if (
    s.includes('organic') ||
    s.includes('gw 20') ||
    s.includes('gw20') ||
    s.includes('food waste') ||
    s.includes('garden') ||
    s.includes('compost')
  ) {
    const organicSubType: OrganicSubType | undefined = s.includes('food')
      ? 'GW 20.02 Food Waste'
      : s.includes('garden') || s.includes('green')
      ? 'GW 20.01 Garden/Green Waste'
      : undefined;
    return {
      category: 'Organic Waste (SAWIC GW 20)',
      organicSubType,
      defaultContam: 0,
    };
  }

  if (
    s.includes('paper') ||
    s.includes('cardboard') ||
    s.includes('corrugated') ||
    s.includes('k4') ||
    s.includes('gw 50')
  ) {
    return { category: 'Paper & Cardboard', defaultContam: 5 };
  }

  if (s.includes('pet')) {
    return { category: 'PET Plastic', defaultContam: 5 };
  }

  if (
    s.includes('hdpe') ||
    s.includes('ldpe') ||
    s.includes('polyolefin') ||
    s.includes('plastic') ||
    s === 'pp' ||
    s.includes(' pp') ||
    s.includes('gw 51')
  ) {
    return { category: 'HDPE / LDPE / PP Plastics', defaultContam: 5 };
  }

  if (s.includes('glass') || s.includes('cullet') || s.includes('gw 52')) {
    return { category: 'Glass', defaultContam: 4 };
  }

  if (
    s.includes('aluminium') ||
    s.includes('aluminum') ||
    s.includes('non-ferrous') ||
    s.includes('copper') ||
    s.includes('brass')
  ) {
    return { category: 'Aluminium & Non-Ferrous Metals', defaultContam: 2.5 };
  }

  if (
    s.includes('ferrous') ||
    s.includes('steel') ||
    s.includes('tin') ||
    s.includes('iron') ||
    s.includes('metal') ||
    s.includes('gw 53')
  ) {
    return { category: 'Ferrous Metals (Steel/Tin)', defaultContam: 3.5 };
  }

  if (
    s.includes('e-waste') ||
    s.includes('ewaste') ||
    s.includes('weee') ||
    s.includes('electronic') ||
    s.includes('gw 18') ||
    s.includes('gw18')
  ) {
    return { category: 'E-Waste (WEEE)', defaultContam: 0 };
  }

  if (
    s.includes('textile') ||
    s.includes('cotton') ||
    s.includes('fabric') ||
    s.includes('gw 10') ||
    s.includes('gw10')
  ) {
    return { category: 'Textiles & Cotton', defaultContam: 5 };
  }

  return { defaultContam: 5 };
};

const resolveSourcingChannel = (raw: string | undefined): SourcingChannel => {
  const s = (raw || '').trim().toLowerCase();
  if (s.includes('informal') || s.includes('reclaimer') || s.includes('picker')) {
    return 'Informal Waste Reclaimers';
  }
  if (s.includes('smme') || s.includes('buy-back') || s.includes('buyback')) {
    return 'SMME Buy-Back Centre';
  }
  return 'Formal Commercial Collection';
};

const resolveProofType = (
  rawType: string | undefined,
  docRef: string
): DocumentaryProofType => {
  const s = (rawType || '').trim().toLowerCase();
  if (s.includes('none') || s.includes('self')) {
    return 'None / Self-Reported';
  }
  if (s.includes('sdc') || s.includes('safe disposal')) {
    return 'Safe Disposal Certificate [SDC]';
  }
  if (s.includes('manifest')) {
    return 'Recycler Manifest';
  }
  if (s.includes('weighbridge') || s.includes('ticket') || docRef.length > 0) {
    return 'Weighbridge Ticket';
  }
  return 'None / Self-Reported';
};

const splitDelimitedRow = (line: string, delimiter: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
};

export const CSV_TEMPLATE_CONTENT = [
  'Material,Gross kg,Contamination %,Sourcing Channel,Proof Type,Document Ref #,Buy-Back ZAR',
  'Paper & Cardboard,2500,5,Formal Commercial Collection,Weighbridge Ticket,,0',
  'PET Plastic,850,6,Informal Waste Reclaimers,Safe Disposal Certificate [SDC],,2100',
  'Organic Waste (SAWIC GW 20),400,0,Formal Commercial Collection,Recycler Manifest,,0',
].join('\n');

export const parseBulkMaterialCsv = (
  rawText: string,
  existingDocNumbers: string[] = []
): BulkCsvParseResult => {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const entries: MaterialEntry[] = [];
  const warnings: string[] = [];
  const seenDocs = new Set(
    existingDocNumbers.map(normalizeDocNumber).filter(Boolean)
  );
  let skippedHazardousCount = 0;
  let skippedInvalidCount = 0;

  if (lines.length === 0) {
    return {
      entries,
      warnings: ['No CSV/tabular rows found to import.'],
      skippedHazardousCount,
      skippedInvalidCount,
    };
  }

  lines.forEach((line, idx) => {
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cols = splitDelimitedRow(line, delimiter);
    const firstCol = (cols[0] || '').toLowerCase();

    // Skip header row if detected
    if (
      idx === 0 &&
      (firstCol.includes('material') ||
        firstCol.includes('stream') ||
        firstCol === 'category')
    ) {
      return;
    }

    const materialRaw = cols[0] || '';
    const lowerRow = materialRaw.toLowerCase();

    // Strict Non-Hazardous vs Hazardous Separation Guard
    if (HAZARDOUS_ROW_KEYWORDS.some((kw) => lowerRow.includes(kw))) {
      skippedHazardousCount += 1;
      warnings.push(
        `Row ${idx + 1} ("${materialRaw}") skipped: hazardous/controlled streams must be logged in the separate Hazardous Waste Add-On so diversion rates are never blended.`
      );
      return;
    }

    const resolved = resolveMaterialCategory(materialRaw);
    if (!resolved.category) {
      skippedInvalidCount += 1;
      warnings.push(
        `Row ${idx + 1} ("${materialRaw}") skipped: unrecognized non-hazardous material stream.`
      );
      return;
    }

    const grossKg = clampSafeNonNegative(cols[1]);
    const contaminationPercent = clampSafePct(cols[2], resolved.defaultContam);
    const sourcingChannel = resolveSourcingChannel(cols[3]);
    const rawDocRef = (cols[5] || '').slice(0, 120).trim();
    const normalizedRefToken = rawDocRef.toLowerCase();
    const documentRef = [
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
    ].includes(normalizedRefToken)
      ? ''
      : rawDocRef;
    const documentProofType = resolveProofType(cols[4], documentRef);
    const effectiveDocRef =
      documentProofType === 'None / Self-Reported' ? '' : documentRef;

    if (effectiveDocRef && isValidEvidenceRef(effectiveDocRef)) {
      const normDoc = normalizeDocNumber(effectiveDocRef);
      if (seenDocs.has(normDoc)) {
        skippedInvalidCount += 1;
        warnings.push(
          `Row ${idx + 1} ("${materialRaw}") skipped: Duplicate Document Ref # "${effectiveDocRef}" is already logged in this batch.`
        );
        return;
      }
      seenDocs.add(normDoc);
    }

    const buyBackValueZar = clampSafeNonNegative(cols[6]);

    const organicMethod: OrganicTreatmentMethod | undefined =
      resolved.category === 'Organic Waste (SAWIC GW 20)'
        ? 'Composting'
        : undefined;

    entries.push({
      id: `bulk-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
      materialStream: resolved.category,
      grossKg,
      contaminationPercent,
      sourcingChannel,
      buyBackValueZar,
      documentProofType,
      documentRef: effectiveDocRef,
      organicSubType: resolved.organicSubType,
      organicTreatmentMethod: organicMethod,
    });
  });

  return {
    entries,
    warnings,
    skippedHazardousCount,
    skippedInvalidCount,
  };
};
