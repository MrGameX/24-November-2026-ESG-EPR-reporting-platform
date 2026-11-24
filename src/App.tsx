import React, { useState, useEffect } from 'react';
import { PilotBanner } from './components/PilotBanner';
import { InputPanel } from './components/InputPanel';
import { ReportPreview } from './components/ReportPreview';
import { SharePdfModal } from './components/SharePdfModal';
import { FaqMethodologySection } from './components/FaqMethodologySection';
import { HazardousPortal } from './components/HazardousPortal';
import { ReportParties, MaterialEntry } from './types/report';
import { HazardousWasteEntry } from './types/hazardous';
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
} from './utils/reportCalculator';
import {
  createBlankHazardousEntry,
  SAMPLE_HAZARDOUS_WORKED_ENTRIES,
} from './utils/hazardousCalculator';
import { generateAndDownloadPDF } from './utils/pdfGenerator';
import {
  Eye,
  Edit3,
  SplitSquareVertical,
  BookOpen,
  Recycle,
  ShieldAlert,
} from 'lucide-react';

type ActivePortal = 'general' | 'hazardous' | 'faq';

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
  const [viewMode, setViewMode] = useState<'split' | 'form' | 'report'>('split');

  // PDF Export & Share State (General & FAQ)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
  const [pdfProgressText, setPdfProgressText] = useState<string>('');
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState<string | null>(null);
  const [generatedPdfName, setGeneratedPdfName] = useState<string>('');
  const [shareDocType, setShareDocType] = useState<'report' | 'faq'>('report');
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [formResetKey, setFormResetKey] = useState<number>(0);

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
    const fileName = 'SA_Recycling_Methodology_and_Auditor_FAQ.pdf';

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

  const handleBannerExportPDF = () => {
    if (activePortal === 'faq') {
      return handleExportFaqPDF();
    }
    return handleExportReportPDF();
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
                South African Material Diversion &amp; Sustainability Report Generator
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                SAWIC &amp; EPR General Reporting · Separate Switchable Hazardous Portal · Zero-Login Client Workspace
              </p>
            </div>
          </div>

          {/* Landing 3-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Workspace Portals"
            className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold overflow-x-auto max-w-full shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'general'}
              onClick={() => setActivePortal('general')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activePortal === 'general'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Recycle className="w-3.5 h-3.5" />
              <span>General &amp; EPR Recycling</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'hazardous'}
              onClick={() => setActivePortal('hazardous')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activePortal === 'hazardous'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Hazardous Waste Portal</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activePortal === 'faq'}
              onClick={() => setActivePortal('faq')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activePortal === 'faq'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Methodology &amp; FAQ</span>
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
        ) : activePortal === 'hazardous' ? (
          <HazardousPortal
            parties={hazParties}
            entries={hazEntries}
            onPartiesChange={handleHazPartiesChange}
            onEntriesChange={setHazEntries}
            onResetBlank={handleResetHazBlank}
            onLoadSample={handleLoadHazSample}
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
            South African Material Diversion &amp; Sustainability Report Generator. Designed for South African enterprise waste contractors, recyclers, and corporate ESG reporting.
          </p>
          <div className="flex items-center gap-4 text-[11px] font-mono flex-wrap">
            <span className="whitespace-nowrap">DFFE NGGEF 0.960 tCO2e/MWh</span>
            <span>·</span>
            <span>IPCC 2006 Baseline</span>
            <span>·</span>
            <span>JSE Sustainability Guidance Aligned</span>
          </div>
        </div>
      </footer>

      {/* 4. SHARE & PDF DOWNLOAD CONFIRMATION MODAL */}
      <SharePdfModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        pdfUrl={generatedPdfUrl}
        fileName={generatedPdfName}
        clientName={parties.corporateClient.trim() || 'Pending Verification / Not Provided'}
        period={parties.reportingPeriod.trim() || 'Pending Verification / Not Provided'}
        totalNetTons={summary.totalNetTons}
        emissionsAvoided={summary.totalEmissionsAvoided}
        documentType={shareDocType}
      />
    </div>
  );
}
