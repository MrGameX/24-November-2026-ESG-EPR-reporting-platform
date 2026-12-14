import React, { useState } from 'react';
import {
  MaterialEntry,
  ReportParties,
  MaterialCategory,
  SourcingChannel,
  DocumentaryProofType,
  OrganicSubType,
  OrganicTreatmentMethod,
  SA_CONVERSION_FACTORS,
} from '../types/report';
import {
  createBlankMaterialEntry,
  getEntryEvidenceStatus,
  isValidEvidenceRef,
} from '../utils/reportCalculator';
import { formatKgValue, formatLedgerTons } from '../utils/formatters';
import { normalizeDocNumber } from '../utils/documentScannerMapper';
import {
  CSV_TEMPLATE_CONTENT,
  parseBulkMaterialCsv,
} from '../utils/bulkImportParser';
import {
  Plus,
  Trash2,
  FileCheck2,
  AlertCircle,
  Scale,
  Sparkles,
  Upload,
  FileText,
  Paperclip,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  FolderUp,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ExternalDocRef {
  normalizedDoc: string;
  linkedEntryIds?: string[];
  label: string;
}

interface InputPanelProps {
  parties: ReportParties;
  entries: MaterialEntry[];
  onPartiesChange: (updated: Partial<ReportParties>) => void;
  onEntriesChange: (updated: MaterialEntry[]) => void;
  scannerSlot?: React.ReactNode;
  externalDocRefs?: ExternalDocRef[];
}

const MATERIAL_OPTIONS: MaterialCategory[] = [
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

const ORGANIC_SUB_TYPES: OrganicSubType[] = [
  'GW 20.01 Garden/Green Waste',
  'GW 20.02 Food Waste',
];

const ORGANIC_TREATMENT_METHODS: OrganicTreatmentMethod[] = [
  'Composting',
  'Anaerobic Digestion (Biogas)',
  'Black Soldier Fly (BSF) Beneficiation',
  'Food Redistribution',
];

const SOURCING_CHANNELS: SourcingChannel[] = [
  'Formal Commercial Collection',
  'Informal Waste Reclaimers',
  'SMME Buy-Back Centre',
];

const PROOF_TYPES: DocumentaryProofType[] = [
  'Weighbridge Ticket',
  'Safe Disposal Certificate [SDC]',
  'Recycler Manifest',
  'None / Self-Reported',
];

interface QuickMaterialPreset {
  label: string;
  materialStream: MaterialCategory;
  defaultContam: number;
}

const QUICK_MATERIAL_PRESETS: QuickMaterialPreset[] = [
  { label: 'Cardboard / Paper (GW 50)', materialStream: 'Paper & Cardboard', defaultContam: 5 },
  { label: 'PET Plastic (GW 51)', materialStream: 'PET Plastic', defaultContam: 5 },
  { label: 'HDPE / LDPE / PP (GW 51)', materialStream: 'HDPE / LDPE / PP Plastics', defaultContam: 5 },
  { label: 'Aluminium / Non-Ferrous (GW 53)', materialStream: 'Aluminium & Non-Ferrous Metals', defaultContam: 2.5 },
  { label: 'Ferrous Steel / Tin (GW 53)', materialStream: 'Ferrous Metals (Steel/Tin)', defaultContam: 3.5 },
  { label: 'Glass Cullet (GW 52)', materialStream: 'Glass', defaultContam: 4 },
  { label: 'E-Waste (WEEE)', materialStream: 'E-Waste (WEEE)', defaultContam: 0 },
  { label: 'Organic Waste (GW 20)', materialStream: 'Organic Waste (SAWIC GW 20)', defaultContam: 0 },
];

interface PendingBatchFile {
  id: string;
  fileName: string;
  fileSize: string;
  fileDataUrl?: string;
  uploadTimestamp: string;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  parties,
  entries,
  onPartiesChange,
  onEntriesChange,
  scannerSlot,
  externalDocRefs = [],
}) => {
  const [showBulkImport, setShowBulkImport] = useState<boolean>(false);
  const [bulkCsvText, setBulkCsvText] = useState<string>('');
  const [bulkImportStatus, setBulkImportStatus] = useState<{
    importedCount: number;
    warnings: string[];
  } | null>(null);
  const [pendingBatchFiles, setPendingBatchFiles] = useState<PendingBatchFile[]>([]);
  const [batchMatchNotice, setBatchMatchNotice] = useState<string | null>(null);
  const [dragOverRowId, setDragOverRowId] = useState<string | null>(null);
  const [focusedDocRowId, setFocusedDocRowId] = useState<string | null>(null);
  const [docRefDrafts, setDocRefDrafts] = useState<Record<string, string>>({});
  const [duplicateDocErrors, setDuplicateDocErrors] = useState<Record<string, string>>({});

  const findDuplicateDocMatch = (
    entryId: string,
    candidateRaw: string
  ): string | null => {
    if (!isValidEvidenceRef(candidateRaw)) return null;
    const norm = normalizeDocNumber(candidateRaw);
    if (!norm) return null;

    const siblingIdx = entries.findIndex(
      (other) =>
        other.id !== entryId &&
        other.documentProofType !== 'None / Self-Reported' &&
        isValidEvidenceRef(other.documentRef) &&
        normalizeDocNumber(other.documentRef) === norm
    );
    if (siblingIdx >= 0) {
      return `Duplicate Document # (${norm}) is already logged on row #${siblingIdx + 1}. Duplicate submissions are blocked.`;
    }

    const extMatch = externalDocRefs.find(
      (ext) =>
        ext.normalizedDoc === norm &&
        !(ext.linkedEntryIds && ext.linkedEntryIds.includes(entryId))
    );
    if (extMatch) {
      return `Duplicate Document # (${norm}) is already logged in ${extMatch.label}. Duplicate submissions are blocked.`;
    }

    return null;
  };

  const isSingleUntouchedBlankRow =
    entries.length === 1 &&
    (Number(entries[0].grossKg) || 0) === 0 &&
    !entries[0].documentRef.trim() &&
    !entries[0].fileName;

  const handleAddEntry = () => {
    onEntriesChange([...entries, createBlankMaterialEntry()]);
  };

  const handleQuickAddPreset = (preset: QuickMaterialPreset) => {
    const newEntry = createBlankMaterialEntry(
      preset.materialStream,
      preset.defaultContam
    );
    if (isSingleUntouchedBlankRow) {
      onEntriesChange([newEntry]);
    } else {
      onEntriesChange([...entries, newEntry]);
    }
  };

  const handleUpdateEntry = (id: string, updates: Partial<MaterialEntry>) => {
    const updated = entries.map((entry) =>
      entry.id === id ? { ...entry, ...updates } : entry
    );
    onEntriesChange(updated);
  };

  const handleRemoveEntry = (id: string) => {
    if (entries.length <= 1) return;
    onEntriesChange(entries.filter((entry) => entry.id !== id));
  };

  const formatFileSize = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  const attachFileToEntry = (id: string, file: File) => {
    const fileSizeFormatted = formatFileSize(file.size);
    const now = new Date();
    const timestamp = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;

    const current = entries.find((x) => x.id === id);
    const proofType =
      current?.documentProofType === 'None / Self-Reported'
        ? 'Weighbridge Ticket'
        : current?.documentProofType;

    const reader = new FileReader();
    reader.onload = () => {
      // Strictly preserve documentRef as user-entered (never auto-invent fake ticket numbers)
      handleUpdateEntry(id, {
        ...(proofType ? { documentProofType: proofType } : {}),
        fileName: file.name,
        fileSize: fileSizeFormatted,
        fileDataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        uploadTimestamp: timestamp,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    attachFileToEntry(id, file);
    e.target.value = '';
  };

  const handleRowFileDrop = (id: string, e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverRowId(null);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      attachFileToEntry(id, file);
    }
  };

  const handleRemoveFile = (id: string) => {
    handleUpdateEntry(id, {
      fileName: undefined,
      fileSize: undefined,
      fileDataUrl: undefined,
      uploadTimestamp: undefined,
    });
  };

  const handleBulkCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBulkCsvText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyBulkCsv = (mode: 'append' | 'replace') => {
    const isReplace = mode === 'replace' || isSingleUntouchedBlankRow;
    const existingDocs = [
      ...(isReplace
        ? []
        : entries
            .filter(
              (e) =>
                e.documentProofType !== 'None / Self-Reported' &&
                isValidEvidenceRef(e.documentRef)
            )
            .map((e) => normalizeDocNumber(e.documentRef))),
      ...externalDocRefs
        .filter((ext) =>
          isReplace
            ? !entries.some((e) => ext.linkedEntryIds?.includes(e.id))
            : true
        )
        .map((ext) => ext.normalizedDoc),
    ];

    const result = parseBulkMaterialCsv(bulkCsvText, existingDocs);
    if (result.entries.length > 0) {
      if (isReplace) {
        onEntriesChange(result.entries);
      } else {
        onEntriesChange([...entries, ...result.entries]);
      }
    }
    setBulkImportStatus({
      importedCount: result.entries.length,
      warnings: result.warnings,
    });
  };

  const handleDownloadCsvTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE_CONTENT], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sa_material_diversion_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBatchProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;

    const now = new Date();
    const timestamp = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;

    Promise.all(
      fileList.map(
        (file) =>
          new Promise<PendingBatchFile>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                fileName: file.name,
                fileSize: formatFileSize(file.size),
                fileDataUrl:
                  typeof reader.result === 'string' ? reader.result : undefined,
                uploadTimestamp: timestamp,
              });
            };
            reader.readAsDataURL(file);
          })
      )
    ).then((loadedFiles) => {
      let autoMatchedCount = 0;
      const unmatched: PendingBatchFile[] = [];
      const nextEntries = [...entries];

      for (const pf of loadedFiles) {
        const lowerName = pf.fileName.toLowerCase();
        const matchIdx = nextEntries.findIndex((ent) => {
          const ref = ent.documentRef.trim().toLowerCase();
          return ref.length >= 3 && lowerName.includes(ref) && !ent.fileName;
        });

        if (matchIdx >= 0) {
          const matched = nextEntries[matchIdx];
          nextEntries[matchIdx] = {
            ...matched,
            documentProofType:
              matched.documentProofType === 'None / Self-Reported'
                ? 'Weighbridge Ticket'
                : matched.documentProofType,
            fileName: pf.fileName,
            fileSize: pf.fileSize,
            fileDataUrl: pf.fileDataUrl,
            uploadTimestamp: pf.uploadTimestamp,
          };
          autoMatchedCount += 1;
        } else {
          unmatched.push(pf);
        }
      }

      if (autoMatchedCount > 0) {
        onEntriesChange(nextEntries);
      }
      if (unmatched.length > 0) {
        setPendingBatchFiles((prev) => [...prev, ...unmatched]);
      }
      setBatchMatchNotice(
        `Processed ${loadedFiles.length} file(s): ${autoMatchedCount} auto-matched by reference #, ${unmatched.length} ready to assign below.`
      );
    });

    e.target.value = '';
  };

  const handleAssignPendingFile = (pendingId: string, entryId: string) => {
    const pf = pendingBatchFiles.find((x) => x.id === pendingId);
    if (!pf || !entryId) return;
    const target = entries.find((x) => x.id === entryId);
    handleUpdateEntry(entryId, {
      documentProofType:
        target?.documentProofType === 'None / Self-Reported'
          ? 'Weighbridge Ticket'
          : target?.documentProofType,
      fileName: pf.fileName,
      fileSize: pf.fileSize,
      fileDataUrl: pf.fileDataUrl,
      uploadTimestamp: pf.uploadTimestamp,
    });
    setPendingBatchFiles((prev) => prev.filter((x) => x.id !== pendingId));
  };

  return (
    <div className="space-y-8 text-slate-800">
      
      {/* Panel Lead Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Non-Hazardous &amp; EPR Recycling Inputs
          </span>
          <span className="text-xs text-slate-500 font-mono">
            {entries.length} Stream{entries.length === 1 ? '' : 's'} Active
          </span>
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
          Enter Client Details &amp; Material Weights
        </h2>
        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
          Complete Step 1 and Step 2 below (or choose <strong>Load Demo</strong> in the top bar) to generate your live report. For hazardous or controlled streams, switch to the <strong>Hazardous Waste Portal</strong> tab above.
        </p>
      </div>

      {/* Smart Document Scanner Slot */}
      {scannerSlot}

      {/* Step 1: Parties & Reporting Period */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-sm">
            1
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Step 1 — Parties & Reporting Period
            </h3>
            <p className="text-xs text-slate-500">
              Contracting recycling business, commercial client, site, and operational sign-off
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Recycling Company Name (Your Business)
            </label>
            <input
              type="text"
              maxLength={160}
              value={parties.recyclerName}
              onChange={(e) => onPartiesChange({ recyclerName: e.target.value })}
              placeholder="Enter recycling company / contractor name"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Corporate Client / Waste Generator Name
            </label>
            <input
              type="text"
              maxLength={160}
              value={parties.corporateClient}
              onChange={(e) => onPartiesChange({ corporateClient: e.target.value })}
              placeholder="Enter corporate client / waste generator"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Site / Branch & Province
            </label>
            <input
              type="text"
              maxLength={160}
              value={parties.siteProvince}
              onChange={(e) => onPartiesChange({ siteProvince: e.target.value })}
              placeholder="Enter site address / industrial park & province"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Reporting Period
            </label>
            <input
              type="text"
              maxLength={160}
              value={parties.reportingPeriod}
              onChange={(e) => onPartiesChange({ reportingPeriod: e.target.value })}
              placeholder="e.g. Q3 2026 (Jul–Sep 2026)"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Operations Manager Name (Sign-off)
            </label>
            <input
              type="text"
              maxLength={160}
              value={parties.opsManager}
              onChange={(e) => onPartiesChange({ opsManager: e.target.value })}
              placeholder="Enter operations manager name"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Report Tracking Reference #
            </label>
            <input
              type="text"
              maxLength={120}
              value={parties.reportReference}
              onChange={(e) => onPartiesChange({ reportReference: e.target.value })}
              placeholder="Enter report reference # (e.g. RPT-2026-001)"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-xs"
            />
          </div>
        </div>
      </section>

      {/* Step 2: SAWIC / EPR Material Logs */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-sm">
              2
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 2 — SAWIC / EPR Material Logs
              </h3>
              <p className="text-xs text-slate-500">
                Quick-add presets, bulk CSV/rows import, sourcing channel & physical evidence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowBulkImport((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Bulk CSV / Rows</span>
              {showBulkImport ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold transition-all cursor-pointer">
              <FolderUp className="w-3.5 h-3.5 text-emerald-700" />
              <span>Batch Proof Files</span>
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                onChange={handleBatchProofUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleAddEntry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Material Row</span>
            </button>
          </div>
        </div>

        {/* One-Tap Common Material Presets Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              One-Tap Material Presets (Non-Hazardous Streams):
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              Starts at 0 kg &amp; unverified until ticket/file added
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_MATERIAL_PRESETS.map((preset) => (
              <button
                key={preset.materialStream}
                type="button"
                onClick={() => handleQuickAddPreset(preset)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-800 hover:text-emerald-950 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3 text-emerald-700" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Collapsible Bulk CSV / Paste Rows Importer */}
        {showBulkImport && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-slate-900 block">
                  Bulk CSV / Tabular Row Importer (Non-Hazardous Only)
                </strong>
                <span className="text-[11px] text-slate-500">
                  Columns: Material, Gross kg, Contamination %, Sourcing Channel, Proof Type, Document Ref #, Buy-Back ZAR
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Download CSV Template</span>
                </button>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Load .CSV File</span>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt"
                    onChange={handleBulkCsvFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <textarea
              rows={4}
              value={bulkCsvText}
              onChange={(e) => setBulkCsvText(e.target.value)}
              placeholder={`Material, Gross kg, Contamination %, Sourcing Channel, Proof Type, Document Ref #, Buy-Back ZAR\nPaper & Cardboard, 2500, 5, Formal Commercial Collection, Weighbridge Ticket, , 0\nPET Plastic, 850, 6, Informal Waste Reclaimers, Safe Disposal Certificate [SDC], , 2100`}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-[11px] text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500">
                Hazardous keywords are automatically blocked from dry-waste import; missing Document Ref # stays blank (Tier 2).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyBulkCsv('append')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  Append Rows
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyBulkCsv('replace')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Replace Rows
                </button>
              </div>
            </div>

            {bulkImportStatus && (
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] space-y-1">
                <div className="font-semibold text-emerald-900">
                  Imported {bulkImportStatus.importedCount} non-hazardous row(s).
                </div>
                {bulkImportStatus.warnings.length > 0 && (
                  <ul className="list-disc pl-4 text-amber-900 space-y-0.5">
                    {bulkImportStatus.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {/* Batch File Assignment Queue */}
        {(batchMatchNotice || pendingBatchFiles.length > 0) && (
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-2">
            {batchMatchNotice && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-emerald-950">{batchMatchNotice}</span>
                <button
                  type="button"
                  onClick={() => setBatchMatchNotice(null)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
            {pendingBatchFiles.map((pf) => (
              <div
                key={pf.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-emerald-200"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Paperclip className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="font-semibold text-slate-900 truncate">{pf.fileName}</span>
                  <span className="text-[10px] font-mono text-slate-500">({pf.fileSize})</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAssignPendingFile(pf.id, e.target.value);
                      }
                    }}
                    className="p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] text-slate-900 font-medium"
                  >
                    <option value="">Assign to stream row...</option>
                    {entries.map((ent, idx) => (
                      <option key={ent.id} value={ent.id}>
                        #{idx + 1} {ent.materialStream}
                        {ent.documentRef ? ` (${ent.documentRef})` : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingBatchFiles((prev) => prev.filter((x) => x.id !== pf.id))
                    }
                    className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Evidence Rule Guidance Banner */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
          <p className="leading-relaxed">
            <strong className="text-slate-900">Evidence Rule:</strong> Selecting a document proof type (Weighbridge Ticket, SDC, or Recycler Manifest) unlocks the drag-and-drop file uploader and reference field. Uploading your scan or entering a reference number marks the entry as <span className="text-emerald-700 font-semibold">Tier 1: Substantiated (Physical Evidence)</span>; missing proof stays <span className="font-semibold">Tier 2: Self-Reported</span>.
          </p>
        </div>

        {/* Dynamic Material Rows */}
        <div className="space-y-4">
          {entries.map((entry, index) => {
            const evidence = getEntryEvidenceStatus(entry);
            const factor = SA_CONVERSION_FACTORS[entry.materialStream];
            const rawGross = Number(entry.grossKg);
            const safeGross = Number.isFinite(rawGross) ? Math.min(Math.max(rawGross, 0), 1e12) : 0;
            const rawContam = Number(entry.contaminationPercent);
            const safeContam = Number.isFinite(rawContam) ? Math.min(Math.max(rawContam, 0), 100) : 0;
            const netKg = Math.max(0, safeGross - (safeGross * safeContam) / 100);
            const netTons = formatLedgerTons(netKg / 1000);
            const hasDocument = entry.documentProofType !== 'None / Self-Reported';
            const isOrganic = entry.materialStream === 'Organic Waste (SAWIC GW 20)';

            return (
              <div
                key={entry.id}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-3 relative group"
              >
                {/* Row Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="font-mono font-bold text-slate-400">#{index + 1}</span>
                    <span className="font-bold text-slate-900 break-words">{entry.materialStream}</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      ({factor.sawicCode})
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {evidence.isTier1 ? (
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <FileCheck2 className="w-3 h-3 text-emerald-700" />
                        <span>{evidence.shortLabel}</span>
                      </span>
                    ) : evidence.shortLabel === 'Tier 2: Pending Verification' ? (
                      <span className="text-[11px] font-semibold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        {evidence.shortLabel}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                        {evidence.shortLabel}
                      </span>
                    )}

                    {entries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveEntry(entry.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                        title="Remove stream row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Primary Data Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {/* Stream Select */}
                  <div className="sm:col-span-2">
                    <label className="block text-slate-500 font-medium mb-1">
                      Material Stream (SA Categories)
                    </label>
                    <select
                      value={entry.materialStream}
                      onChange={(e) => {
                        const selected = e.target.value as MaterialCategory;
                        if (selected === 'Organic Waste (SAWIC GW 20)') {
                          handleUpdateEntry(entry.id, {
                            materialStream: selected,
                            contaminationPercent: 0,
                            organicTreatmentMethod:
                              entry.organicTreatmentMethod || 'Composting',
                          });
                        } else {
                          handleUpdateEntry(entry.id, {
                            materialStream: selected,
                            organicSubType: undefined,
                            organicTreatmentMethod: undefined,
                          });
                        }
                      }}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                    >
                      {MATERIAL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Gross Weight */}
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">
                      {isOrganic ? 'Gross Weight (kg)' : 'Gross Collected (kg)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="1000000000000"
                      step="1"
                      value={entry.grossKg || ''}
                      onChange={(e) => {
                        const parsed = parseFloat(e.target.value);
                        const clamped = Number.isFinite(parsed)
                          ? Math.min(Math.max(parsed, 0), 1e12)
                          : 0;
                        handleUpdateEntry(entry.id, {
                          grossKg: clamped,
                        });
                      }}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                    />
                  </div>

                  {/* Contamination / Moisture Deduction % */}
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">
                      {isOrganic ? 'Moisture / Contam Deduction (%)' : 'Rejection / Contam (%)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={entry.contaminationPercent}
                      onChange={(e) => {
                        const parsed = parseFloat(e.target.value);
                        const clamped = Number.isFinite(parsed)
                          ? Math.min(Math.max(parsed, 0), 100)
                          : 0;
                        handleUpdateEntry(entry.id, {
                          contaminationPercent: clamped,
                        });
                      }}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                    />
                  </div>

                  {/* Calculated Net Preview */}
                  <div className="sm:col-span-2 bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-col justify-center">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">
                      {isOrganic ? 'Net Diverted Weight' : 'Calculated Net Recycled'}
                    </span>
                    <div className="text-sm font-bold font-mono text-slate-900 tabular-nums">
                      {netKg > 0 && netKg < 1000 ? (
                        <>
                          {formatKgValue(netKg)} kg{' '}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({formatLedgerTons(netKg / 1000)} tonnes)
                          </span>
                        </>
                      ) : (
                        <>
                          {netTons} tonnes{' '}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({formatKgValue(netKg)} kg)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Additive Organic Waste Sub-Type & Treatment/Diversion Method Row */}
                {isOrganic && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                    <div>
                      <label className="block text-emerald-950 font-semibold mb-1">
                        Organic Sub-Type (Optional · SAWIC GW 20)
                      </label>
                      <select
                        value={entry.organicSubType || ''}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            organicSubType: (e.target.value || undefined) as
                              | OrganicSubType
                              | undefined,
                          })
                        }
                        className="w-full p-2 bg-white border border-emerald-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                      >
                        <option value="">General Organic Waste (GW 20)</option>
                        {ORGANIC_SUB_TYPES.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-emerald-950 font-semibold mb-1">
                        Treatment / Diversion Method
                      </label>
                      <select
                        value={entry.organicTreatmentMethod || 'Composting'}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            organicTreatmentMethod: e.target
                              .value as OrganicTreatmentMethod,
                          })
                        }
                        className="w-full p-2 bg-white border border-emerald-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                      >
                        {ORGANIC_TREATMENT_METHODS.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* SA Compliance Guidance for Textiles & Cotton / E-Waste */}
                {entry.materialStream === 'Textiles & Cotton' && (
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
                    <strong>SA Textiles &amp; Cotton Scope (SAWIS GW 10 / GW 99):</strong>{' '}
                    Applies strictly to <strong>clean, dry</strong> fabric/cotton off-cuts or garments sent to a verified off-taker (e.g. rag/insulation downcycling or reuse — no active SA Section 18 EPR PRO yet). Attach a weighbridge slip/SDC from the off-taker; <strong>oil- or solvent-soaked rags must be logged in the Hazardous Waste Portal (HW 03)</strong>.
                  </div>
                )}

                {entry.materialStream === 'E-Waste (WEEE)' && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
                    <strong>SA WEEE Scope (SAWIS GW 18 · eWASA / ERA SA):</strong>{' '}
                    Logs <strong>decontaminated non-hazardous WEEE</strong> only. Whole-unit WEEE de-pollution and dismantled hazardous components (batteries, mercury lamps, CRTs) should be logged in the <strong>standalone E-Waste (WEEE) tab (GW18 / HW19) or Hazardous Waste Portal (HW 04)</strong>.
                  </div>
                )}

                {/* Sourcing & Evidence Sub-row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1 border-t border-slate-100">
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">
                      Sourcing Channel
                    </label>
                    <select
                      value={entry.sourcingChannel}
                      onChange={(e) =>
                        handleUpdateEntry(entry.id, {
                          sourcingChannel: e.target.value as SourcingChannel,
                        })
                      }
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                    >
                      {SOURCING_CHANNELS.map((ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-medium mb-1">
                      Buy-Back Paid (ZAR - Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="1000000000000"
                      step="100"
                      value={entry.buyBackValueZar || ''}
                      onChange={(e) => {
                        const parsed = parseFloat(e.target.value);
                        const clamped = Number.isFinite(parsed)
                          ? Math.min(Math.max(parsed, 0), 1e12)
                          : 0;
                        handleUpdateEntry(entry.id, {
                          buyBackValueZar: clamped,
                        });
                      }}
                      placeholder="e.g. 15000"
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-medium mb-1">
                      Documentary Proof Type
                    </label>
                    <select
                      value={entry.documentProofType}
                      onChange={(e) => {
                        const newType = e.target.value as DocumentaryProofType;
                        if (newType === 'None / Self-Reported') {
                          setDuplicateDocErrors((prev) => {
                            if (!prev[entry.id]) return prev;
                            const copy = { ...prev };
                            delete copy[entry.id];
                            return copy;
                          });
                          setDocRefDrafts((prev) => {
                            if (prev[entry.id] === undefined) return prev;
                            const copy = { ...prev };
                            delete copy[entry.id];
                            return copy;
                          });
                        }
                        handleUpdateEntry(entry.id, {
                          documentProofType: newType,
                          ...(newType === 'None / Self-Reported'
                            ? { documentRef: '', fileName: undefined, fileSize: undefined }
                            : {}),
                        });
                      }}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                    >
                      {PROOF_TYPES.map((pt) => (
                        <option key={pt} value={pt}>
                          {pt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-medium mb-1">
                      Document Reference #
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={
                        focusedDocRowId === entry.id
                          ? docRefDrafts[entry.id] ?? entry.documentRef
                          : entry.documentRef
                      }
                      disabled={!hasDocument}
                      onFocus={() => {
                        setFocusedDocRowId(entry.id);
                        setDocRefDrafts((prev) => ({
                          ...prev,
                          [entry.id]: entry.documentRef,
                        }));
                      }}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setDocRefDrafts((prev) => ({ ...prev, [entry.id]: nextVal }));
                        const dupError = findDuplicateDocMatch(entry.id, nextVal);
                        if (dupError) {
                          setDuplicateDocErrors((prev) => ({
                            ...prev,
                            [entry.id]: dupError,
                          }));
                          return;
                        }
                        setDuplicateDocErrors((prev) => {
                          if (!prev[entry.id]) return prev;
                          const copy = { ...prev };
                          delete copy[entry.id];
                          return copy;
                        });
                        handleUpdateEntry(entry.id, {
                          documentRef: nextVal,
                        });
                      }}
                      onBlur={() => {
                        setFocusedDocRowId((prev) =>
                          prev === entry.id ? null : prev
                        );
                        setDocRefDrafts((prev) => ({
                          ...prev,
                          [entry.id]: entry.documentRef,
                        }));
                      }}
                      placeholder={hasDocument ? 'Enter ticket / certificate #' : '(Self-Reported)'}
                      className={`w-full p-2 border rounded-lg font-mono text-xs transition-colors ${
                        !hasDocument
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : duplicateDocErrors[entry.id]
                          ? 'bg-rose-50 border-rose-400 text-rose-900 font-medium focus:outline-none focus:ring-1 focus:ring-rose-600'
                          : 'bg-slate-50 border-slate-300 text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600'
                      }`}
                    />
                  </div>
                </div>

                {duplicateDocErrors[entry.id] && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900 font-medium flex items-center justify-between gap-2">
                    <span>{duplicateDocErrors[entry.id]}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDuplicateDocErrors((prev) => {
                          const copy = { ...prev };
                          delete copy[entry.id];
                          return copy;
                        })
                      }
                      className="text-[10px] underline text-rose-700 hover:text-rose-900 cursor-pointer shrink-0"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* DEDICATED DRAG-AND-DROP FILE UPLOAD BOX (Rendered when document proof type is selected) */}
                {hasDocument && (
                  <div className="pt-2 border-t border-slate-100">
                    {!entry.fileName ? (
                      /* File upload trigger with drag-and-drop */
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverRowId(entry.id);
                        }}
                        onDragLeave={() => setDragOverRowId(null)}
                        onDrop={(e) => handleRowFileDrop(entry.id, e)}
                        className={`p-3 rounded-xl border border-dashed transition-colors ${
                          dragOverRowId === entry.id
                            ? 'border-emerald-600 bg-emerald-100/70'
                            : 'border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                              <Upload className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                Drag &amp; Drop or Upload Proof ({entry.documentProofType})
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Attach official weighbridge slip, manifest, or SDC scan (PDF, JPG, PNG, TIFF)
                              </p>
                            </div>
                          </div>

                          <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-[#006838] hover:bg-[#00522c] text-white rounded-lg text-xs font-bold cursor-pointer transition-all shadow-xs shrink-0 active:scale-[0.98]">
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>Browse & Upload File</span>
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                              onChange={(e) => handleFileUpload(entry.id, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      /* Attached file status card */
                      <div className="p-3 rounded-xl border border-emerald-300/90 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {entry.fileName}
                              </span>
                              {entry.fileSize && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-950 font-bold">
                                  {entry.fileSize}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Attached to Evidence Vault</span>
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {entry.uploadTimestamp ? `Uploaded: ${entry.uploadTimestamp}` : 'Physical evidence attached'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-xs">
                          <label className="text-emerald-800 hover:text-emerald-950 font-semibold underline cursor-pointer text-[11px]">
                            Replace File
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                              onChange={(e) => handleFileUpload(entry.id, e)}
                              className="hidden"
                            />
                          </label>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(entry.id)}
                            className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer text-[11px]"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Built-in South African Factor Reference Info Card */}
      <section className="bg-slate-100/70 rounded-2xl p-5 border border-slate-200 text-xs text-slate-600 space-y-2">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Scale className="w-4 h-4 text-emerald-700" />
          <span>Calibrated South African Conversion Factors (In Effect · Metric Tonnes)</span>
        </div>
        <p className="leading-relaxed">
          Physical mass totals come directly from your verified weighbridge tickets, manifests, and SDCs in <strong>1,000 kg metric tonnes</strong>. Indicative GHG, energy, water, and tree equivalents apply <strong>DFFE SA Grid Factors</strong> (2024 NGGEF: 0.960 / 2022 NGGEF: 0.931 tCO2e/MWh; DLGEF: 0.071 tCO2e/MWh) alongside metric-adjusted <strong>US EPA WARM v16</strong>, <strong>UK DESNZ/DEFRA</strong>, and <strong>IPCC 2006</strong> baselines after deducting moisture/contamination. Independent reporting aid—not affiliated with DFFE, SAWIC, DEFRA, US EPA, or any PRO.
        </p>
      </section>

    </div>
  );
};

