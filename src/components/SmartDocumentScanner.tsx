import React, { useRef, useState } from 'react';
import {
  ExtractedDocumentPayload,
  ExtractedLineItem,
  ScanStreamType,
  ScannedDocumentType,
  ScannedQueueItem,
  ScanUnit,
  RECYCLABLE_CATEGORY_OPTIONS,
  HAZARDOUS_CATEGORY_OPTIONS,
} from '../types/scanner';
import {
  computeNormalizedTonnes,
  mapToHazardousPreset,
  mapToRecyclableCategory,
  normalizeDocNumber,
} from '../utils/documentScannerMapper';
import {
  Camera,
  Upload,
  FileCheck2,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Loader2,
  Trash2,
  Plus,
  ArrowRightLeft,
  ShieldAlert,
  RotateCw,
  X,
} from 'lucide-react';

interface SmartDocumentScannerProps {
  activeStreamMode: ScanStreamType;
  queue: ScannedQueueItem[];
  selectedId: string | null;
  onSelectQueueItem: (id: string | null) => void;
  onQueueChange: React.Dispatch<React.SetStateAction<ScannedQueueItem[]>>;
  confirmedDocNumbers: string[];
  autoRouteBanner: string | null;
  onDismissAutoRouteBanner: () => void;
  onAutoRouteStream: (targetStream: ScanStreamType, notice: string) => void;
  onConfirmScan: (
    queueItem: ScannedQueueItem,
    verifiedPayload: ExtractedDocumentPayload
  ) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const DOCUMENT_TYPE_LABELS: Record<ScannedDocumentType, string> = {
  WEIGHBRIDGE_TICKET: 'Weighbridge Ticket',
  HAZARDOUS_MANIFEST: 'Hazardous Waste Manifest',
  SAFE_DISPOSAL_CERTIFICATE: 'Safe Disposal Certificate (SDC)',
  COLLECTION_NOTE: 'Collection Note / Waybill',
};

const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function deriveStatusFromPayload(
  payload: ExtractedDocumentPayload,
  confirmedSet: Set<string>
): 'READY' | 'NEEDS_REVIEW' | 'DUPLICATE_BLOCKED' {
  const normDoc = normalizeDocNumber(payload.documentNumber || '');
  if (normDoc && confirmedSet.has(normDoc)) {
    return 'DUPLICATE_BLOCKED';
  }
  const hasFlaggedRow = payload.lineItems.some(
    (row) => row.confidenceFlag !== 'HIGH' || row.netValue <= 0
  );
  if (!normDoc || hasFlaggedRow || payload.lineItems.length === 0) {
    return 'NEEDS_REVIEW';
  }
  return 'READY';
}

export const SmartDocumentScanner: React.FC<SmartDocumentScannerProps> = ({
  activeStreamMode,
  queue,
  selectedId,
  onSelectQueueItem,
  onQueueChange,
  confirmedDocNumbers,
  autoRouteBanner,
  onDismissAutoRouteBanner,
  onAutoRouteStream,
  onConfirmScan,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const confirmedSet = new Set(confirmedDocNumbers.map(normalizeDocNumber));
  const selectedItem =
    queue.find((item) => item.id === selectedId) ||
    queue.find((item) => item.status !== 'CONFIRMED') ||
    queue[0] ||
    null;

  const analyzeSingleItem = async (
    id: string,
    dataUrl: string,
    mimeType: string
  ) => {
    try {
      const response = await fetch('/api/scan-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType }),
      });

      const body = await response.json();
      if (!response.ok) {
        throw new Error(body?.error || `Scan failed (${response.status})`);
      }

      const rawItems = Array.isArray(body.lineItems) ? body.lineItems : [];
      const streamType: ScanStreamType =
        body.streamType === 'HAZARDOUS' ? 'HAZARDOUS' : 'RECYCLABLES';

      const normalizedItems: ExtractedLineItem[] = rawItems.map(
        (item: Record<string, unknown>, idx: number) => {
          const unit: ScanUnit =
            item.originalUnit === 'tonnes' || item.originalUnit === 'litres'
              ? item.originalUnit
              : 'kg';
          const rawCat = String(item.mappedCategory || '');
          const rawDesc = String(item.rawDescription || '');
          const mappedCategory =
            streamType === 'RECYCLABLES'
              ? mapToRecyclableCategory(rawCat, rawDesc)
              : mapToHazardousPreset(rawCat, rawDesc);

          const netVal = Number(item.netValue) || 0;
          const grossVal =
            item.grossValue === null || item.grossValue === undefined
              ? null
              : Number(item.grossValue);
          const tareVal =
            item.tareValue === null || item.tareValue === undefined
              ? null
              : Number(item.tareValue);

          const normTonnes = computeNormalizedTonnes({
            netValue: netVal,
            originalUnit: unit,
            rawDescription: rawDesc,
            mappedCategory,
            normalizedTonnes: Number(item.normalizedTonnes) || 0,
          });

          const flag =
            item.confidenceFlag === 'MATH_MISMATCH' ||
            item.confidenceFlag === 'LOW_CLARITY'
              ? item.confidenceFlag
              : 'HIGH';

          return {
            id: `line-${id}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            rawDescription: rawDesc,
            mappedCategory,
            hazardClassOrTreatment: item.hazardClassOrTreatment
              ? String(item.hazardClassOrTreatment)
              : null,
            grossValue:
              grossVal !== null && Number.isFinite(grossVal) ? grossVal : null,
            tareValue:
              tareVal !== null && Number.isFinite(tareVal) ? tareVal : null,
            netValue: netVal,
            originalUnit: unit,
            normalizedTonnes: normTonnes,
            confidenceFlag: flag,
          };
        }
      );

      const extracted: ExtractedDocumentPayload = {
        streamType,
        documentType:
          body.documentType === 'HAZARDOUS_MANIFEST' ||
          body.documentType === 'SAFE_DISPOSAL_CERTIFICATE' ||
          body.documentType === 'COLLECTION_NOTE'
            ? body.documentType
            : 'WEIGHBRIDGE_TICKET',
        documentNumber: String(body.documentNumber || ''),
        date: String(body.date || new Date().toISOString().split('T')[0]),
        generatorOrSite: String(body.generatorOrSite || ''),
        transporterOrFacility: String(body.transporterOrFacility || ''),
        vehicleReg: body.vehicleReg ? String(body.vehicleReg) : null,
        hasSafeDisposalProof: Boolean(body.hasSafeDisposalProof),
        lineItems:
          normalizedItems.length > 0
            ? normalizedItems
            : [
                {
                  id: `line-${id}-fallback`,
                  rawDescription: '',
                  mappedCategory:
                    streamType === 'RECYCLABLES'
                      ? RECYCLABLE_CATEGORY_OPTIONS[0]
                      : HAZARDOUS_CATEGORY_OPTIONS[0],
                  hazardClassOrTreatment: null,
                  grossValue: null,
                  tareValue: null,
                  netValue: 0,
                  originalUnit: 'kg',
                  normalizedTonnes: 0,
                  confidenceFlag: 'LOW_CLARITY',
                },
              ],
      };

      const nextStatus = deriveStatusFromPayload(extracted, confirmedSet);
      let autoNotice: string | undefined;

      if (streamType !== activeStreamMode) {
        autoNotice =
          streamType === 'HAZARDOUS'
            ? 'Hazardous Waste Manifest detected — switched to Hazardous Waste mode'
            : 'Recyclables Weighbridge Slip detected — switched to General & EPR Recycling mode';
        onAutoRouteStream(streamType, autoNotice);
      }

      onQueueChange((prev) =>
        prev.map((q) =>
          q.id === id
            ? {
                ...q,
                status: nextStatus,
                extracted,
                errorMessage: undefined,
                autoSwitchedNotice: autoNotice,
              }
            : q
        )
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to analyze document image.';
      onQueueChange((prev) =>
        prev.map((q) =>
          q.id === id ? { ...q, status: 'ERROR', errorMessage: msg } : q
        )
      );
    }
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const validFiles = incoming.filter((f) =>
      ACCEPTED_MIME_TYPES.has(f.type.toLowerCase())
    );
    const rejectedCount = incoming.length - validFiles.length;
    if (rejectedCount > 0) {
      setUploadNotice(
        `${rejectedCount} file(s) skipped. Please upload JPG, PNG, or WebP slip images.`
      );
    } else {
      setUploadNotice(null);
    }

    if (validFiles.length === 0) return;

    const prepared = await Promise.all(
      validFiles.map(async (file) => {
        const dataUrl = await readFileAsDataUrl(file);
        const id = `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const normalizedMime =
          file.type.toLowerCase() === 'image/jpg'
            ? 'image/jpeg'
            : file.type.toLowerCase();
        return {
          item: {
            id,
            fileName: file.name,
            fileSize: formatFileSize(file.size),
            mimeType: normalizedMime,
            previewDataUrl: dataUrl,
            status: 'ANALYZING' as const,
            createdAt: new Date().toISOString(),
          },
          dataUrl,
          mimeType: normalizedMime,
        };
      })
    );

    onQueueChange((prev) => [...prepared.map((p) => p.item), ...prev]);
    onSelectQueueItem(prepared[0].item.id);

    await Promise.all(
      prepared.map((p) =>
        analyzeSingleItem(p.item.id, p.dataUrl, p.mimeType)
      )
    );
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.length) {
      void handleFilesSelected(e.dataTransfer.files);
    }
  };

  const updateSelectedPayload = (
    itemId: string,
    updater: (prev: ExtractedDocumentPayload) => ExtractedDocumentPayload
  ) => {
    onQueueChange((prev) =>
      prev.map((q) => {
        if (q.id !== itemId || !q.extracted) return q;
        const nextPayload = updater(q.extracted);
        const nextStatus =
          q.status === 'CONFIRMED'
            ? 'CONFIRMED'
            : deriveStatusFromPayload(nextPayload, confirmedSet);
        return { ...q, extracted: nextPayload, status: nextStatus };
      })
    );
  };

  const handleStreamOverride = (
    itemId: string,
    nextStream: ScanStreamType
  ) => {
    updateSelectedPayload(itemId, (prev) => ({
      ...prev,
      streamType: nextStream,
      lineItems: prev.lineItems.map((line) => ({
        ...line,
        mappedCategory:
          nextStream === 'RECYCLABLES'
            ? mapToRecyclableCategory(line.mappedCategory, line.rawDescription)
            : mapToHazardousPreset(line.mappedCategory, line.rawDescription),
      })),
    }));

    if (nextStream !== activeStreamMode) {
      onAutoRouteStream(
        nextStream,
        nextStream === 'HAZARDOUS'
          ? 'Hazardous Waste mode selected — synced workspace'
          : 'General & EPR Recycling mode selected — synced workspace'
      );
    }
  };

  const handleLineItemUpdate = (
    itemId: string,
    lineId: string,
    patch: Partial<ExtractedLineItem>
  ) => {
    updateSelectedPayload(itemId, (prev) => ({
      ...prev,
      lineItems: prev.lineItems.map((line) => {
        if (line.id !== lineId) return line;
        const merged: ExtractedLineItem = { ...line, ...patch };
        const hasMathInputs =
          merged.grossValue !== null && merged.tareValue !== null;
        let nextFlag = merged.confidenceFlag;

        if (hasMathInputs) {
          const expectedNet =
            (merged.grossValue as number) - (merged.tareValue as number);
          const tolerance = Math.max(0.05, Math.abs(merged.netValue) * 0.01);
          if (Math.abs(expectedNet - merged.netValue) > tolerance) {
            nextFlag = 'MATH_MISMATCH';
          } else if (nextFlag === 'MATH_MISMATCH') {
            nextFlag = 'HIGH';
          }
        }

        const shouldRecalcFromDensity =
          patch.originalUnit !== undefined ||
          patch.mappedCategory !== undefined ||
          patch.rawDescription !== undefined;

        let recalculatedTonnes = merged.normalizedTonnes;
        if (
          patch.netValue !== undefined &&
          !shouldRecalcFromDensity &&
          line.originalUnit === 'litres' &&
          line.netValue > 0 &&
          line.normalizedTonnes > 0
        ) {
          const priorDensity = (line.normalizedTonnes * 1000) / line.netValue;
          const nextNet = Number(merged.netValue) || 0;
          recalculatedTonnes =
            priorDensity > 0.1 && priorDensity < 5 && nextNet > 0
              ? Number(((nextNet * priorDensity) / 1000).toFixed(4))
              : computeNormalizedTonnes(merged, true);
        } else if (shouldRecalcFromDensity || patch.netValue !== undefined) {
          recalculatedTonnes = computeNormalizedTonnes(merged, true);
        }

        return {
          ...merged,
          confidenceFlag: nextFlag,
          normalizedTonnes: recalculatedTonnes,
        };
      }),
    }));
  };

  const handleAddLineItem = (itemId: string, streamType: ScanStreamType) => {
    updateSelectedPayload(itemId, (prev) => ({
      ...prev,
      lineItems: [
        ...prev.lineItems,
        {
          id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          rawDescription: '',
          mappedCategory:
            streamType === 'RECYCLABLES'
              ? RECYCLABLE_CATEGORY_OPTIONS[0]
              : HAZARDOUS_CATEGORY_OPTIONS[0],
          hazardClassOrTreatment: null,
          grossValue: null,
          tareValue: null,
          netValue: 0,
          originalUnit: 'kg',
          normalizedTonnes: 0,
          confidenceFlag: 'HIGH',
        },
      ],
    }));
  };

  const handleRemoveLineItem = (itemId: string, lineId: string) => {
    updateSelectedPayload(itemId, (prev) => {
      if (prev.lineItems.length <= 1) return prev;
      return {
        ...prev,
        lineItems: prev.lineItems.filter((l) => l.id !== lineId),
      };
    });
  };

  const handleRemoveQueueItem = (itemId: string) => {
    onQueueChange((prev) => prev.filter((q) => q.id !== itemId));
    if (selectedId === itemId) {
      onSelectQueueItem(null);
    }
  };

  const renderStatusTag = (item: ScannedQueueItem) => {
    if (item.status === 'ANALYZING') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
          <Loader2 className="w-3 h-3 animate-spin shrink-0" />
          <span>Analyzing...</span>
        </span>
      );
    }
    if (item.status === 'READY') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Ready to Confirm</span>
        </span>
      );
    }
    if (item.status === 'NEEDS_REVIEW') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-300 whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span>Needs Review</span>
        </span>
      );
    }
    if (item.status === 'DUPLICATE_BLOCKED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-300 whitespace-nowrap">
          <Ban className="w-3 h-3 shrink-0" />
          <span>Duplicate Blocked</span>
        </span>
      );
    }
    if (item.status === 'CONFIRMED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-900 text-white whitespace-nowrap">
          <FileCheck2 className="w-3 h-3 shrink-0" />
          <span>Logged to Report</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-300 whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0" />
        <span>Scan Error</span>
      </span>
    );
  };

  const selectedExtracted = selectedItem?.extracted;
  const selectedDocNorm = selectedExtracted
    ? normalizeDocNumber(selectedExtracted.documentNumber)
    : '';
  const isDuplicateDoc =
    Boolean(selectedDocNorm) &&
    confirmedSet.has(selectedDocNorm) &&
    selectedItem?.status !== 'CONFIRMED';

  const hasValidLineTotal =
    selectedExtracted?.lineItems.some((l) => l.netValue > 0) ?? false;

  const canConfirmSelected =
    Boolean(selectedItem) &&
    Boolean(selectedExtracted) &&
    selectedItem?.status !== 'CONFIRMED' &&
    selectedItem?.status !== 'ANALYZING' &&
    Boolean(selectedDocNorm) &&
    !isDuplicateDoc &&
    hasValidLineTotal;

  return (
    <section
      aria-label="Smart Document Scanner & Audit Evidence Queue"
      className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900">
            <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Smart Document Scanner &amp; Audit Evidence Capture</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Batch-upload weighbridge tickets, collection notes, or hazardous manifests (JPG, PNG, WebP) to extract weights, verify math, and append to your Audit Evidence Ledger.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Mobile Camera</span>
          </button>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFilesSelected(e.target.files);
              }
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Auto-Stream Routing Banner */}
      {autoRouteBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs"
        >
          <div className="flex items-center gap-2 font-semibold min-w-0">
            <ArrowRightLeft className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{autoRouteBanner}</span>
          </div>
          <button
            type="button"
            onClick={onDismissAutoRouteBanner}
            className="text-amber-800 hover:text-amber-950 p-1 rounded cursor-pointer shrink-0"
            aria-label="Dismiss routing notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          isDragOver
            ? 'border-emerald-600 bg-emerald-50/70'
            : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleFilesSelected(e.target.files);
            }
            e.target.value = '';
          }}
        />
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shadow-2xs">
            <Upload className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-slate-900">
              Scan Weighbridge Ticket / Hazardous Manifest
            </p>
            <p className="text-[11px] text-slate-500">
              Drag &amp; drop one or more slip photos here, or select files from your device (JPG, PNG, WebP)
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Select Slip Image(s)</span>
          </button>
        </div>
      </div>

      {uploadNotice && (
        <p className="text-[11px] text-amber-800 font-medium">{uploadNotice}</p>
      )}

      {/* Multi-File Thumbnail Queue */}
      {queue.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span className="font-semibold text-slate-800">
              Scanned Queue ({queue.length} document{queue.length === 1 ? '' : 's'})
            </span>
            <span className="font-mono tabular-nums text-slate-500">
              {queue.filter((q) => q.status === 'CONFIRMED').length} Confirmed ·{' '}
              {queue.filter((q) => q.status === 'READY' || q.status === 'NEEDS_REVIEW').length}{' '}
              Pending Verification
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {queue.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectQueueItem(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectQueueItem(item.id);
                    }
                  }}
                  className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <img
                    src={item.previewDataUrl}
                    alt={item.fileName}
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-slate-900 truncate">
                        {item.extracted?.documentNumber
                          ? `#${item.extracted.documentNumber}`
                          : item.fileName}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveQueueItem(item.id);
                        }}
                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer shrink-0"
                        title="Remove from scan queue"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      {renderStatusTag(item)}
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {item.fileSize}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Document Verification Card */}
      {selectedItem && (
        <div className="rounded-xl border border-slate-300 bg-slate-50/70 p-4 space-y-4">
          {selectedItem.status === 'ANALYZING' && (
            <div className="flex items-center gap-3 py-4 text-xs text-slate-700">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
              <span>
                Extracting ticket number, stream classification, gross/tare/net weights, and compliance stamps from{' '}
                <strong>{selectedItem.fileName}</strong>...
              </span>
            </div>
          )}

          {selectedItem.status === 'ERROR' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 text-xs">
              <div className="flex items-start gap-2 text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Could not extract {selectedItem.fileName}</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    {selectedItem.errorMessage || 'Please check image clarity and retry.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onQueueChange((prev) =>
                    prev.map((q) =>
                      q.id === selectedItem.id
                        ? { ...q, status: 'ANALYZING', errorMessage: undefined }
                        : q
                    )
                  );
                  void analyzeSingleItem(
                    selectedItem.id,
                    selectedItem.previewDataUrl,
                    selectedItem.mimeType
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Retry Scan</span>
              </button>
            </div>
          )}

          {selectedExtracted && selectedItem.status !== 'ANALYZING' && (
            <div className="space-y-4">
              {/* Verification Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-bold text-slate-900">
                    Verification Card
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono truncate">
                    {selectedItem.fileName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {renderStatusTag(selectedItem)}
                </div>
              </div>

              {/* Duplicate Guard Alert */}
              {isDuplicateDoc && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs"
                >
                  <Ban className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Duplicate Alert: Ticket #{selectedExtracted.documentNumber} has already been logged in this report.
                    </p>
                    <p className="text-[11px] text-rose-800 mt-0.5">
                      Automatic addition is blocked to prevent double-counting. Update the Document # if it was misread, or remove this duplicate scan.
                    </p>
                  </div>
                </div>
              )}

              {/* Hazardous SDC Missing Compliance Notice */}
              {selectedExtracted.streamType === 'HAZARDOUS' &&
                !selectedExtracted.hasSafeDisposalProof && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Note: Safe Disposal Certificate (SDC) sign-off not detected on this slip — log as{' '}
                      <strong>Pending SDC</strong>
                    </span>
                  </div>
                )}

              {/* Document Header Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Document # (Ticket / Manifest / SDC)
                  </label>
                  <input
                    type="text"
                    value={selectedExtracted.documentNumber}
                    disabled={selectedItem.status === 'CONFIRMED'}
                    onChange={(e) =>
                      updateSelectedPayload(selectedItem.id, (p) => ({
                        ...p,
                        documentNumber: e.target.value,
                      }))
                    }
                    placeholder="e.g. WB-2026-4410"
                    className={`w-full px-3 py-2 rounded-lg border font-mono text-xs bg-white focus:outline-none focus:ring-2 ${
                      !selectedDocNorm || isDuplicateDoc
                        ? 'border-rose-400 focus:ring-rose-500'
                        : 'border-slate-300 focus:ring-emerald-600'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Document Date
                  </label>
                  <input
                    type="date"
                    value={selectedExtracted.date}
                    disabled={selectedItem.status === 'CONFIRMED'}
                    onChange={(e) =>
                      updateSelectedPayload(selectedItem.id, (p) => ({
                        ...p,
                        date: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Waste Stream Routing
                  </label>
                  <select
                    value={selectedExtracted.streamType}
                    disabled={selectedItem.status === 'CONFIRMED'}
                    onChange={(e) =>
                      handleStreamOverride(
                        selectedItem.id,
                        e.target.value as ScanStreamType
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="RECYCLABLES">
                      Recyclables (General &amp; EPR)
                    </option>
                    <option value="HAZARDOUS">
                      Hazardous / Controlled Waste
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Transporter / Receiving Facility
                  </label>
                  <input
                    type="text"
                    value={selectedExtracted.transporterOrFacility}
                    disabled={selectedItem.status === 'CONFIRMED'}
                    onChange={(e) =>
                      updateSelectedPayload(selectedItem.id, (p) => ({
                        ...p,
                        transporterOrFacility: e.target.value,
                      }))
                    }
                    placeholder="Recycler or licensed facility name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Generator / Client Site
                  </label>
                  <input
                    type="text"
                    value={selectedExtracted.generatorOrSite}
                    disabled={selectedItem.status === 'CONFIRMED'}
                    onChange={(e) =>
                      updateSelectedPayload(selectedItem.id, (p) => ({
                        ...p,
                        generatorOrSite: e.target.value,
                      }))
                    }
                    placeholder="Client or generator site"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Document Type &amp; SDC Sign-Off
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedExtracted.documentType}
                      disabled={selectedItem.status === 'CONFIRMED'}
                      onChange={(e) =>
                        updateSelectedPayload(selectedItem.id, (p) => ({
                          ...p,
                          documentType: e.target.value as ScannedDocumentType,
                        }))
                      }
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {Object.entries(DOCUMENT_TYPE_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={selectedExtracted.hasSafeDisposalProof}
                    disabled={selectedItem.status === 'CONFIRMED'}
                    onChange={(e) =>
                      updateSelectedPayload(selectedItem.id, (p) => ({
                        ...p,
                        hasSafeDisposalProof: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
                  />
                  <span className="font-medium text-slate-800">
                    Safe Disposal Proof / Facility Stamp / Final Sign-off Present
                  </span>
                </label>

                {selectedExtracted.vehicleReg && (
                  <span className="text-[11px] font-mono text-slate-600">
                    Vehicle Reg: {selectedExtracted.vehicleReg}
                  </span>
                )}
              </div>

              {/* Line Items Verification List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Extracted Line Items ({selectedExtracted.lineItems.length})
                  </span>
                  {selectedItem.status !== 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAddLineItem(
                          selectedItem.id,
                          selectedExtracted.streamType
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Row</span>
                    </button>
                  )}
                </div>

                {selectedExtracted.lineItems.map((line) => {
                  const isFlagged = line.confidenceFlag !== 'HIGH';
                  const categoryOptions =
                    selectedExtracted.streamType === 'RECYCLABLES'
                      ? RECYCLABLE_CATEGORY_OPTIONS
                      : HAZARDOUS_CATEGORY_OPTIONS;

                  return (
                    <div
                      key={line.id}
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        isFlagged
                          ? 'bg-amber-50/80 border-amber-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      {isFlagged && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-950">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            <span>
                              {line.confidenceFlag === 'MATH_MISMATCH'
                                ? 'Math Mismatch: Gross − Tare does not match Net weight — verify digits'
                                : 'Low Clarity: Thermal print or handwriting uncertain — check values'}
                            </span>
                          </span>
                          {selectedItem.status !== 'CONFIRMED' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleLineItemUpdate(selectedItem.id, line.id, {
                                  confidenceFlag: 'HIGH',
                                })
                              }
                              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                            >
                              Mark Verified
                            </button>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs">
                        <div className="lg:col-span-4">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            App Material / Waste Category
                          </label>
                          <select
                            value={line.mappedCategory}
                            disabled={selectedItem.status === 'CONFIRMED'}
                            onChange={(e) =>
                              handleLineItemUpdate(selectedItem.id, line.id, {
                                mappedCategory: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                          >
                            {categoryOptions.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <span className="block text-[10px] text-slate-500 mt-0.5 truncate">
                            Slip text: {line.rawDescription || '—'}
                          </span>
                        </div>

                        <div className="lg:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            Gross
                          </label>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            disabled={selectedItem.status === 'CONFIRMED'}
                            value={line.grossValue ?? ''}
                            placeholder="—"
                            onChange={(e) =>
                              handleLineItemUpdate(selectedItem.id, line.id, {
                                grossValue:
                                  e.target.value === ''
                                    ? null
                                    : Number(e.target.value),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs"
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            Tare
                          </label>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            disabled={selectedItem.status === 'CONFIRMED'}
                            value={line.tareValue ?? ''}
                            placeholder="—"
                            onChange={(e) =>
                              handleLineItemUpdate(selectedItem.id, line.id, {
                                tareValue:
                                  e.target.value === ''
                                    ? null
                                    : Number(e.target.value),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs"
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            Net ({line.originalUnit})
                          </label>
                          <div className="flex gap-1">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              disabled={selectedItem.status === 'CONFIRMED'}
                              value={line.netValue}
                              onChange={(e) =>
                                handleLineItemUpdate(selectedItem.id, line.id, {
                                  netValue: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs font-bold"
                            />
                            <select
                              value={line.originalUnit}
                              disabled={selectedItem.status === 'CONFIRMED'}
                              onChange={(e) =>
                                handleLineItemUpdate(selectedItem.id, line.id, {
                                  originalUnit: e.target.value as ScanUnit,
                                })
                              }
                              className="px-1.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-[11px]"
                            >
                              <option value="kg">kg</option>
                              <option value="tonnes">t</option>
                              <option value="litres">L</option>
                            </select>
                          </div>
                        </div>

                        <div className="lg:col-span-2 flex items-end justify-between gap-2">
                          <div>
                            <span className="block text-[10px] font-bold text-slate-600">
                              Normalized
                            </span>
                            <span className="font-mono font-bold text-emerald-900 tabular-nums text-xs">
                              {line.normalizedTonnes.toFixed(3)} t
                            </span>
                          </div>
                          {selectedItem.status !== 'CONFIRMED' &&
                            selectedExtracted.lineItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveLineItem(selectedItem.id, line.id)
                                }
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Remove line item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <div className="text-[11px] text-slate-600 font-mono tabular-nums">
                  Total Verified Slip Mass:{' '}
                  <strong className="text-slate-900">
                    {selectedExtracted.lineItems
                      .reduce((s, l) => s + l.normalizedTonnes, 0)
                      .toFixed(3)}{' '}
                    t
                  </strong>
                </div>

                {selectedItem.status === 'CONFIRMED' ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Confirmed &amp; Added to Report</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canConfirmSelected}
                    onClick={() => onConfirmScan(selectedItem, selectedExtracted)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm &amp; Add to Report</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
