import React, { useState, useEffect } from 'react';
import { ReportParties } from '../types/report';
import { HazardousWasteEntry } from '../types/hazardous';
import { EMPTY_PARTIES, SAMPLE_PARTIES } from '../utils/reportCalculator';
import {
  createBlankHazardousEntry,
  calculateHazardousSummary,
  SAMPLE_HAZARDOUS_WORKED_ENTRIES,
} from '../utils/hazardousCalculator';
import { generateAndDownloadPDF } from '../utils/pdfGenerator';
import { formatLedgerTons } from '../utils/formatters';
import { HazardousInputSection } from './HazardousInputSection';
import { HazardousReportPreview } from './HazardousReportPreview';
import { SharePdfModal } from './SharePdfModal';
import {
  ShieldAlert,
  Sparkles,
  RotateCcw,
  SplitSquareVertical,
  Edit3,
  Eye,
  Download,
  Loader2,
} from 'lucide-react';

interface ExternalDocRef {
  normalizedDoc: string;
  linkedEntryIds?: string[];
  label: string;
}

interface HazardousPortalProps {
  parties: ReportParties;
  entries: HazardousWasteEntry[];
  onPartiesChange: (updated: Partial<ReportParties>) => void;
  onEntriesChange: (updated: HazardousWasteEntry[]) => void;
  onResetBlank: () => void;
  onLoadSample: () => void;
  onNavigateToWeee?: () => void;
  scannerSlot?: React.ReactNode;
  auditLedgerSlot?: React.ReactNode;
  externalDocRefs?: ExternalDocRef[];
}

export const HazardousPortal: React.FC<HazardousPortalProps> = ({
  parties,
  entries,
  onPartiesChange,
  onEntriesChange,
  onResetBlank,
  onLoadSample,
  onNavigateToWeee,
  scannerSlot,
  auditLedgerSlot,
  externalDocRefs = [],
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'form' | 'report'>('split');

  // PDF Export & Share Modal State
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
  const [pdfProgressText, setPdfProgressText] = useState<string>('');
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState<string | null>(null);
  const [generatedPdfName, setGeneratedPdfName] = useState<string>('');
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (generatedPdfUrl) {
        URL.revokeObjectURL(generatedPdfUrl);
      }
    };
  }, [generatedPdfUrl]);

  const handleExportPDF = async () => {
    setIsGeneratingPDF(true);
    setPdfProgressText('Rendering Hazardous A4 pages...');

    const clientSanitized = (parties.corporateClient || 'Client')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const periodSanitized = (parties.reportingPeriod || 'Period')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${clientSanitized}_Hazardous_Waste_Report_${periodSanitized}.pdf`;

    try {
      const { url } = await generateAndDownloadPDF({
        elementId: 'printable-hazardous-report',
        fileName,
        onProgress: (text) => setPdfProgressText(text),
      });
      setGeneratedPdfUrl(url);
      setGeneratedPdfName(fileName);
      setIsShareModalOpen(true);
    } catch (err) {
      console.error('Hazardous PDF export failed, using print fallback:', err);
      window.print();
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgressText('');
    }
  };

  const hazSummary = calculateHazardousSummary(entries);

  return (
    <div className="space-y-5">
      {/* Hazardous Workspace Header & Quick Actions Bar */}
      <div className="no-print bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
            <span>Hazardous Waste Portal</span>
          </div>
          <span className="text-xs text-slate-600">
            Separate NEM:WA / GN R.633–R.635 ledger · Never blended with dry-waste recycling
          </span>
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">|</span>
          <span className="text-xs font-mono text-slate-800 font-semibold tabular-nums whitespace-nowrap">
            {hazSummary.totalGeneratedTons > 0 && hazSummary.totalGeneratedTons < 1
              ? `${Math.round(hazSummary.totalGeneratedKg).toLocaleString()} kg`
              : `${formatLedgerTons(hazSummary.totalGeneratedTons)} t`}{' '}
            · {hazSummary.hazardousDiversionRatePct.toFixed(1)}% Diverted
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>Load 3-Row Sample</span>
          </button>

          <button
            type="button"
            onClick={onResetBlank}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 disabled:opacity-75 text-white text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {isGeneratingPDF ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{pdfProgressText || 'Generating PDF...'}</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download / Save PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3-Step Guided Bar & View Switcher */}
      <div className="no-print bg-white rounded-2xl px-4 py-3 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-bold text-slate-900">Simple 3-Step Flow:</span>
          <span>1. Contractor &amp; Site</span>
          <span className="text-slate-300">·</span>
          <span>2. Hazardous Waste &amp; Custody</span>
          <span className="text-slate-300">·</span>
          <span>3. Preview &amp; Download PDF</span>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold shrink-0 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
              viewMode === 'report'
                ? 'bg-[#0F172A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Report</span>
          </button>
        </div>
      </div>

      {/* Main Split / Focused Workspace */}
      <div
        className={`grid gap-8 items-start ${
          viewMode === 'split'
            ? 'grid-cols-1 xl:grid-cols-12'
            : 'grid-cols-1 max-w-5xl mx-auto'
        }`}
      >
        {/* Left: Step 1 Parties + Step 2 Hazardous Logs */}
        <div
          className={`no-print space-y-6 ${
            viewMode === 'split'
              ? 'xl:col-span-5'
              : viewMode === 'form'
              ? 'block'
              : 'hidden'
          }`}
        >
          {/* Smart Document Scanner Slot */}
          {scannerSlot}

          {/* Step 1: Parties */}
          <section className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold flex items-center justify-center text-sm shrink-0">
                1
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Step 1 — Contractor, Client &amp; Site
                </h3>
                <p className="text-xs text-slate-500">
                  Independent hazardous report header, reporting period, and compliance sign-off
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Issuing Hazardous Contractor
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={parties.recyclerName}
                  onChange={(e) => onPartiesChange({ recyclerName: e.target.value })}
                  placeholder="Enter licensed contractor name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Corporate Client / Generator
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={parties.corporateClient}
                  onChange={(e) => onPartiesChange({ corporateClient: e.target.value })}
                  placeholder="Enter waste generator / client"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Site / Branch &amp; Province
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={parties.siteProvince}
                  onChange={(e) => onPartiesChange({ siteProvince: e.target.value })}
                  placeholder="Enter site address & province"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white text-xs"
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
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Operations / Compliance Sign-off
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={parties.opsManager}
                  onChange={(e) => onPartiesChange({ opsManager: e.target.value })}
                  placeholder="Enter sign-off manager name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Report Reference #
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={parties.reportReference}
                  onChange={(e) => onPartiesChange({ reportReference: e.target.value })}
                  placeholder="e.g. HW-RPT-2026-001"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white text-xs"
                />
              </div>
            </div>
          </section>

          {/* Step 2: Standalone Hazardous Input Section */}
          <HazardousInputSection
            standaloneMode
            includeHazardous
            onToggleInclude={() => {}}
            entries={entries}
            onEntriesChange={onEntriesChange}
            onNavigateToWeee={onNavigateToWeee}
            externalDocRefs={externalDocRefs}
          />
        </div>

        {/* Right: Standalone Live A4 Hazardous Report */}
        <div
          className={`w-full ${
            viewMode === 'split'
              ? 'xl:col-span-7'
              : viewMode === 'report'
              ? 'block'
              : 'hidden'
          }`}
        >
          <HazardousReportPreview
            parties={parties}
            entries={entries}
            onExportPDF={handleExportPDF}
            isGeneratingPDF={isGeneratingPDF}
            pdfProgressText={pdfProgressText}
            auditLedgerSlot={auditLedgerSlot}
          />
        </div>
      </div>

      {/* Share / PDF Download Modal */}
      <SharePdfModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        pdfUrl={generatedPdfUrl}
        fileName={generatedPdfName}
        clientName={parties.corporateClient.trim() || 'Pending Verification / Not Provided'}
        period={parties.reportingPeriod.trim() || 'Pending Verification / Not Provided'}
        totalNetTons={hazSummary.totalGeneratedTons}
        emissionsAvoided={hazSummary.totalModeledCo2eAvoidedKg / 1000}
        documentType="hazardous"
      />
    </div>
  );
};

export { createBlankHazardousEntry, EMPTY_PARTIES, SAMPLE_PARTIES, SAMPLE_HAZARDOUS_WORKED_ENTRIES };
