import { MaterialCategory } from './report';
import { HazardousStreamPreset } from './hazardous';

export type ScanStreamType = 'RECYCLABLES' | 'HAZARDOUS';

export type ScannedDocumentType =
  | 'WEIGHBRIDGE_TICKET'
  | 'HAZARDOUS_MANIFEST'
  | 'SAFE_DISPOSAL_CERTIFICATE'
  | 'COLLECTION_NOTE';

export type ExtractionConfidenceFlag =
  | 'HIGH'
  | 'LOW_CLARITY'
  | 'MATH_MISMATCH';

export type ScanUnit = 'kg' | 'tonnes' | 'litres';

export interface ExtractedLineItem {
  id: string;
  rawDescription: string;
  mappedCategory: string;
  hazardClassOrTreatment: string | null;
  grossValue: number | null;
  tareValue: number | null;
  netValue: number;
  originalUnit: ScanUnit;
  normalizedTonnes: number;
  confidenceFlag: ExtractionConfidenceFlag;
}

export interface ExtractedDocumentPayload {
  streamType: ScanStreamType;
  documentType: ScannedDocumentType;
  documentNumber: string;
  date: string;
  generatorOrSite: string;
  transporterOrFacility: string;
  vehicleReg: string | null;
  hasSafeDisposalProof: boolean;
  lineItems: ExtractedLineItem[];
}

export type ScanQueueStatus =
  | 'ANALYZING'
  | 'READY'
  | 'NEEDS_REVIEW'
  | 'DUPLICATE_BLOCKED'
  | 'CONFIRMED'
  | 'ERROR';

export interface ScannedQueueItem {
  id: string;
  fileName: string;
  fileSize: string;
  mimeType: string;
  previewDataUrl: string;
  status: ScanQueueStatus;
  errorMessage?: string;
  extracted?: ExtractedDocumentPayload;
  autoSwitchedNotice?: string;
  createdAt: string;
}

export interface AuditEvidenceRecord {
  id: string;
  scanItemId: string;
  date: string;
  documentNumber: string;
  normalizedDocNumber: string;
  documentType: ScannedDocumentType;
  streamType: ScanStreamType;
  generatorOrSite: string;
  transporterOrFacility: string;
  vehicleReg: string | null;
  hasSafeDisposalProof: boolean;
  materialCategories: string[];
  verifiedTonnes: number;
  complianceStatus: 'Verified' | 'Pending SDC';
  linkedEntryIds: string[];
  sourceFileName: string;
  createdAt: string;
}

export const RECYCLABLE_CATEGORY_OPTIONS: MaterialCategory[] = [
  'Paper & Cardboard',
  'PET Plastic',
  'HDPE / LDPE / PP Plastics',
  'Glass',
  'Aluminium & Non-Ferrous Metals',
  'Ferrous Metals (Steel/Tin)',
  'E-Waste (WEEE)',
  'Textiles & Cotton',
  'Organic Waste (SAWIC GW 20)',
];

export const HAZARDOUS_CATEGORY_OPTIONS: HazardousStreamPreset[] = [
  'Waste Oil & Hydrocarbons',
  'E-Waste / Hazardous Batteries',
  'Fluorescent Lamps / Mercury-Bearing',
  'Industrial Sludge',
  'Oily Rags & Absorbents',
  'Contaminated Packaging',
  'Solvent & Chemical Containers',
  'Healthcare / Infectious Risk Waste',
  'Other Controlled / Hazardous Stream',
];
