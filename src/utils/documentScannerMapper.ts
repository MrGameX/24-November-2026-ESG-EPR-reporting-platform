import { MaterialEntry, MaterialCategory, DocumentaryProofType } from '../types/report';
import {
  HazardousWasteEntry,
  HazardousStreamPreset,
  HazardousTreatmentRoute,
  HazardRating,
  LandfillWasteType,
  HAZARDOUS_STREAM_PRESETS,
} from '../types/hazardous';
import {
  AuditEvidenceRecord,
  ExtractedDocumentPayload,
  ExtractedLineItem,
  RECYCLABLE_CATEGORY_OPTIONS,
  HAZARDOUS_CATEGORY_OPTIONS,
  ScannedDocumentType,
} from '../types/scanner';
import { calculateItemMetrics } from './reportCalculator';
import { calculateHazardousItemMetrics } from './hazardousCalculator';

export const normalizeDocNumber = (docNo: string): string =>
  docNo.trim().replace(/\s+/g, ' ').toUpperCase();

export function mapToRecyclableCategory(
  mappedCategory: string,
  rawDescription = ''
): MaterialCategory {
  const exact = RECYCLABLE_CATEGORY_OPTIONS.find(
    (opt) => opt.toLowerCase() === mappedCategory.trim().toLowerCase()
  );
  if (exact) return exact;

  const combined = `${mappedCategory} ${rawDescription}`.toLowerCase();
  if (combined.includes('pet')) return 'PET Plastic';
  if (
    combined.includes('hdpe') ||
    combined.includes('ldpe') ||
    combined.includes('pp') ||
    combined.includes('polyolefin') ||
    combined.includes('mixed plastic') ||
    combined.includes('shrink') ||
    combined.includes('film') ||
    combined.includes('plastic')
  ) {
    return 'HDPE / LDPE / PP Plastics';
  }
  if (
    combined.includes('k4') ||
    combined.includes('cardboard') ||
    combined.includes('corrugated') ||
    combined.includes('occ') ||
    combined.includes('paper') ||
    combined.includes('office') ||
    combined.includes('hl1')
  ) {
    return 'Paper & Cardboard';
  }
  if (combined.includes('glass') || combined.includes('cullet')) return 'Glass';
  if (
    combined.includes('alum') ||
    combined.includes('can') ||
    combined.includes('ubc') ||
    combined.includes('copper') ||
    combined.includes('brass') ||
    combined.includes('non-ferrous') ||
    combined.includes('non ferrous')
  ) {
    return 'Aluminium & Non-Ferrous Metals';
  }
  if (
    combined.includes('ferrous') ||
    combined.includes('steel') ||
    combined.includes('tin') ||
    combined.includes('scrap metal') ||
    combined.includes('iron')
  ) {
    return 'Ferrous Metals (Steel/Tin)';
  }
  if (
    combined.includes('e-waste') ||
    combined.includes('ewaste') ||
    combined.includes('weee') ||
    combined.includes('electronic')
  ) {
    return 'E-Waste (WEEE)';
  }
  if (
    combined.includes('textile') ||
    combined.includes('cotton') ||
    combined.includes('fabric') ||
    combined.includes('cloth')
  ) {
    return 'Textiles & Cotton';
  }
  if (
    combined.includes('organic') ||
    combined.includes('food') ||
    combined.includes('garden') ||
    combined.includes('compost') ||
    combined.includes('gw 20')
  ) {
    return 'Organic Waste (SAWIC GW 20)';
  }
  return 'Paper & Cardboard';
}

export function mapToHazardousPreset(
  mappedCategory: string,
  rawDescription = ''
): HazardousStreamPreset {
  const exact = HAZARDOUS_CATEGORY_OPTIONS.find(
    (opt) => opt.toLowerCase() === mappedCategory.trim().toLowerCase()
  );
  if (exact) return exact;

  const combined = `${mappedCategory} ${rawDescription}`.toLowerCase();
  if (
    combined.includes('used oil') ||
    combined.includes('waste oil') ||
    combined.includes('oil') ||
    combined.includes('hydrocarbon') ||
    combined.includes('lubricant') ||
    combined.includes('diesel')
  ) {
    return 'Waste Oil & Hydrocarbons';
  }
  if (
    combined.includes('batter') ||
    combined.includes('lead-acid') ||
    combined.includes('lithium') ||
    combined.includes('e-waste') ||
    combined.includes('ewaste') ||
    combined.includes('weee')
  ) {
    return 'E-Waste / Hazardous Batteries';
  }
  if (
    combined.includes('fluorescent') ||
    combined.includes('tube') ||
    combined.includes('lamp') ||
    combined.includes('mercury') ||
    combined.includes('hid')
  ) {
    return 'Fluorescent Lamps / Mercury-Bearing';
  }
  if (
    combined.includes('sludge') ||
    combined.includes('effluent') ||
    combined.includes('filter cake') ||
    combined.includes('separator')
  ) {
    return 'Industrial Sludge';
  }
  if (
    combined.includes('rag') ||
    combined.includes('absorbent') ||
    combined.includes('spill') ||
    combined.includes('wipe')
  ) {
    return 'Oily Rags & Absorbents';
  }
  if (
    combined.includes('solvent') ||
    combined.includes('thinner') ||
    combined.includes('paint') ||
    combined.includes('chemical container') ||
    combined.includes('acid') ||
    combined.includes('alkali')
  ) {
    return 'Solvent & Chemical Containers';
  }
  if (
    combined.includes('drum') ||
    combined.includes('packaging') ||
    combined.includes('ibc') ||
    combined.includes('tote') ||
    combined.includes('container')
  ) {
    return 'Contaminated Packaging';
  }
  if (
    combined.includes('healthcare') ||
    combined.includes('medical') ||
    combined.includes('infectious') ||
    combined.includes('sharps') ||
    combined.includes('hcrw')
  ) {
    return 'Healthcare / Infectious Risk Waste';
  }
  return 'Other Controlled / Hazardous Stream';
}

export function mapToHazardousRoute(
  hazardClassOrTreatment: string | null,
  preset: HazardousStreamPreset
): HazardousTreatmentRoute {
  const txt = (hazardClassOrTreatment || '').toLowerCase();
  if (txt.includes('landfill') || txt.includes('disposal cell') || txt.includes('class a')) {
    return 'Licensed Hazardous Landfill Disposal';
  }
  if (
    txt.includes('re-refin') ||
    txt.includes('rerefin') ||
    txt.includes('solvent recovery') ||
    txt.includes('distill')
  ) {
    return 'Solvent Recovery / Re-Refining';
  }
  if (
    txt.includes('co-process') ||
    txt.includes('coprocess') ||
    txt.includes('thermal') ||
    txt.includes('kiln') ||
    txt.includes('fuel')
  ) {
    return 'Co-Processing / Alternative Fuel';
  }
  if (txt.includes('recycl') || txt.includes('recovery')) {
    return preset === 'Waste Oil & Hydrocarbons' || preset === 'Solvent & Chemical Containers'
      ? 'Solvent Recovery / Re-Refining'
      : 'Authorized Recycler / Collector';
  }
  if (
    txt.includes('neutral') ||
    txt.includes('stabiliz') ||
    txt.includes('autoclave') ||
    txt.includes('treat')
  ) {
    return 'Licensed Hazardous Treatment / Pre-Treatment';
  }

  if (preset === 'Waste Oil & Hydrocarbons') return 'Solvent Recovery / Re-Refining';
  if (preset === 'Oily Rags & Absorbents') return 'Co-Processing / Alternative Fuel';
  if (
    preset === 'E-Waste / Hazardous Batteries' ||
    preset === 'Fluorescent Lamps / Mercury-Bearing'
  ) {
    return 'Authorized Recycler / Collector';
  }
  return 'Licensed Hazardous Treatment / Pre-Treatment';
}

export function inferHazardClassificationFromScan(
  preset: HazardousStreamPreset,
  hazardClassOrTreatment: string | null,
  hasSafeDisposalProof: boolean
): { hazardRating: HazardRating; landfillType: LandfillWasteType } {
  const txt = (hazardClassOrTreatment || '').toLowerCase();

  let parsedRating: HazardRating | null = null;
  if (txt.includes('rating 1') || txt.includes('extreme')) {
    parsedRating = 'Hazard Rating 1 (Extreme Hazard)';
  } else if (txt.includes('rating 2') || txt.includes('high hazard')) {
    parsedRating = 'Hazard Rating 2 (High Hazard)';
  } else if (txt.includes('rating 3') || txt.includes('moderate')) {
    parsedRating = 'Hazard Rating 3 (Moderate Hazard)';
  } else if (txt.includes('rating 4') || txt.includes('low hazard')) {
    parsedRating = 'Hazard Rating 4 (Low Hazard)';
  }

  let parsedLandfill: LandfillWasteType | null = null;
  if (txt.includes('type 0') || txt.includes('prohibited')) {
    parsedLandfill =
      'Type 0 (Very High Hazard — Landfill Prohibited Without Treatment)';
  } else if (txt.includes('type 1') || txt.includes('class a')) {
    parsedLandfill = 'Type 1 (High Hazard — Class A Containment)';
  } else if (txt.includes('type 2') || txt.includes('class b')) {
    parsedLandfill = 'Type 2 (Moderate Hazard — Class B Containment)';
  } else if (txt.includes('type 3') || txt.includes('class c')) {
    parsedLandfill = 'Type 3 (Low Hazard — Class C Containment)';
  } else if (txt.includes('type 4') || txt.includes('class d') || txt.includes('inert')) {
    parsedLandfill = 'Type 4 (Inert — Class D Containment)';
  }

  if (!hasSafeDisposalProof) {
    return {
      hazardRating: parsedRating || 'Unverified / Pending Lab SDS & TCLP',
      landfillType: parsedLandfill || 'Not Assessed / Pending TCLP',
    };
  }

  const defaultByPreset: Record<
    HazardousStreamPreset,
    { hazardRating: HazardRating; landfillType: LandfillWasteType }
  > = {
    'Waste Oil & Hydrocarbons': {
      hazardRating: 'Hazard Rating 2 (High Hazard)',
      landfillType: 'Type 1 (High Hazard — Class A Containment)',
    },
    'Solvent & Chemical Containers': {
      hazardRating: 'Hazard Rating 2 (High Hazard)',
      landfillType: 'Type 1 (High Hazard — Class A Containment)',
    },
    'Contaminated Packaging': {
      hazardRating: 'Hazard Rating 3 (Moderate Hazard)',
      landfillType: 'Type 2 (Moderate Hazard — Class B Containment)',
    },
    'Oily Rags & Absorbents': {
      hazardRating: 'Hazard Rating 3 (Moderate Hazard)',
      landfillType: 'Type 2 (Moderate Hazard — Class B Containment)',
    },
    'E-Waste / Hazardous Batteries': {
      hazardRating: 'Hazard Rating 2 (High Hazard)',
      landfillType: 'Type 1 (High Hazard — Class A Containment)',
    },
    'Industrial Sludge': {
      hazardRating: 'Hazard Rating 2 (High Hazard)',
      landfillType: 'Type 1 (High Hazard — Class A Containment)',
    },
    'Fluorescent Lamps / Mercury-Bearing': {
      hazardRating: 'Hazard Rating 2 (High Hazard)',
      landfillType: 'Type 1 (High Hazard — Class A Containment)',
    },
    'Healthcare / Infectious Risk Waste': {
      hazardRating: 'Hazard Rating 1 (Extreme Hazard)',
      landfillType:
        'Type 0 (Very High Hazard — Landfill Prohibited Without Treatment)',
    },
    'Other Controlled / Hazardous Stream': {
      hazardRating: 'Hazard Rating 3 (Moderate Hazard)',
      landfillType: 'Type 2 (Moderate Hazard — Class B Containment)',
    },
  };

  const presetDefaults = defaultByPreset[preset];
  return {
    hazardRating: parsedRating || presetDefaults.hazardRating,
    landfillType: parsedLandfill || presetDefaults.landfillType,
  };
}

export function computeNormalizedTonnes(
  item: Pick<
    ExtractedLineItem,
    'netValue' | 'originalUnit' | 'rawDescription' | 'mappedCategory' | 'normalizedTonnes'
  >,
  forceRecalculate = false
): number {
  const net = Number(item.netValue) || 0;
  if (net <= 0) return 0;
  if (item.originalUnit === 'kg') return Number((net / 1000).toFixed(4));
  if (item.originalUnit === 'tonnes') return Number(net.toFixed(4));

  // litres
  if (!forceRecalculate && item.normalizedTonnes > 0) {
    const impliedDensity = (item.normalizedTonnes * 1000) / net;
    if (impliedDensity > 0.1 && impliedDensity < 5) {
      return Number(item.normalizedTonnes.toFixed(4));
    }
  }
  const combined = `${item.rawDescription} ${item.mappedCategory}`.toLowerCase();
  const density =
    combined.includes('oil') ||
    combined.includes('hydrocarbon') ||
    combined.includes('solvent') ||
    combined.includes('diesel') ||
    combined.includes('fuel')
      ? 0.88
      : 1.0;
  return Number(((net * density) / 1000).toFixed(4));
}

export function mapDocumentTypeToProofType(
  docType: ScannedDocumentType
): DocumentaryProofType {
  if (docType === 'WEIGHBRIDGE_TICKET') return 'Weighbridge Ticket';
  if (docType === 'SAFE_DISPOSAL_CERTIFICATE') return 'Safe Disposal Certificate [SDC]';
  return 'Recycler Manifest';
}

export function buildEntriesFromVerifiedScan(params: {
  scanId: string;
  fileName: string;
  fileSize: string;
  previewDataUrl: string;
  payload: ExtractedDocumentPayload;
}): {
  recyclableEntries: MaterialEntry[];
  hazardousEntries: HazardousWasteEntry[];
  auditRecord: AuditEvidenceRecord;
} {
  const { scanId, fileName, fileSize, previewDataUrl, payload } = params;
  const stamp = Date.now();
  const uploadTimestamp = `${payload.date} 00:00`;

  const recyclableEntries: MaterialEntry[] = [];
  const hazardousEntries: HazardousWasteEntry[] = [];
  const categories: string[] = [];
  let totalVerifiedTonnes = 0;

  if (payload.streamType === 'RECYCLABLES') {
    const proofType = mapDocumentTypeToProofType(payload.documentType);

    payload.lineItems.forEach((item, idx) => {
      const materialStream = mapToRecyclableCategory(
        item.mappedCategory,
        item.rawDescription
      );
      const normTons = computeNormalizedTonnes(item);
      totalVerifiedTonnes += normTons;
      categories.push(
        item.mappedCategory.trim()
          ? `${item.mappedCategory.trim()} -> ${materialStream}`
          : materialStream
      );

      recyclableEntries.push({
        id: `scan-rec-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        materialStream,
        grossKg: Number((normTons * 1000).toFixed(2)),
        contaminationPercent: 0,
        sourcingChannel: 'Formal Commercial Collection',
        buyBackValueZar: 0,
        documentProofType: proofType,
        documentRef: payload.documentNumber.trim(),
        fileName,
        fileSize,
        fileDataUrl: previewDataUrl,
        uploadTimestamp,
      });
    });

    const auditRecord: AuditEvidenceRecord = {
      id: `audit-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
      scanItemId: scanId,
      date: payload.date,
      documentNumber: payload.documentNumber.trim(),
      normalizedDocNumber: normalizeDocNumber(payload.documentNumber),
      documentType: payload.documentType,
      streamType: 'RECYCLABLES',
      generatorOrSite: payload.generatorOrSite.trim(),
      transporterOrFacility: payload.transporterOrFacility.trim(),
      vehicleReg: payload.vehicleReg,
      hasSafeDisposalProof: payload.hasSafeDisposalProof,
      materialCategories: Array.from(new Set(categories)),
      verifiedTonnes: Number(totalVerifiedTonnes.toFixed(4)),
      complianceStatus: 'Verified',
      linkedEntryIds: recyclableEntries.map((e) => e.id),
      sourceFileName: fileName,
      createdAt: new Date().toISOString(),
    };

    return { recyclableEntries, hazardousEntries, auditRecord };
  }

  // HAZARDOUS
  payload.lineItems.forEach((item, idx) => {
    const presetCategory = mapToHazardousPreset(
      item.mappedCategory,
      item.rawDescription
    );
    const meta = HAZARDOUS_STREAM_PRESETS[presetCategory];
    const normTons = computeNormalizedTonnes(item);
    totalVerifiedTonnes += normTons;
    categories.push(
      item.mappedCategory.trim()
        ? `${item.mappedCategory.trim()} -> ${presetCategory}`
        : presetCategory
    );

    let density = meta.defaultDensityKgPerLitre;
    if (item.originalUnit === 'litres' && item.netValue > 0 && normTons > 0) {
      const derived = (normTons * 1000) / item.netValue;
      if (derived > 0.1 && derived <= 25) {
        density = Number(derived.toFixed(3));
      }
    }

    const treatmentRoute = mapToHazardousRoute(
      item.hazardClassOrTreatment,
      presetCategory
    );

    const carrier = payload.vehicleReg
      ? `${payload.transporterOrFacility.trim() || 'Verified Carrier'} (${payload.vehicleReg})`
      : payload.transporterOrFacility.trim() ||
        (payload.hasSafeDisposalProof ? 'Verified Carrier (On Scanned Slip)' : '');

    const facilityName =
      payload.transporterOrFacility.trim() ||
      (payload.hasSafeDisposalProof
        ? payload.generatorOrSite.trim() || 'Licensed Facility (On Scanned Slip)'
        : '');

    const { hazardRating, landfillType } = inferHazardClassificationFromScan(
      presetCategory,
      item.hazardClassOrTreatment,
      payload.hasSafeDisposalProof
    );

    hazardousEntries.push({
      id: `scan-haz-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      presetCategory,
      streamDescription: item.rawDescription.trim() || item.mappedCategory.trim() || presetCategory,
      sawicCode: meta.defaultSawicCode,
      hazardRating,
      landfillType,
      quantity: Number(item.netValue) || 0,
      unit: item.originalUnit,
      densityKgPerLitre: density,
      nonRecoveredResidueKg: 0,
      treatmentRoute,
      weighbridgeTicketNo: payload.documentNumber.trim(),
      transporterRef: carrier,
      receivingFacility: facilityName,
      certificateStatus: payload.hasSafeDisposalProof
        ? payload.documentType === 'HAZARDOUS_MANIFEST'
          ? 'Hazardous Waste Manifest Logged'
          : 'Safe Disposal Certificate Issued'
        : 'Pending Verification / Not Provided',
      certificateRef: payload.hasSafeDisposalProof ? payload.documentNumber.trim() : '',
      fileName,
      fileSize,
      fileDataUrl: previewDataUrl,
      uploadTimestamp,
    });
  });

  const auditRecord: AuditEvidenceRecord = {
    id: `audit-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
    scanItemId: scanId,
    date: payload.date,
    documentNumber: payload.documentNumber.trim(),
    normalizedDocNumber: normalizeDocNumber(payload.documentNumber),
    documentType: payload.documentType,
    streamType: 'HAZARDOUS',
    generatorOrSite: payload.generatorOrSite.trim(),
    transporterOrFacility: payload.transporterOrFacility.trim(),
    vehicleReg: payload.vehicleReg,
    hasSafeDisposalProof: payload.hasSafeDisposalProof,
    materialCategories: Array.from(new Set(categories)),
    verifiedTonnes: Number(totalVerifiedTonnes.toFixed(4)),
    complianceStatus: payload.hasSafeDisposalProof ? 'Verified' : 'Pending SDC',
    linkedEntryIds: hazardousEntries.map((e) => e.id),
    sourceFileName: fileName,
    createdAt: new Date().toISOString(),
  };

  return { recyclableEntries, hazardousEntries, auditRecord };
}

export function calculateAuditRecordCo2eTonnes(
  record: AuditEvidenceRecord,
  recyclableEntries: MaterialEntry[],
  hazardousEntries: HazardousWasteEntry[]
): number {
  const linkedSet = new Set(record.linkedEntryIds);

  if (record.streamType === 'RECYCLABLES') {
    const matched = recyclableEntries.filter((e) => linkedSet.has(e.id));
    return matched.reduce((sum, entry) => sum + calculateItemMetrics(entry).emissionsAvoided, 0);
  }

  const matchedHaz = hazardousEntries.filter((e) => linkedSet.has(e.id));
  return matchedHaz.reduce(
    (sum, entry) => sum + calculateHazardousItemMetrics(entry).modeledCo2eAvoidedKg / 1000,
    0
  );
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula injection
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function buildAuditTrailCsv(
  records: AuditEvidenceRecord[],
  recyclableEntries: MaterialEntry[],
  hazardousEntries: HazardousWasteEntry[]
): string {
  const headers = [
    'Date',
    'Document #',
    'Document Type',
    'Stream',
    'Generator / Site',
    'Facility / Transporter',
    'Vehicle Reg',
    'Material Category',
    'Verified Tonnes (t)',
    'Compliance Status',
    'Calculated CO2e Impact (tCO2e)',
    'Source Slip File',
  ];

  const rows = records.map((rec) => {
    const co2e = calculateAuditRecordCo2eTonnes(
      rec,
      recyclableEntries,
      hazardousEntries
    );
    return [
      rec.date,
      rec.documentNumber,
      rec.documentType,
      rec.streamType === 'HAZARDOUS' ? 'Hazardous' : 'Recyclable',
      rec.generatorOrSite || 'Pending Verification',
      rec.transporterOrFacility || 'Pending Verification',
      rec.vehicleReg || '',
      rec.materialCategories.join(' | '),
      rec.verifiedTonnes.toFixed(4),
      rec.complianceStatus,
      co2e.toFixed(4),
      rec.sourceFileName,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}
