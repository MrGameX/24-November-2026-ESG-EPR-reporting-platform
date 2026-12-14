import React, { useState, useEffect } from 'react';
import { PilotBanner } from './components/PilotBanner';
import { InputPanel } from './components/InputPanel';
import { ReportPreview } from './components/ReportPreview';
import { SharePdfModal } from './components/SharePdfModal';
import { FaqMethodologySection } from './components/FaqMethodologySection';
import { HazardousPortal } from './components/HazardousPortal';
import { WeeePortal } from './components/WeeePortal';
import { SmartDocumentScanner } from './components/SmartDocumentScanner';
import { AuditEvidenceLedger } from './components/AuditEvidenceLedger';
import { EprRiskExposurePortal } from './components/EprRiskExposurePortal';
import { ReportParties, MaterialEntry } from './types/report';
import { HazardousWasteEntry } from './types/hazardous';
import { WeeeBatchEntry, WeeeSizePomRow } from './types/weee';
import { EprExposureTabSnapshot } from './types/eprExposure';
import {
  calculateEprExposureSummary,
  createEmptyEprExposureSnapshot,
  createSampleSaEprSnapshot,
} from './utils/eprExposureCalculator';
import {
  calculateWeeeSummary,
  createBlankWeeeBatchEntry,
  createDefaultWeeeSizePomRows,
  createSampleWeeeDemoData,
} from './utils/weeeCalculator';
import {
  AuditEvidenceRecord,
  ExtractedDocumentPayload,
  ScannedQueueItem,
  ScanStreamType,
} from './types/scanner';
import {
  buildEntriesFromVerifiedScan,
  normalizeDocNumber,
} from './utils/documentScannerMapper';
import {
  SAMPLE_PARTIES,
  SAMPLE_ENTRIES,
  EMPTY_PARTIES,
  SMALL_CLIENT_PARTIES,
  SMALL_CLIENT_ENTRIES,
  BENCHMARK_1000T_PARTIES,
  BENCHMARK_1000T_ENTRIES,
  createBlankMaterialEntry,
  calculateReportSummary,
  isValidEvidenceRef,
} from './utils/reportCalculator';
import {
  createBlankHazardousEntry,
  SAMPLE_HAZARDOUS_WORKED_ENTRIES,
  isValidHazText,
} from './utils/hazardousCalculator';
import { generateAndDownloadPDF } from './utils/pdfGenerator';
import {
  Eye,
  Edit3,
  SplitSquareVertical,
  BookOpen,
  Recycle,
  ShieldAlert,
  TrendingUp,
  Cpu,
} from 'lucide-react';

type ActivePortal = 'general' | 'hazardous' | 'weee' | 'epr_exposure' | 'faq';

export default function App() {
  const [activePortal, setActivePortal] = useState<ActivePortal>('general');
  const [parties, setParties] = useState<ReportParties>(EMPTY_PARTIES);
  const [entries, setEntries] = useState<MaterialEntry[]>(() => [
    createBlankMaterialEntry(),
  ]);
  const [hazParties, setHazParties] = useState<ReportParties>(() => ({
    ...EMPTY_PARTIES,
    reportDate: new Date().toISOString().split('T')[0],
  }));
  const [hazEntries, setHazEntries] = useState<HazardousWasteEntry[]>(() => [
    createBlankHazardousEntry(),
  ]);
  const [weeeParties, setWeeeParties] = useState<ReportParties>(() => ({
    ...EMPTY_PARTIES,
    reportDate: new Date().toISOString().split('T')[0],
  }));
  const [weeeBatches, setWeeeBatches] = useState<WeeeBatchEntry[]>(() => [
    createBlankWeeeBatchEntry(),
  ]);
  const [weeeSizePomRows, setWeeeSizePomRows] = useState<WeeeSizePomRow[]>(() =>
    createDefaultWeeeSizePomRows()
  );
  const [viewMode, setViewMode] = useState<'split' | 'form' | 'report'>('split');

  // PDF Export & Share State (General, FAQ, EPR, WEEE)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
  const [pdfProgressText, setPdfProgressText] = useState<string>('');
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState<string | null>(null);
  const [generatedPdfName, setGeneratedPdfName] = useState<string>('');
  const [shareDocType, setShareDocType] = useState<
    'report' | 'faq' | 'epr_exposure' | 'weee'
  >('report');
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [formResetKey, setFormResetKey] = useState<number>(0);

  // Smart Document Scanner & Audit Evidence Ledger State
  const [scanQueue, setScanQueue] = useState<ScannedQueueItem[]>([]);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [autoRouteBanner, setAutoRouteBanner] = useState<string | null>(null);
  const [auditLedger, setAuditLedger] = useState<AuditEvidenceRecord[]>([]);

  // Isolated EPR & Risk Exposure Tab-Local State Slice (Read-Only Downstream Consumer)
  const [eprTabHistory, setEprTabHistory] = useState<{
    snapshot: EprExposureTabSnapshot;
    past: EprExposureTabSnapshot[];
    future: EprExposureTabSnapshot[];
  }>(() => ({
    snapshot: createEmptyEprExposureSnapshot(),
    past: [],
    future: [],
  }));

  const confirmedDocNumbers = Array.from(
    new Set([
      ...auditLedger.map((r) => normalizeDocNumber(r.normalizedDocNumber)).filter(Boolean),
      ...entries
        .filter(
          (e) =>
            e.documentProofType !== 'None / Self-Reported' &&
            isValidEvidenceRef(e.documentRef)
        )
        .map((e) => normalizeDocNumber(e.documentRef))
        .filter(Boolean),
      ...hazEntries
        .flatMap((h) => {
          const refs: string[] = [];
          if (isValidHazText(h.weighbridgeTicketNo)) {
            refs.push(normalizeDocNumber(h.weighbridgeTicketNo));
          }
          if (
            h.certificateStatus !== 'Pending Verification / Not Provided' &&
            isValidHazText(h.certificateRef)
          ) {
            refs.push(normalizeDocNumber(h.certificateRef));
          }
          return refs;
        })
        .filter(Boolean),
    ])
  );

  const recyclableExternalDocs = [
    ...auditLedger.map((r) => ({
      normalizedDoc: normalizeDocNumber(r.normalizedDocNumber),
      linkedEntryIds: r.linkedEntryIds,
      label: 'Audit Evidence Ledger',
    })),
    ...hazEntries.flatMap((h) => {
      const refs: { normalizedDoc: string; label: string }[] = [];
      if (isValidHazText(h.weighbridgeTicketNo)) {
        refs.push({
          normalizedDoc: normalizeDocNumber(h.weighbridgeTicketNo),
          label: 'Hazardous Waste Portal',
        });
      }
      if (
        h.certificateStatus !== 'Pending Verification / Not Provided' &&
        isValidHazText(h.certificateRef)
      ) {
        refs.push({
          normalizedDoc: normalizeDocNumber(h.certificateRef),
          label: 'Hazardous Waste Portal',
        });
      }
      return refs;
    }),
  ].filter((d) => Boolean(d.normalizedDoc));

  const hazardousExternalDocs = [
    ...auditLedger.map((r) => ({
      normalizedDoc: normalizeDocNumber(r.normalizedDocNumber),
      linkedEntryIds: r.linkedEntryIds,
      label: 'Audit Evidence Ledger',
    })),
    ...entries
      .filter(
        (e) =>
          e.documentProofType !== 'None / Self-Reported' &&
          isValidEvidenceRef(e.documentRef)
      )
      .map((e) => ({
        normalizedDoc: normalizeDocNumber(e.documentRef),
        label: 'General & EPR Recycling',
      })),
  ].filter((d) => Boolean(d.normalizedDoc));

  useEffect(() => {
    return () => {
      if (generatedPdfUrl) {
        URL.revokeObjectURL(generatedPdfUrl);
      }
    };
  }, [generatedPdfUrl]);

  const summary = calculateReportSummary(entries);

  const handleLoadSample = () => {
    setActivePortal('general');
    setParties({
      ...SAMPLE_PARTIES,
      reportReference: `B2B-RPT-2026-Q3-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setEntries(SAMPLE_ENTRIES);
  };

  const handleLoadSmallClientSample = () => {
    setActivePortal('general');
    setParties({
      ...SMALL_CLIENT_PARTIES,
      reportReference: `SMME-RPT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setEntries(SMALL_CLIENT_ENTRIES);
  };

  const handleLoadBenchmark1000t = () => {
    setActivePortal('general');
    setParties({
      ...BENCHMARK_1000T_PARTIES,
      reportReference: `BENCH-1000T-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setEntries(BENCHMARK_1000T_ENTRIES);
  };

  const handleClearForm = () => {
    if (generatedPdfUrl) {
      URL.revokeObjectURL(generatedPdfUrl);
    }
    setGeneratedPdfUrl(null);
    setGeneratedPdfName('');
    setIsShareModalOpen(false);
    setParties({
      ...EMPTY_PARTIES,
      reportDate: new Date().toISOString().split('T')[0],
    });
    setEntries([createBlankMaterialEntry()]);
    setAuditLedger((prev) => prev.filter((r) => r.streamType !== 'RECYCLABLES'));
    setFormResetKey((k) => k + 1);
  };

  const handlePartiesChange = (updates: Partial<ReportParties>) => {
    setParties((prev) => ({ ...prev, ...updates }));
  };

  const handleEntriesChange = (updatedEntries: MaterialEntry[]) => {
    setEntries(updatedEntries);
  };

  const handleHazPartiesChange = (updates: Partial<ReportParties>) => {
    setHazParties((prev) => ({ ...prev, ...updates }));
  };

  const handleLoadHazSample = () => {
    const stamp = Date.now();
    setHazParties({
      ...SAMPLE_PARTIES,
      reportReference: `HW-RPT-2026-Q3-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setHazEntries(
      SAMPLE_HAZARDOUS_WORKED_ENTRIES.map((item, idx) => ({
        ...item,
        id: `haz-sample-${stamp}-${idx}`,
      }))
    );
  };

  const handleResetHazBlank = () => {
    setHazParties({
      ...EMPTY_PARTIES,
      reportDate: new Date().toISOString().split('T')[0],
    });
    setHazEntries([createBlankHazardousEntry()]);
    setAuditLedger((prev) => prev.filter((r) => r.streamType !== 'HAZARDOUS'));
  };

  // Automatic Cross-Module Handover: route ONLY dismantled hazardous WEEE residue mass into Class A Hazardous Disposal (0% diversion credit)
  const syncWeeeHazardousHandover = (nextBatches: WeeeBatchEntry[]) => {
    setHazEntries((prevHaz) => {
      const existingByBatchId = new Map<string, HazardousWasteEntry>();
      const nonWeeeRows: HazardousWasteEntry[] = [];

      for (const h of prevHaz) {
        if (h.sourceWeeeBatchId) {
          existingByBatchId.set(h.sourceWeeeBatchId, h);
        } else {
          nonWeeeRows.push(h);
        }
      }

      const handoverRows: HazardousWasteEntry[] = nextBatches
        .filter((b) => (Number(b.hazardousFractionKg) || 0) > 0)
        .map((b) => {
          const prevAuto = existingByBatchId.get(b.id);
          const batchLabel = b.batchRef.trim() || b.sawicCode.split(' ')[0];
          const manifestTrimmed = b.hazardousManifestRef.trim();
          const facilityTrimmed = b.hazardousFacility.trim();

          return {
            id: prevAuto?.id || `haz-weee-handover-${b.id}`,
            sourceWeeeBatchId: b.id,
            sourceWeeeBatchRef: batchLabel,
            presetCategory: 'Other Controlled / Hazardous Stream',
            streamDescription:
              b.hazardousFractionNotes.trim() ||
              `Dismantled Hazardous WEEE Fraction (${batchLabel})`,
            sawicCode:
              'HW 04 (Hazardous Dismantled Residues & Mercury Lamps — Non-WEEE)',
            hazardRating: 'Hazard Rating 2 (High Hazard)',
            landfillType: 'Type 1 (High Hazard — Class A Containment)',
            quantity: Math.max(0, Number(b.hazardousFractionKg) || 0),
            unit: 'kg',
            densityKgPerLitre: 1.0,
            nonRecoveredResidueKg: 0,
            treatmentRoute: 'Licensed Hazardous Landfill Disposal',
            weighbridgeTicketNo:
              b.weighbridgeTicketNo.trim() || prevAuto?.weighbridgeTicketNo || '',
            transporterRef:
              b.receivingFacility.trim()
                ? `WEEE Dismantler -> Class A Carrier`
                : prevAuto?.transporterRef || '',
            receivingFacility:
              facilityTrimmed || prevAuto?.receivingFacility || '',
            certificateStatus: manifestTrimmed
              ? 'Hazardous Waste Manifest Logged'
              : prevAuto?.certificateStatus || 'Pending Verification / Not Provided',
            certificateRef: manifestTrimmed || prevAuto?.certificateRef || '',
            fileName: prevAuto?.fileName,
            fileSize: prevAuto?.fileSize,
            fileDataUrl: prevAuto?.fileDataUrl,
            uploadTimestamp: prevAuto?.uploadTimestamp,
          };
        });

      const isSingleUntouchedBlank = (row: HazardousWasteEntry) =>
        (Number(row.quantity) || 0) === 0 &&
        !row.streamDescription.trim() &&
        !row.weighbridgeTicketNo.trim() &&
        !row.receivingFacility.trim() &&
        !row.fileName;

      const keptNonWeee =
        handoverRows.length > 0
          ? nonWeeeRows.filter((row, idx, arr) => !(arr.length === 1 && isSingleUntouchedBlank(row)))
          : nonWeeeRows;

      const combined = [...keptNonWeee, ...handoverRows];
      return combined.length > 0 ? combined : [createBlankHazardousEntry()];
    });
  };

  const handleWeeePartiesChange = (updates: Partial<ReportParties>) => {
    setWeeeParties((prev) => ({ ...prev, ...updates }));
  };

  const handleWeeeBatchesChange = (nextBatches: WeeeBatchEntry[]) => {
    setWeeeBatches(nextBatches);
    syncWeeeHazardousHandover(nextBatches);
  };

  const handleLoadWeeeSample = () => {
    const sample = createSampleWeeeDemoData();
    setWeeeParties({
      ...SAMPLE_PARTIES,
      reportReference: `WEEE-RPT-2026-Q3-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setWeeeBatches(sample.batches);
    setWeeeSizePomRows(sample.sizePomRows);
    syncWeeeHazardousHandover(sample.batches);
  };

  const handleResetWeeeBlank = () => {
    const blankBatches = [createBlankWeeeBatchEntry()];
    setWeeeParties({
      ...EMPTY_PARTIES,
      reportDate: new Date().toISOString().split('T')[0],
    });
    setWeeeBatches(blankBatches);
    setWeeeSizePomRows(createDefaultWeeeSizePomRows());
    syncWeeeHazardousHandover(blankBatches);
  };

  const handleAutoRouteStream = (targetStream: ScanStreamType, notice: string) => {
    setActivePortal(targetStream === 'HAZARDOUS' ? 'hazardous' : 'general');
    setAutoRouteBanner(notice);
  };

  const handleConfirmScan = (
    queueItem: ScannedQueueItem,
    verifiedPayload: ExtractedDocumentPayload
  ) => {
    const normDoc = normalizeDocNumber(verifiedPayload.documentNumber);
    if (!normDoc || confirmedDocNumbers.includes(normDoc)) {
      return;
    }

    const { recyclableEntries, hazardousEntries, auditRecord } =
      buildEntriesFromVerifiedScan({
        scanId: queueItem.id,
        fileName: queueItem.fileName,
        fileSize: queueItem.fileSize,
        previewDataUrl: queueItem.previewDataUrl,
        payload: verifiedPayload,
      });

    if (verifiedPayload.streamType === 'RECYCLABLES' && recyclableEntries.length > 0) {
      setEntries((prev) => {
        const isBlank =
          prev.length === 1 &&
          (Number(prev[0].grossKg) || 0) === 0 &&
          !prev[0].documentRef.trim() &&
          !prev[0].fileName;
        return isBlank ? recyclableEntries : [...prev, ...recyclableEntries];
      });
      setParties((prev) => ({
        ...prev,
        corporateClient:
          prev.corporateClient.trim() || verifiedPayload.generatorOrSite.trim(),
        recyclerName:
          prev.recyclerName.trim() || verifiedPayload.transporterOrFacility.trim(),
      }));
      setActivePortal('general');
    } else if (verifiedPayload.streamType === 'HAZARDOUS' && hazardousEntries.length > 0) {
      setHazEntries((prev) => {
        const isBlank =
          prev.length === 1 &&
          (Number(prev[0].quantity) || 0) === 0 &&
          !prev[0].streamDescription.trim() &&
          !prev[0].weighbridgeTicketNo.trim() &&
          !prev[0].fileName;
        return isBlank ? hazardousEntries : [...prev, ...hazardousEntries];
      });
      setHazParties((prev) => ({
        ...prev,
        corporateClient:
          prev.corporateClient.trim() || verifiedPayload.generatorOrSite.trim(),
        recyclerName:
          prev.recyclerName.trim() || verifiedPayload.transporterOrFacility.trim(),
      }));
      setActivePortal('hazardous');
    }

    setAuditLedger((prev) => [auditRecord, ...prev]);

    setScanQueue((prev) => {
      const updated = prev.map((q) =>
        q.id === queueItem.id
          ? { ...q, status: 'CONFIRMED' as const, extracted: verifiedPayload }
          : q
      );
      const nextPending = updated.find(
        (q) => q.id !== queueItem.id && q.status !== 'CONFIRMED'
      );
      setSelectedScanId(nextPending ? nextPending.id : queueItem.id);
      return updated;
    });
  };

  const handleDeleteAuditRecord = (recordId: string) => {
    const target = auditLedger.find((r) => r.id === recordId);
    if (!target) return;

    const idSet = new Set(target.linkedEntryIds);
    if (target.streamType === 'RECYCLABLES') {
      setEntries((prev) => {
        const remaining = prev.filter((e) => !idSet.has(e.id));
        return remaining.length > 0 ? remaining : [createBlankMaterialEntry()];
      });
    } else {
      setHazEntries((prev) => {
        const remaining = prev.filter((e) => !idSet.has(e.id));
        return remaining.length > 0 ? remaining : [createBlankHazardousEntry()];
      });
    }

    setAuditLedger((prev) => prev.filter((r) => r.id !== recordId));
    setScanQueue((prev) =>
      prev.map((q) =>
        q.id === target.scanItemId && q.status === 'CONFIRMED'
          ? { ...q, status: 'READY' as const }
          : q
      )
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportReportPDF = async () => {
    setIsGeneratingPDF(true);
    setPdfProgressText('Rendering high-resolution A4 pages...');

    const clientSanitized = (parties.corporateClient || 'Client')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const periodSanitized = (parties.reportingPeriod || 'Period')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${clientSanitized}_Material_Diversion_Report_${periodSanitized}.pdf`;

    try {
      const { url } = await generateAndDownloadPDF({
        elementId: 'printable-report',
        fileName,
        onProgress: (text) => setPdfProgressText(text),
      });
      setGeneratedPdfUrl(url);
      setGeneratedPdfName(fileName);
      setShareDocType('report');
      setIsShareModalOpen(true);
    } catch (err) {
      console.error('PDF export failed, using browser print fallback:', err);
      window.print();
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgressText('');
    }
  };

  const handleExportFaqPDF = async () => {
    setIsGeneratingPDF(true);
    setPdfProgressText('Compiling FAQ & Methodology PDF...');
    const fileName = 'RecyTrack_Methodology_and_Auditor_FAQ.pdf';

    try {
      const { url } = await generateAndDownloadPDF({
        elementId: 'printable-faq',
        fileName,
        onProgress: (text) => setPdfProgressText(text),
      });
      setGeneratedPdfUrl(url);
      setGeneratedPdfName(fileName);
      setShareDocType('faq');
      setIsShareModalOpen(true);
    } catch (err) {
      console.error('FAQ PDF export failed, using browser print fallback:', err);
      window.print();
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgressText('');
    }
  };

  const handleExportEprPDF = async () => {
    setIsGeneratingPDF(true);
    setPdfProgressText('Rendering EPR & Risk Exposure A4 pages...');

    const clientSanitized = (parties.corporateClient || 'Client')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const periodSanitized = (parties.reportingPeriod || 'Period')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${clientSanitized}_EPR_and_Risk_Exposure_${periodSanitized}.pdf`;

    try {
      const { url } = await generateAndDownloadPDF({
        elementId: 'printable-epr-exposure',
        fileName,
        onProgress: (text) => setPdfProgressText(text),
      });
      setGeneratedPdfUrl(url);
      setGeneratedPdfName(fileName);
      setShareDocType('epr_exposure');
      setIsShareModalOpen(true);
    } catch (err) {
      console.error('EPR Exposure PDF export failed, using browser print fallback:', err);
      window.print();
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgressText('');
    }
  };

  const handleExportWeeePDF = async () => {
    setIsGeneratingPDF(true);
    setPdfProgressText('Rendering E-Waste (WEEE) A4 pages...');

    const clientSanitized = (weeeParties.corporateClient || 'Client')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const periodSanitized = (weeeParties.reportingPeriod || 'Period')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${clientSanitized}_WEEE_DePollution_Report_${periodSanitized}.pdf`;

    try {
      const { url } = await generateAndDownloadPDF({
        elementId: 'printable-weee-report',
        fileName,
        onProgress: (text) => setPdfProgressText(text),
      });
      setGeneratedPdfUrl(url);
      setGeneratedPdfName(fileName);
      setShareDocType('weee');
      setIsShareModalOpen(true);
    } catch (err) {
      console.error('WEEE PDF export failed, using browser print fallback:', err);
      window.print();
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgressText('');
    }
  };

  const handleBannerExportPDF = () => {
    if (activePortal === 'faq') {
      return handleExportFaqPDF();
    }
    if (activePortal === 'epr_exposure') {
      return handleExportEprPDF();
    }
    if (activePortal === 'weee') {
      return handleExportWeeePDF();
    }
    return handleExportReportPDF();
  };

  // Tab-local isolated history handlers for EPR & Risk Exposure (never mutates diversion state)
  const handleUpdateEprLiveSnapshot = (next: EprExposureTabSnapshot) => {
    setEprTabHistory((prev) => ({
      ...prev,
      snapshot: next,
    }));
  };

  const handleCommitEprHistoryPoint = (previousSnapshot: EprExposureTabSnapshot) => {
    setEprTabHistory((prev) => ({
      ...prev,
      past: [...prev.past.slice(-29), previousSnapshot],
      future: [],
    }));
  };

  const handleCommitEprDiscreteSnapshot = (next: EprExposureTabSnapshot) => {
    setEprTabHistory((prev) => ({
      snapshot: next,
      past: [...prev.past.slice(-29), prev.snapshot],
      future: [],
    }));
  };

  const handleUndoEprTab = () => {
    setEprTabHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        snapshot: previous,
        past: prev.past.slice(0, -1),
        future: [prev.snapshot, ...prev.future],
      };
    });
  };

  const handleRedoEprTab = () => {
    setEprTabHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        snapshot: next,
        past: [...prev.past, prev.snapshot],
        future: prev.future.slice(1),
      };
    });
  };

  const handleLoadSampleSaEprDemo = () => {
    handleCommitEprDiscreteSnapshot(createSampleSaEprSnapshot());
  };

  const handleClearEprTabOnly = () => {
    handleCommitEprDiscreteSnapshot(createEmptyEprExposureSnapshot());
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans antialiased selection:bg-emerald-500/20 selection:text-emerald-900">
      {/* 1. UNIFIED RESPONSIVE HEADER */}
      <div className="no-print lg:sticky lg:top-0 lg:z-40">
        <PilotBanner
          activePortal={activePortal}
          onLoadSample={handleLoadSample}
          onLoadSmallClientSample={handleLoadSmallClientSample}
          onLoadBenchmark1000t={handleLoadBenchmark1000t}
          onClearForm={handleClearForm}
          onExportPDF={handleBannerExportPDF}
          onPrint={handlePrint}
          isGeneratingPDF={isGeneratingPDF}
          pdfProgressText={pdfProgressText}
          tier1Percentage={summary.tier1Percentage}
          totalNetTons={summary.totalNetTons}
        />
      </div>

      {/* 2. LANDING PORTAL TAB SWITCHER (Easy 1-Click Navigation) */}
      <div className="no-print bg-white border-b border-slate-200 sticky top-0 lg:static z-30 shadow-xs">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0F172A] border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-extrabold text-xs tracking-tight shadow-xs shrink-0">
              SA
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                RecyTrack — South African Material Diversion &amp; Sustainability Report Generator
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                SAWIC &amp; EPR General Reporting · Separate Switchable Hazardous &amp; WEEE Portals · Zero-Login Client Workspace
              </p>
            </div>
          </div>

          {/* Landing 5-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Workspace Portals"
            className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap sm:items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] sm:text-xs font-semibold w-full md:w-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'general'}
              onClick={() => setActivePortal('general')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                activePortal === 'general'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Recycle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">General &amp; EPR Recycling</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'hazardous'}
              onClick={() => setActivePortal('hazardous')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                activePortal === 'hazardous'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Hazardous Waste Portal</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'weee'}
              onClick={() => setActivePortal('weee')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                activePortal === 'weee'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">E-Waste (WEEE)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'epr_exposure'}
              onClick={() => setActivePortal('epr_exposure')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                activePortal === 'epr_exposure'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">EPR &amp; Risk Exposure</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'faq'}
              onClick={() => setActivePortal('faq')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                activePortal === 'faq'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Methodology &amp; FAQ</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. ACTIVE PORTAL WORKSPACE */}
      <main className="flex-1 max-w-[1720px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activePortal === 'faq' ? (
          <FaqMethodologySection
            onExportFaqPDF={handleExportFaqPDF}
            isGeneratingPDF={isGeneratingPDF}
            pdfProgressText={pdfProgressText}
            onBackToWorkspace={() => setActivePortal('general')}
          />
        ) : activePortal === 'weee' ? (
          <WeeePortal
            parties={weeeParties}
            batches={weeeBatches}
            sizePomRows={weeeSizePomRows}
            onPartiesChange={handleWeeePartiesChange}
            onBatchesChange={handleWeeeBatchesChange}
            onSizePomChange={setWeeeSizePomRows}
            onLoadSample={handleLoadWeeeSample}
            onResetBlank={handleResetWeeeBlank}
            onExportPDF={handleExportWeeePDF}
            isGeneratingPDF={isGeneratingPDF}
            pdfProgressText={pdfProgressText}
            onNavigateToHazardous={() => setActivePortal('hazardous')}
          />
        ) : activePortal === 'epr_exposure' ? (
          <EprRiskExposurePortal
            readOnlyEntries={entries}
            readOnlySummary={summary}
            readOnlyParties={parties}
            snapshot={eprTabHistory.snapshot}
            canUndo={eprTabHistory.past.length > 0}
            canRedo={eprTabHistory.future.length > 0}
            onUpdateLiveSnapshot={handleUpdateEprLiveSnapshot}
            onCommitHistoryPoint={handleCommitEprHistoryPoint}
            onCommitDiscreteSnapshot={handleCommitEprDiscreteSnapshot}
            onUndo={handleUndoEprTab}
            onRedo={handleRedoEprTab}
            onLoadSampleSaDemo={handleLoadSampleSaEprDemo}
            onClearTabInputsOnly={handleClearEprTabOnly}
            onExportPDF={handleExportEprPDF}
            isGeneratingPDF={isGeneratingPDF}
            pdfProgressText={pdfProgressText}
          />
        ) : activePortal === 'hazardous' ? (
          <HazardousPortal
            parties={hazParties}
            entries={hazEntries}
            onPartiesChange={handleHazPartiesChange}
            onEntriesChange={setHazEntries}
            onResetBlank={handleResetHazBlank}
            onLoadSample={handleLoadHazSample}
            onNavigateToWeee={() => setActivePortal('weee')}
            externalDocRefs={hazardousExternalDocs}
            scannerSlot={
              <SmartDocumentScanner
                activeStreamMode="HAZARDOUS"
                queue={scanQueue}
                selectedId={selectedScanId}
                onSelectQueueItem={setSelectedScanId}
                onQueueChange={setScanQueue}
                confirmedDocNumbers={confirmedDocNumbers}
                autoRouteBanner={autoRouteBanner}
                onDismissAutoRouteBanner={() => setAutoRouteBanner(null)}
                onAutoRouteStream={handleAutoRouteStream}
                onConfirmScan={handleConfirmScan}
              />
            }
            auditLedgerSlot={
              <AuditEvidenceLedger
                records={auditLedger}
                recyclableEntries={entries}
                hazardousEntries={hazEntries}
                onDeleteRecord={handleDeleteAuditRecord}
              />
            }
          />
        ) : (
          <div className="space-y-5">
            {/* Simple 3-Step Guided Flow & View Switcher */}
            <div className="no-print bg-white rounded-2xl px-4 py-3 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-bold text-slate-900">Simple 3-Step Flow:</span>
                <span>1. Client &amp; Site</span>
                <span className="text-slate-300">·</span>
                <span>2. Log Materials &amp; Proof</span>
                <span className="text-slate-300">·</span>
                <span>3. Preview &amp; Download PDF</span>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold shrink-0 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('split')}
                  className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === 'split'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <SplitSquareVertical className="w-3.5 h-3.5" />
                  <span>Split View</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('form')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === 'form'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Inputs</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('report')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === 'report'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live Report</span>
                </button>
              </div>
            </div>

            {/* Responsive Split / Focused Grid Layout */}
            <div
              className={`grid gap-8 items-start ${
                viewMode === 'split'
                  ? 'grid-cols-1 xl:grid-cols-12'
                  : 'grid-cols-1 max-w-5xl mx-auto'
              }`}
            >
              {/* LEFT PANEL: Guided Operational Inputs */}
              <div
                id="input-panel"
                className={`no-print ${
                  viewMode === 'split'
                    ? 'xl:col-span-5'
                    : viewMode === 'form'
                    ? 'block'
                    : 'hidden'
                }`}
              >
                <InputPanel
                  key={formResetKey}
                  parties={parties}
                  entries={entries}
                  onPartiesChange={handlePartiesChange}
                  onEntriesChange={handleEntriesChange}
                  externalDocRefs={recyclableExternalDocs}
                  scannerSlot={
                    <SmartDocumentScanner
                      activeStreamMode="RECYCLABLES"
                      queue={scanQueue}
                      selectedId={selectedScanId}
                      onSelectQueueItem={setSelectedScanId}
                      onQueueChange={setScanQueue}
                      confirmedDocNumbers={confirmedDocNumbers}
                      autoRouteBanner={autoRouteBanner}
                      onDismissAutoRouteBanner={() => setAutoRouteBanner(null)}
                      onAutoRouteStream={handleAutoRouteStream}
                      onConfirmScan={handleConfirmScan}
                    />
                  }
                />
              </div>

              {/* RIGHT PANEL: Live Executive A4 Report Preview */}
              <div
                className={`w-full ${
                  viewMode === 'split'
                    ? 'xl:col-span-7'
                    : viewMode === 'report'
                    ? 'block'
                    : 'hidden'
                }`}
              >
                <ReportPreview
                  parties={parties}
                  entries={entries}
                  summary={summary}
                  onExportPDF={handleExportReportPDF}
                  isGeneratingPDF={isGeneratingPDF}
                  pdfProgressText={pdfProgressText}
                  readOnlyEprSnapshot={eprTabHistory.snapshot}
                  readOnlyHazEntries={hazEntries}
                  auditLedgerSlot={
                    <AuditEvidenceLedger
                      records={auditLedger}
                      recyclableEntries={entries}
                      hazardousEntries={hazEntries}
                      onDeleteRecord={handleDeleteAuditRecord}
                    />
                  }
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Corporate Footer (Hidden in Print) */}
      <footer className="no-print bg-white border-t border-slate-200 py-6 mt-12 text-xs text-slate-500">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>
            RecyTrack — South African Material Diversion &amp; Sustainability Report Generator. Designed for South African enterprise waste contractors, recyclers, and corporate ESG reporting.
          </p>
          <div className="flex items-center gap-4 text-[11px] font-mono flex-wrap">
            <span className="whitespace-nowrap">1,000 kg Metric Tonne</span>
            <span>·</span>
            <span className="whitespace-nowrap">DFFE NGGEF 0.960 / 0.931 tCO2e/MWh</span>
            <span>·</span>
            <span>WARM v16 &amp; DESNZ/DEFRA</span>
            <span>·</span>
            <span>NEM:WA &amp; Sec. 18 EPR Aligned</span>
          </div>
        </div>
      </footer>

      {/* 4. SHARE & PDF DOWNLOAD CONFIRMATION MODAL */}
      <SharePdfModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        pdfUrl={generatedPdfUrl}
        fileName={generatedPdfName}
        clientName={
          (shareDocType === 'weee'
            ? weeeParties.corporateClient.trim()
            : parties.corporateClient.trim()) || 'Pending Verification / Not Provided'
        }
        period={
          (shareDocType === 'weee'
            ? weeeParties.reportingPeriod.trim()
            : parties.reportingPeriod.trim()) || 'Pending Verification / Not Provided'
        }
        totalNetTons={
          shareDocType === 'weee'
            ? calculateWeeeSummary(weeeBatches, weeeSizePomRows)
                .totalCreditedDivertedTonnes
            : summary.totalNetTons
        }
        emissionsAvoided={
          shareDocType === 'weee'
            ? calculateWeeeSummary(weeeBatches, weeeSizePomRows)
                .totalCo2eAvoidedTonnes
            : summary.totalEmissionsAvoided
        }
        documentType={shareDocType}
        eprMetrics={
          shareDocType === 'epr_exposure'
            ? (() => {
                const eprSummary = calculateEprExposureSummary(
                  eprTabHistory.snapshot,
                  entries
                );
                return {
                  placedOnMarketTons: eprSummary.totalPlacedOnMarketTons,
                  effectiveDivertedTons: eprSummary.totalEffectiveDivertedTons,
                  baseCombinedExposureZar: eprSummary.baseCombinedExposureZar,
                  adjustedCombinedExposureZar:
                    eprSummary.adjustedCombinedExposureZar,
                  sensitivityPercent:
                    eprTabHistory.snapshot.sensitivityPercent,
                };
              })()
            : undefined
        }
      />
    </div>
  );
}
