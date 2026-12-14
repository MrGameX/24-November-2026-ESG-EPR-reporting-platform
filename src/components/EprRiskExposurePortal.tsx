import React, { useState, useEffect, useRef } from 'react';
import {
  CalculatedReportSummary,
  MaterialEntry,
  ReportParties,
  SA_CONVERSION_FACTORS,
} from '../types/report';
import {
  CalculatedEprStreamRow,
  EprExposureTabSnapshot,
  EprStreamConfigRow,
  PhysicalDisruptionEntry,
  WeatherDisruptionEventType,
} from '../types/eprExposure';
import {
  EPR_CSV_TEMPLATE,
  WEATHER_DISRUPTION_EVENTS,
  calculateEprExposureSummary,
  createBlankCustomEprRow,
  createBlankDisruptionRow,
  parseEprRatesAndPomImport,
} from '../utils/eprExposureCalculator';
import { EprExposureReportPreview } from './EprExposureReportPreview';
import { IfrsReadinessCard } from './IfrsReadinessCard';
import { calculateIfrsS2Readiness } from '../utils/ifrsReadinessCalculator';
import { formatLedgerTons, formatZarCurrency } from '../utils/formatters';
import {
  Undo2,
  Redo2,
  Sparkles,
  RotateCcw,
  Upload,
  Copy,
  Check,
  HelpCircle,
  X,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  TrendingUp,
  BookOpen,
  SlidersHorizontal,
  ShieldCheck,
  Download,
  Lock,
  FileText,
  Loader2,
  Printer,
} from 'lucide-react';

interface EprRiskExposurePortalProps {
  readOnlyEntries: MaterialEntry[];
  readOnlySummary: CalculatedReportSummary;
  readOnlyParties: ReportParties;
  snapshot: EprExposureTabSnapshot;
  canUndo: boolean;
  canRedo: boolean;
  onUpdateLiveSnapshot: (next: EprExposureTabSnapshot) => void;
  onCommitHistoryPoint: (previousSnapshot: EprExposureTabSnapshot) => void;
  onCommitDiscreteSnapshot: (next: EprExposureTabSnapshot) => void;
  onUndo: () => void;
  onRedo: () => void;
  onLoadSampleSaDemo: () => void;
  onClearTabInputsOnly: () => void;
  onExportPDF: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
}

interface InfoTopic {
  title: string;
  origin: string;
  formula?: string;
  explanation: string;
}

const INFO_TOPICS: Record<string, InfoTopic> = {
  howItWorks: {
    title: 'How the EPR & Risk Exposure Tab Works',
    origin: 'Read-Only Downstream Workspace',
    explanation:
      'Step A: This tab automatically reads your net recycled metric tonnes (after contamination deductions) from the General & EPR Recycling tab without ever changing your weighbridge logs or PDF reports. Step B: Enter your Placed on Market (POM) tonnage, statutory Target %, and active PRO fee rates (R/t) to check target gaps and estimated EPR cost. Step C: Add any El Niño, weather, power, or supply-chain disruption days and ZAR impacts to see your combined indicative financial exposure.',
  },
  divertedCol: {
    title: 'Diverted / Recovered (t)',
    origin: 'Synced from Diversion Engine (Read-Only) or Tab Scenario Override',
    formula: 'Synced Net Tonnes = Sum of [Gross kg × (1 − Contamination %)] ÷ 1,000 per stream',
    explanation:
      'Pulled live from your General & EPR Recycling tab. Click "Test Scenario" on any row to test a temporary recovery number inside this tab only — your official General Recycling entries and PDF reports remain untouched.',
  },
  pomCol: {
    title: 'Placed on Market (POM) (t)',
    origin: 'Client Input',
    formula: 'Client-entered packaging / product tonnage sold or placed into the South African market',
    explanation:
      'Enter the total metric tonnes placed onto the market for the selected reporting period (as declared to your PRO under Section 18 EPR regulations). Used to calculate Target Tonnes, Recovery %, and Estimated EPR Cost.',
  },
  targetCol: {
    title: 'Target (%) & Target Tonnes',
    origin: 'Editable Reference Rate',
    formula: 'Target Tonnes = Placed on Market (t) × [Target (%) ÷ 100]',
    explanation:
      'The statutory or internal recovery target percentage for each stream. If Target (%) is 0% while tonnage is present, the row flags "Needs Rate/Target". Always confirm targets against your active PRO scheme schedule.',
  },
  gapCol: {
    title: 'Gap vs. Target (t)',
    origin: 'Calculated Live',
    formula: 'Gap vs. Target (t) = Diverted / Recovered (t) − Target Tonnes (t)',
    explanation:
      'A positive number (+Surplus) means your recovered tonnage exceeds the target tonnage. A negative number (−Shortfall) indicates how many metric tonnes are still needed to meet the target.',
  },
  recoveryPctCol: {
    title: 'Recovery vs. POM (%)',
    origin: 'Calculated Live (Zero-Safe)',
    formula: 'Recovery (%) = [Diverted (t) ÷ Placed on Market (t)] × 100',
    explanation:
      'Shows what percentage of Placed on Market tonnage has been recovered. If Placed on Market is 0, it safely displays "—" to avoid divide-by-zero errors. If Diverted exceeds Placed on Market, a "Check: Exceeds POM" alert appears.',
  },
  proRateCol: {
    title: 'PRO / EPR Rate (R/t) & Estimated EPR Cost (ZAR)',
    origin: 'Editable Reference Rate (or Actual Invoice Override)',
    formula: 'Estimated EPR Cost (ZAR) = Actual Fee Override (if entered) OR Placed on Market (t) × PRO Rate (R/t)',
    explanation:
      'Reference ZAR-per-tonne fee rate for estimating EPR financial obligation. Rates are editable and must be verified against current PRO tariff schedules (PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA) or actual invoices.',
  },
  disruptionSection: {
    title: 'El Niño & Physical Disruption Cost Tracker',
    origin: 'Client Input',
    formula: 'Avg Cost / Day (ZAR) = Total Disruption Cost (ZAR) ÷ Total Downtime (Days)',
    explanation:
      'Tracks real operational delays from drought/water throttling, heavy rain/flood washouts, extreme heat/power outages, or feedstock delays. Capture the actual City/Province, downtime days, ZAR impact, and why the disruption persisted.',
  },
  exposureSection: {
    title: 'Combined Indicative Financial Exposure & Sensitivity',
    origin: 'Indicative Planning Estimate',
    formula:
      'Base Exposure = Est. EPR Cost + Disruption Cost | Adjusted Exposure = Base × [1 + (Sensitivity % ÷ 100)]',
    explanation:
      'Combines EPR fee exposure with physical disruption costs into one executive planning figure. Use the −20% to +50% sensitivity slider during client walkthroughs to stress-test fee increases or severe El Niño quarters. This is an indicative readiness estimate, not an audited financial statement.',
  },
};

export const EprRiskExposurePortal: React.FC<EprRiskExposurePortalProps> = ({
  readOnlyEntries,
  readOnlySummary,
  readOnlyParties,
  snapshot,
  canUndo,
  canRedo,
  onUpdateLiveSnapshot,
  onCommitHistoryPoint,
  onCommitDiscreteSnapshot,
  onUndo,
  onRedo,
  onLoadSampleSaDemo,
  onClearTabInputsOnly,
  onExportPDF,
  isGeneratingPDF = false,
  pdfProgressText = '',
}) => {
  const [subView, setSubView] = useState<'workspace' | 'preview' | 'guide'>('workspace');
  const [activeInfoKey, setActiveInfoKey] = useState<string | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [importText, setImportText] = useState<string>('');
  const [importFeedback, setImportFeedback] = useState<{
    updatedCount: number;
    addedCustomCount: number;
    warnings: string[];
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [editingOverrideRowIds, setEditingOverrideRowIds] = useState<
    Record<string, boolean>
  >({});

  // Snapshot captured when focusing a text/number input or starting slider drag
  const preEditSnapshotRef = useRef<EprExposureTabSnapshot | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveInfoKey(null);
        setIsImportModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const summary = calculateEprExposureSummary(snapshot, readOnlyEntries);
  const ifrsReadiness = calculateIfrsS2Readiness({
    parties: readOnlyParties,
    summary: readOnlySummary,
    eprSnapshot: snapshot,
  });

  const beginContinuousEdit = () => {
    if (!preEditSnapshotRef.current) {
      preEditSnapshotRef.current = snapshot;
    }
  };

  const commitContinuousEdit = () => {
    const prev = preEditSnapshotRef.current;
    preEditSnapshotRef.current = null;
    if (prev && JSON.stringify(prev) !== JSON.stringify(snapshot)) {
      onCommitHistoryPoint(prev);
    }
  };

  const updateStreamRowLive = (
    rowId: string,
    updates: Partial<EprStreamConfigRow>
  ) => {
    onUpdateLiveSnapshot({
      ...snapshot,
      streamRows: snapshot.streamRows.map((r) =>
        r.id === rowId ? { ...r, ...updates } : r
      ),
    });
  };

  const updateStreamRowDiscrete = (
    rowId: string,
    updates: Partial<EprStreamConfigRow>
  ) => {
    onCommitDiscreteSnapshot({
      ...snapshot,
      streamRows: snapshot.streamRows.map((r) =>
        r.id === rowId ? { ...r, ...updates } : r
      ),
    });
  };

  const handleAddCustomStream = () => {
    onCommitDiscreteSnapshot({
      ...snapshot,
      streamRows: [...snapshot.streamRows, createBlankCustomEprRow()],
    });
  };

  const handlePullUnmappedStream = (
    category: MaterialEntry['materialStream'],
    sawicCode: string
  ) => {
    const newRow = createBlankCustomEprRow(
      category,
      sawicCode.split(' ')[0] + ' ' + (sawicCode.split(' ')[1] || ''),
      'Optional / Non-EPR Stream (Verify Schedule)',
      category
    );
    onCommitDiscreteSnapshot({
      ...snapshot,
      streamRows: [...snapshot.streamRows, newRow],
    });
  };

  const handleRemoveStreamRow = (rowId: string) => {
    onCommitDiscreteSnapshot({
      ...snapshot,
      streamRows: snapshot.streamRows.filter((r) => r.id !== rowId),
    });
  };

  const handleAddDisruption = () => {
    onCommitDiscreteSnapshot({
      ...snapshot,
      disruptions: [...snapshot.disruptions, createBlankDisruptionRow()],
    });
  };

  const updateDisruptionLive = (
    id: string,
    updates: Partial<PhysicalDisruptionEntry>
  ) => {
    onUpdateLiveSnapshot({
      ...snapshot,
      disruptions: snapshot.disruptions.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    });
  };

  const updateDisruptionDiscrete = (
    id: string,
    updates: Partial<PhysicalDisruptionEntry>
  ) => {
    onCommitDiscreteSnapshot({
      ...snapshot,
      disruptions: snapshot.disruptions.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    });
  };

  const handleRemoveDisruption = (id: string) => {
    onCommitDiscreteSnapshot({
      ...snapshot,
      disruptions: snapshot.disruptions.filter((d) => d.id !== id),
    });
  };

  const handleDownloadCsvTemplate = () => {
    const blob = new Blob([EPR_CSV_TEMPLATE], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sa_epr_rates_and_pom_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUploadImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyImport = () => {
    const result = parseEprRatesAndPomImport(importText, snapshot.streamRows);
    setImportFeedback({
      updatedCount: result.updatedCount,
      addedCustomCount: result.addedCustomCount,
      warnings: result.warnings,
    });
    if (result.updatedCount > 0 || result.addedCustomCount > 0) {
      onCommitDiscreteSnapshot({
        ...snapshot,
        streamRows: result.nextRows,
      });
    }
  };

  const handleCopyPlainEnglishSummary = async () => {
    const clientName =
      readOnlyParties.corporateClient.trim() || 'Client (Not Specified)';
    const period =
      readOnlyParties.reportingPeriod.trim() || 'Reporting Period Not Specified';

    const rowLines = summary.calculatedRows
      .filter(
        (r) =>
          r.effectiveDivertedTons > 0 ||
          r.row.placedOnMarketTons > 0 ||
          r.estimatedEprCostZar > 0
      )
      .map((r) => {
        const gapSign = r.gapVsTargetTons >= 0 ? '+' : '';
        const recText =
          r.recoveryVsPomPercent !== null
            ? `${r.recoveryVsPomPercent.toFixed(1)}%`
            : 'N/A (No POM)';
        return `- ${r.row.streamName} (${r.row.sawicCode}): Diverted ${formatLedgerTons(r.effectiveDivertedTons)} t [${r.divertedOrigin}] | POM ${formatLedgerTons(r.row.placedOnMarketTons)} t | Target ${r.row.targetPercent}% (${formatLedgerTons(r.targetTonnes)} t) | Gap ${gapSign}${formatLedgerTons(r.gapVsTargetTons)} t | Recovery ${recText} | Est. EPR Cost ${formatZarCurrency(r.estimatedEprCostZar)} [${r.costOrigin}]`;
      });

    const disruptionLines = snapshot.disruptions.map(
      (d) =>
        `- ${d.location || 'Unspecified Site'} (${d.eventType}, ${d.period || 'Period N/A'}): ${d.downtimeDays} days downtime | ${formatZarCurrency(d.financialImpactZar)} | Cause: ${d.persistenceNote || 'No note provided'}`
    );

    const text = [
      `SA EPR & PHYSICAL RISK EXPOSURE SUMMARY (INDICATIVE PLANNING VIEW)`,
      `Client: ${clientName} | Period: ${period}`,
      `Data Sync: Read-Only from General & EPR Diversion Engine (Tier 1 Evidence: ${readOnlySummary.tier1Percentage.toFixed(1)}%)`,
      ``,
      `1. EPR MARKET OBLIGATION & TARGET GAP`,
      `- Total Placed on Market (POM): ${formatLedgerTons(summary.totalPlacedOnMarketTons)} t`,
      `- Total Diverted / Recovered: ${formatLedgerTons(summary.totalEffectiveDivertedTons)} t`,
      `- Net Target Gap: ${summary.totalGapVsTargetTons >= 0 ? '+' : ''}${formatLedgerTons(summary.totalGapVsTargetTons)} t`,
      `- Total Estimated EPR Cost: ${formatZarCurrency(summary.totalEstimatedEprCostZar)}`,
      ...(rowLines.length > 0 ? rowLines : ['- No active EPR stream tonnages logged yet.']),
      ``,
      `2. EL NINO & PHYSICAL DISRUPTION EXPOSURE`,
      `- Events Logged: ${snapshot.disruptions.length} | Total Downtime: ${summary.totalDowntimeDays} days | Total Impact: ${formatZarCurrency(summary.totalDisruptionCostZar)}`,
      ...(disruptionLines.length > 0
        ? disruptionLines
        : ['- No physical disruption events logged.']),
      ``,
      `3. COMBINED INDICATIVE FINANCIAL EXPOSURE`,
      `- Base Combined Exposure: ${formatZarCurrency(summary.baseCombinedExposureZar)}`,
      `- What-If Sensitivity (${snapshot.sensitivityPercent >= 0 ? '+' : ''}${snapshot.sensitivityPercent}%): ${summary.sensitivityDeltaZar < 0 ? '-' : '+'}${formatZarCurrency(Math.abs(summary.sensitivityDeltaZar))}`,
      `- Adjusted Indicative Exposure: ${formatZarCurrency(summary.adjustedCombinedExposureZar)}`,
      ``,
      `Notice: Indicative internal planning & ESG/EPR/IFRS S1-S2 readiness estimate only. PRO rates must be verified against official PRO tariff schedules/invoices. Not a SANAS verification, statutory DFFE/SAWIC/PRO filing, or audited financial statement.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  const renderInfoButton = (topicKey: string, label = 'Explain this metric') => (
    <button
      type="button"
      onClick={() => setActiveInfoKey(topicKey)}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center w-5 h-5 rounded-full text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 bg-white transition-colors cursor-pointer shrink-0"
    >
      <HelpCircle className="w-3.5 h-3.5" />
    </button>
  );

  const activeTopic = activeInfoKey ? INFO_TOPICS[activeInfoKey] : null;

  const eprSharePct =
    summary.baseCombinedExposureZar > 0
      ? (summary.totalEstimatedEprCostZar / summary.baseCombinedExposureZar) * 100
      : 0;
  const disruptionSharePct =
    summary.baseCombinedExposureZar > 0
      ? (summary.totalDisruptionCostZar / summary.baseCombinedExposureZar) * 100
      : 0;

  return (
    <div className="space-y-6 text-slate-800">
      {/* 1. PLAIN-ENGLISH TOP BAR, A-B-C EXPLAINER & ISOLATION CONTROLS */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                <Lock className="w-3.5 h-3.5" />
                Read-Only Downstream View
              </span>
              <span aria-hidden="true">·</span>
              <span>Synced with General Diversion Engine</span>
              <span aria-hidden="true">·</span>
              <span>
                Tier 1 Substantiation: {readOnlySummary.tier1Percentage.toFixed(1)}%
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              EPR Obligation &amp; Physical Risk Exposure
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              Plan South African Section 18 EPR target gaps and El Niño / operational disruption costs using your already-logged diversion tonnes—without altering any weighbridge logs, manifests, or reports.
            </p>
          </div>

          {/* Sub-Tab Switcher + How This Tab Works Button */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold flex-wrap">
              <button
                type="button"
                onClick={() => setSubView('workspace')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  subView === 'workspace'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Workspace
              </button>
              <button
                type="button"
                onClick={() => setSubView('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  subView === 'preview'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A4 PDF Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setSubView('guide')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  subView === 'guide'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Tab Guide &amp; FAQ</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveInfoKey('howItWorks')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />
              <span>How This Tab Works</span>
            </button>
          </div>
        </div>

        {/* Concise A-B-C Explainer Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs border-t border-slate-100 pt-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-900 block">
              A. Auto-Synced Weights (Read-Only)
            </span>
            <p className="text-slate-600 leading-relaxed">
              Diverted tonnes ({formatLedgerTons(summary.totalSyncedEngineTons)} t) auto-update immediately whenever General &amp; EPR entries are confirmed via <strong>photo scan</strong>, <strong>CSV/file upload</strong>, or manual entry. Hazardous Waste stays strictly separate.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-900 block">
              B. Set Market &amp; PRO Fee Rates
            </span>
            <p className="text-slate-600 leading-relaxed">
              Enter Placed on Market (t), Target (%), and verify PRO fee rates (R/t) to reveal target gaps and indicative EPR obligations.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-900 block">
              C. Track Weather &amp; Supply Risks
            </span>
            <p className="text-slate-600 leading-relaxed">
              Log El Niño droughts, floods, power outages, or supply delays to model combined financial exposure in ZAR.
            </p>
          </div>
        </div>

        {/* Tab-Local Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Undo last change inside this tab only"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Redo change inside this tab only"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>

            <button
              type="button"
              onClick={onLoadSampleSaDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006838] hover:bg-[#00522c] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Sample SA Demo Data</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setImportFeedback(null);
                setIsImportModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-700" />
              <span>Upload / Paste CSV or JSON (Rates &amp; POM)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportPDF}
              disabled={isGeneratingPDF}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 disabled:opacity-75 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Generates and downloads an executive A4 PDF of this EPR & Risk Exposure report"
            >
              {isGeneratingPDF ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  <span>{pdfProgressText || 'Generating PDF...'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download / Save PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyPlainEnglishSummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="text-emerald-800">Copied Plain-English Summary</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-600" />
                  <span>Copy Plain-English Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClearTabInputsOnly}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-100 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-800 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Clears only POM, PRO rates, disruptions, and sensitivity in this tab; leaves all General & Hazardous diversion logs untouched"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Tab Inputs (Keep Diversion Data)</span>
            </button>
          </div>
        </div>
      </section>

      {subView === 'preview' ? (
        <div className="space-y-4">
          <div className="no-print bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0"></span>
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Live EPR &amp; Risk A4 Document Preview
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSubView('workspace')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Return to Live Workspace
              </button>
              <button
                type="button"
                onClick={onExportPDF}
                disabled={isGeneratingPDF}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#006838] hover:bg-[#00522c] disabled:opacity-75 text-white text-xs font-bold shadow-sm cursor-pointer"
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
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          <EprExposureReportPreview
            parties={readOnlyParties}
            snapshot={snapshot}
            summary={summary}
            tier1Percentage={readOnlySummary.tier1Percentage}
            readOnlySummary={readOnlySummary}
          />
        </div>
      ) : subView === 'guide' ? (
        /* 5. BUILT-IN "TAB GUIDE & FAQ" SUB-TAB (PLAIN ENGLISH) */
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-bold text-emerald-800 block">
                Plain-English Walkthrough &amp; Calculation Reference
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                EPR &amp; Risk Exposure — Tab Guide &amp; Client FAQ
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSubView('workspace')}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Return to Live Workspace
            </button>
          </div>

          {/* Step-by-Step Guide */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              1. Step-by-Step Guide (Client Walkthrough)
            </h4>
            <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Step 1 — Review Synced Diversion Tonnes
                </strong>
                Your net recovered metric tonnes from the General &amp; EPR Recycling tab appear automatically in column 2 marked{' '}
                <span className="font-mono font-semibold">Synced from Diversion Engine (Read-Only)</span>. No re-typing is needed.
              </li>
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Step 2 — Enter Placed on Market (POM), Targets &amp; PRO Rates
                </strong>
                Type each stream&apos;s Placed on Market (t), verify your PRO Target (%) and Fee Rate (R/t), or paste a CSV/JSON sheet. Every row updates Target Tonnes, Gap, Recovery %, and Estimated EPR Cost immediately.
              </li>
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Step 3 — Log El Niño &amp; Physical Disruptions
                </strong>
                Add real site/route events (drought, flooding, heat/power outages, or supply delays) with city/province context, downtime days, ZAR cost, and a brief note explaining why the disruption persisted.
              </li>
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Step 4 — Stress-Test Sensitivity &amp; Share Summary
                </strong>
                Slide the What-If Sensitivity adjustment (<span className="font-mono">-20%</span> to <span className="font-mono">+50%</span>) to explore fee or weather stress scenarios, then click <strong>Copy Plain-English Summary</strong> for your client or finance meeting.
              </li>
            </ol>
          </div>

          {/* How It Calculates */}
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <h4 className="text-sm font-bold text-slate-900">
              2. How Every Number Is Calculated (Zero-Safe &amp; Deterministic)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">Target Tonnes &amp; Target Gap</strong>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  Target Tonnes = Placed on Market (t) × [Target (%) ÷ 100]
                </p>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  Gap vs. Target (t) = Diverted (t) − Target Tonnes (t)
                </p>
                <p className="text-slate-600">
                  Positive values indicate a recovery surplus; negative values indicate a shortfall still required to meet target.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">Recovery % &amp; Edge-Case Flags</strong>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  Recovery vs. POM (%) = [Diverted (t) ÷ Placed on Market (t)] × 100
                </p>
                <p className="text-slate-600">
                  If Placed on Market is 0, Recovery % safely renders <span className="font-mono">—</span> (never divides by zero). When Diverted exceeds POM, <span className="font-semibold text-amber-900">Check: Exceeds POM</span> alerts you to verify stock/carry-over or POM figures. When Target % or Rate is 0 while tonnage exists, <span className="font-semibold text-amber-900">Needs Rate/Target</span> is shown.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">Estimated EPR Cost &amp; Overrides</strong>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  Est. EPR Cost (ZAR) = Actual Fee Override OR [POM (t) × PRO Rate (R/t)]
                </p>
                <p className="text-slate-600">
                  Entering an Actual Fee Override replaces the calculated POM × Rate figure with your exact invoiced ZAR amount and labels the row <span className="font-mono">Actual Invoice Override</span>.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">Disruption Totals &amp; Combined Exposure</strong>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  Avg Cost/Day = Total Disruption ZAR ÷ Total Downtime Days
                </p>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  Adjusted Exposure = (Est. EPR + Disruption) × [1 + Sensitivity % ÷ 100]
                </p>
                <p className="text-slate-600">
                  Negative or invalid numbers are clamped to 0 so totals never break.
                </p>
              </div>
            </div>
          </div>

          {/* Undo, Redo & Getting Unstuck */}
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <h4 className="text-sm font-bold text-slate-900">
              3. Undo, Redo &amp; Getting Unstuck
            </h4>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2 leading-relaxed">
              <p>
                <strong>Tab-Local Undo &amp; Redo:</strong> Every edit, sample load, CSV/JSON import, row addition/removal, or clear inside this tab pushes onto an isolated Undo/Redo stack. Pressing <strong>Undo</strong> or <strong>Redo</strong> only changes this tab and will <strong>never</strong> touch your General Recycling or Hazardous Waste entries.
              </p>
              <p>
                <strong>Fixing Bad CSV/JSON Uploads:</strong> The importer validates every line before applying changes. If a file has missing columns, bad JSON brackets, or non-numeric cells, it skips only invalid rows and lists exact line-by-line warnings so you can correct them—or download the clean CSV template directly from the import modal.
              </p>
              <p>
                <strong>Resetting Safely:</strong> Clicking <strong>Clear Tab Inputs (Keep Diversion Data)</strong> resets POM, PRO rates, disruptions, and sensitivity back to zero while keeping all your weighbridge weights, manifests, and PDFs 100% intact.
              </p>
            </div>
          </div>

          {/* Client FAQ */}
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <h4 className="text-sm font-bold text-slate-900">
              4. Client &amp; Governance FAQ
            </h4>
            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Q1: Does editing numbers here change our official Diversion Report or weighbridge logs?
                </strong>
                <p className="leading-relaxed">
                  <strong>No.</strong> Data flows strictly one way into this tab (read-only). Even if you enable a temporary &ldquo;Test Scenario&rdquo; recovery override on a stream here, your General &amp; EPR Recycling logs, Tier 1 evidence score, and exported A4 PDF reports remain completely unchanged.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Q2: Where do the PRO / EPR rates (R/t) and Target (%) come from?
                </strong>
                <p className="leading-relaxed">
                  By default, all rates start at <span className="font-mono">0</span> (<span className="font-mono">Needs Rate/Target</span>) so no official PRO invoice or fee schedule is ever guessed or fabricated. If you load the optional <strong>Sample SA Demo Data</strong>, those figures are strictly illustrative planning examples—always verify and enter rates directly from your registered PRO&apos;s active tariff schedule (PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA) or actual invoices.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Q3: How should we log El Niño droughts, flooding, or Eskom/grid disruptions?
                </strong>
                <p className="leading-relaxed">
                  Log only actual observed events or client-confirmed operational impacts—record the real South African city/province or transport corridor, the event type, exact dates, downtime days, estimated ZAR cost (e.g., wet-bale surcharges, tankered wash water, generator fuel, or rerouted haulage), and a short explanation of why the disruption persisted.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block">
                  Q4: Is this an official DFFE/PRO filing or audited IFRS financial statement?
                </strong>
                <p className="leading-relaxed">
                  <strong>No.</strong> This workspace supports internal financial planning, Section 18 EPR readiness, and IFRS S1/S2 physical-risk governance preparation. It is <strong>not</strong> a SANAS-accredited verification, an official DFFE/SAWIC/PRO statutory filing, or an audited financial statement.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* LIVE WORKSPACE VIEW */
        <>
          {/* LIVE SUMMARY STRIP */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Total Placed on Market (POM)
                </span>
                {renderInfoButton('pomCol')}
              </div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                {formatLedgerTons(summary.totalPlacedOnMarketTons)} t
              </div>
              <span className="text-[11px] text-slate-500 block">
                Origin: Client Input · Across {summary.calculatedRows.length} streams
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Total Diverted / Recovered
                </span>
                {renderInfoButton('divertedCol')}
              </div>
              <div className="text-2xl font-extrabold font-mono text-emerald-800 tabular-nums">
                {formatLedgerTons(summary.totalEffectiveDivertedTons)} t
              </div>
              <span className="text-[11px] text-slate-500 block">
                {summary.overallRecoveryVsPomPercent !== null
                  ? `Recovery vs. POM: ${summary.overallRecoveryVsPomPercent.toFixed(1)}% · Tier 1: ${readOnlySummary.tier1Percentage.toFixed(0)}%`
                  : `Read-only engine sync · Tier 1: ${readOnlySummary.tier1Percentage.toFixed(0)}%`}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Net Target Gap (vs. Target Tonnes)
                </span>
                {renderInfoButton('gapCol')}
              </div>
              <div
                className={`text-2xl font-extrabold font-mono tabular-nums ${
                  summary.totalGapVsTargetTons >= 0
                    ? 'text-emerald-800'
                    : 'text-amber-800'
                }`}
              >
                {summary.totalGapVsTargetTons >= 0 ? '+' : ''}
                {formatLedgerTons(summary.totalGapVsTargetTons)} t
              </div>
              <span className="text-[11px] text-slate-600 block">
                Target Tonnes: {formatLedgerTons(summary.totalTargetTonnes)} t ·{' '}
                {summary.totalGapVsTargetTons >= 0 ? 'Net Surplus' : 'Net Shortfall'}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Total Estimated EPR Cost
                </span>
                {renderInfoButton('proRateCol')}
              </div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                {formatZarCurrency(summary.totalEstimatedEprCostZar)}
              </div>
              <span className="text-[11px] text-slate-500 block">
                {summary.rowsNeedingRateOrTargetCount > 0
                  ? `${summary.rowsNeedingRateOrTargetCount} stream(s) need Rate or Target`
                  : 'All active streams rated (Verify PRO invoices)'}
              </span>
            </div>
          </section>

          {/* 2. LIVE-REACTIVE EPR MARKET OBLIGATION & PRO RATE COMPARISON */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    2. EPR Market Obligation &amp; PRO Rate Comparison
                  </h3>
                  {renderInfoButton('proRateCol', 'Explain EPR obligation table')}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Editable reference PRO rates &amp; client Placed on Market tonnes compared live against read-only diverted tonnage.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddCustomStream}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Stream</span>
              </button>
            </div>

            {/* Validation Alerts Strip (Non-intrusive, explicit text + icons) */}
            {(summary.rowsNeedingRateOrTargetCount > 0 ||
              summary.rowsExceedingPomCount > 0) && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center gap-x-5 gap-y-1.5">
                {summary.rowsNeedingRateOrTargetCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>Needs Rate/Target:</strong>{' '}
                      {summary.rowsNeedingRateOrTargetCount} stream(s) have active tonnage with a 0% target or R0/t rate.
                    </span>
                  </span>
                )}
                {summary.rowsExceedingPomCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>Check: Exceeds POM:</strong>{' '}
                      {summary.rowsExceedingPomCount} stream(s) show Diverted &gt; Placed on Market (verify carry-over stock or POM).
                    </span>
                  </span>
                )}
              </div>
            )}

            {/* Main EPR Comparison Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse min-w-[1120px]">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3">Material Stream &amp; PRO Context</th>
                    <th className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <span>Diverted / Recovered (t)</span>
                        {renderInfoButton('divertedCol')}
                      </span>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <span>Placed on Market (t)</span>
                        {renderInfoButton('pomCol')}
                      </span>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <span>Target (%)</span>
                        {renderInfoButton('targetCol')}
                      </span>
                    </th>
                    <th className="py-3 px-3 text-right">Target (t)</th>
                    <th className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <span>Gap vs. Target (t)</span>
                        {renderInfoButton('gapCol')}
                      </span>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <span>Recovery / POM</span>
                        {renderInfoButton('recoveryPctCol')}
                      </span>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <span>PRO Rate (R/t)</span>
                        {renderInfoButton('proRateCol')}
                      </span>
                    </th>
                    <th className="py-3 px-3 text-right">Actual Fee Override (ZAR)</th>
                    <th className="py-3 px-3 text-right">Est. EPR Cost (ZAR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.calculatedRows.map((calc: CalculatedEprStreamRow) => {
                    const { row } = calc;
                    const isEditingOverride =
                      Boolean(editingOverrideRowIds[row.id]) ||
                      row.divertedOverrideTons !== null;

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/70 transition-colors align-top"
                      >
                        {/* Stream Name & Origin */}
                        <td className="py-3 px-3 max-w-[230px]">
                          {row.isCustomStream ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={row.streamName}
                                  onFocus={beginContinuousEdit}
                                  onBlur={commitContinuousEdit}
                                  onChange={(e) =>
                                    updateStreamRowLive(row.id, {
                                      streamName: e.target.value,
                                    })
                                  }
                                  placeholder="Custom stream name"
                                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold text-slate-900"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveStreamRow(row.id)}
                                  title="Remove custom stream"
                                  className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                <input
                                  type="text"
                                  value={row.sawicCode}
                                  onFocus={beginContinuousEdit}
                                  onBlur={commitContinuousEdit}
                                  onChange={(e) =>
                                    updateStreamRowLive(row.id, {
                                      sawicCode: e.target.value,
                                    })
                                  }
                                  placeholder="SAWIC"
                                  className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded font-mono"
                                />
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{row.proContext}</span>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <span className="font-bold text-slate-900 block">
                                {row.streamName}
                              </span>
                              <span className="text-[11px] text-slate-500 block">
                                {row.sawicCode} · {row.proContext}
                              </span>
                            </div>
                          )}

                          {/* Status warnings */}
                          {(calc.needsRateOrTarget || calc.exceedsPom) && (
                            <div className="mt-1.5 space-y-0.5 text-[10px] font-semibold text-amber-900">
                              {calc.needsRateOrTarget && (
                                <div className="flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 shrink-0 text-amber-700" />
                                  <span>Needs Rate/Target</span>
                                </div>
                              )}
                              {calc.exceedsPom && (
                                <div className="flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 shrink-0 text-amber-700" />
                                  <span>Check: Exceeds POM</span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Diverted / Recovered (Read-Only Sync + Optional Tab Scenario Override) */}
                        <td className="py-3 px-3 text-right">
                          <div className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatLedgerTons(calc.effectiveDivertedTons)} t
                          </div>
                          <span className="text-[10px] text-slate-500 block">
                            {calc.divertedOrigin}
                          </span>

                          {isEditingOverride ? (
                            <div className="mt-1.5 flex items-center justify-end gap-1">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={
                                  row.divertedOverrideTons === null
                                    ? ''
                                    : row.divertedOverrideTons
                                }
                                placeholder={String(calc.syncedDivertedTons)}
                                onFocus={beginContinuousEdit}
                                onBlur={commitContinuousEdit}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw.trim() === '') {
                                    updateStreamRowLive(row.id, {
                                      divertedOverrideTons: null,
                                    });
                                    return;
                                  }
                                  const parsed = parseFloat(raw);
                                  updateStreamRowLive(row.id, {
                                    divertedOverrideTons:
                                      Number.isFinite(parsed) && parsed >= 0
                                        ? parsed
                                        : 0,
                                  });
                                }}
                                className="w-20 px-1.5 py-1 bg-amber-50 border border-amber-300 rounded font-mono text-right text-[11px] font-semibold text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOverrideRowIds((prev) => ({
                                    ...prev,
                                    [row.id]: false,
                                  }));
                                  updateStreamRowDiscrete(row.id, {
                                    divertedOverrideTons: null,
                                  });
                                }}
                                className="text-[10px] text-slate-600 hover:text-slate-900 underline cursor-pointer whitespace-nowrap"
                                title="Revert to read-only synced engine tonnes"
                              >
                                Use Synced
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingOverrideRowIds((prev) => ({
                                  ...prev,
                                  [row.id]: true,
                                }))
                              }
                              className="mt-1 text-[10px] text-emerald-800 hover:underline cursor-pointer"
                            >
                              Test scenario (tab only)
                            </button>
                          )}
                        </td>

                        {/* Placed on Market (t) */}
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.placedOnMarketTons || ''}
                            placeholder="0"
                            onFocus={beginContinuousEdit}
                            onBlur={commitContinuousEdit}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateStreamRowLive(row.id, {
                                placedOnMarketTons:
                                  Number.isFinite(parsed) && parsed >= 0
                                    ? parsed
                                    : 0,
                              });
                            }}
                            className="w-24 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-right text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:bg-white tabular-nums"
                          />
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Client Input
                          </span>
                        </td>

                        {/* Target (%) */}
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={row.targetPercent || ''}
                            placeholder="0"
                            onFocus={beginContinuousEdit}
                            onBlur={commitContinuousEdit}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateStreamRowLive(row.id, {
                                targetPercent: Number.isFinite(parsed)
                                  ? Math.min(Math.max(parsed, 0), 100)
                                  : 0,
                              });
                            }}
                            className="w-20 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-right text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:bg-white tabular-nums"
                          />
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Editable Ref.
                          </span>
                        </td>

                        {/* Target Tonnes */}
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                          <span className="font-semibold text-slate-900 block">
                            {formatLedgerTons(calc.targetTonnes)} t
                          </span>
                        </td>

                        {/* Gap vs. Target */}
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          <div
                            className={`font-bold ${
                              calc.gapVsTargetTons >= 0
                                ? 'text-emerald-800'
                                : 'text-amber-800'
                            }`}
                          >
                            {calc.gapVsTargetTons >= 0 ? '+' : '−'}
                            {formatLedgerTons(Math.abs(calc.gapVsTargetTons))} t
                          </div>
                          <span className="text-[10px] font-sans text-slate-500 block">
                            {calc.row.placedOnMarketTons === 0 &&
                            calc.effectiveDivertedTons === 0
                              ? 'No volume'
                              : calc.gapVsTargetTons >= 0
                              ? 'Surplus'
                              : 'Shortfall'}
                          </span>
                        </td>

                        {/* Recovery vs. POM (%) */}
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {calc.recoveryVsPomPercent !== null ? (
                            <>
                              <span
                                className={`font-bold block ${
                                  calc.exceedsPom
                                    ? 'text-amber-800'
                                    : 'text-slate-900'
                                }`}
                              >
                                {calc.recoveryVsPomPercent.toFixed(1)}%
                              </span>
                              <span className="text-[10px] font-sans text-slate-500 block">
                                {calc.exceedsPom ? 'Exceeds POM' : 'of POM'}
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="text-slate-400 font-bold block">—</span>
                              <span className="text-[10px] font-sans text-slate-400 block">
                                Needs POM
                              </span>
                            </>
                          )}
                        </td>

                        {/* PRO / EPR Rate (R/t) */}
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="10"
                            value={row.proRateZarPerTon || ''}
                            placeholder="0"
                            onFocus={beginContinuousEdit}
                            onBlur={commitContinuousEdit}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateStreamRowLive(row.id, {
                                proRateZarPerTon:
                                  Number.isFinite(parsed) && parsed >= 0
                                    ? parsed
                                    : 0,
                              });
                            }}
                            className="w-24 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-right text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:bg-white tabular-nums"
                          />
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Editable Ref. Rate
                          </span>
                        </td>

                        {/* Actual Fee Override (ZAR) */}
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="100"
                            value={
                              row.actualFeeOverrideZar === null
                                ? ''
                                : row.actualFeeOverrideZar
                            }
                            placeholder="Optional"
                            onFocus={beginContinuousEdit}
                            onBlur={commitContinuousEdit}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw.trim() === '') {
                                updateStreamRowLive(row.id, {
                                  actualFeeOverrideZar: null,
                                });
                                return;
                              }
                              const parsed = parseFloat(raw);
                              updateStreamRowLive(row.id, {
                                actualFeeOverrideZar:
                                  Number.isFinite(parsed) && parsed >= 0
                                    ? parsed
                                    : 0,
                              });
                            }}
                            className="w-24 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-right text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:bg-white tabular-nums"
                          />
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Invoiced Override
                          </span>
                        </td>

                        {/* Estimated EPR Cost (ZAR) */}
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          <span className="font-bold text-slate-900 block">
                            {formatZarCurrency(calc.estimatedEprCostZar)}
                          </span>
                          <span className="text-[10px] font-sans text-slate-500 block">
                            {calc.costOrigin}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-900 font-mono tabular-nums">
                  <tr>
                    <td className="py-3 px-3 font-sans uppercase text-xs text-slate-700">
                      EPR Ledger Totals
                    </td>
                    <td className="py-3 px-3 text-right text-emerald-800">
                      {formatLedgerTons(summary.totalEffectiveDivertedTons)} t
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatLedgerTons(summary.totalPlacedOnMarketTons)} t
                    </td>
                    <td className="py-3 px-3 text-right text-slate-500 font-sans font-normal text-[11px]">
                      Weighted
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatLedgerTons(summary.totalTargetTonnes)} t
                    </td>
                    <td
                      className={`py-3 px-3 text-right ${
                        summary.totalGapVsTargetTons >= 0
                          ? 'text-emerald-800'
                          : 'text-amber-800'
                      }`}
                    >
                      {summary.totalGapVsTargetTons >= 0 ? '+' : '−'}
                      {formatLedgerTons(Math.abs(summary.totalGapVsTargetTons))} t
                    </td>
                    <td className="py-3 px-3 text-right">
                      {summary.overallRecoveryVsPomPercent !== null
                        ? `${summary.overallRecoveryVsPomPercent.toFixed(1)}%`
                        : '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-400">—</td>
                    <td className="py-3 px-3 text-right text-slate-400">—</td>
                    <td className="py-3 px-3 text-right text-slate-950">
                      {formatZarCurrency(summary.totalEstimatedEprCostZar)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Unmapped General Streams Notice (e.g. Organic GW 20 or Textiles GW 10/99) */}
            {summary.unmappedGeneralStreams.length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <strong className="text-slate-900">
                    Additional Non-EPR / Optional Streams Synced in General Tab:
                  </strong>{' '}
                  {summary.unmappedGeneralStreams.map((u, i) => (
                    <span key={u.category}>
                      {i > 0 ? ' · ' : ''}
                      {u.category} ({SA_CONVERSION_FACTORS[u.category].sawicCode.split(' ')[0]}{' '}
                      {SA_CONVERSION_FACTORS[u.category].sawicCode.split(' ')[1]}):{' '}
                      <strong className="font-mono">
                        {formatLedgerTons(u.netTons)} t
                      </strong>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {summary.unmappedGeneralStreams.map((u) => (
                    <button
                      key={u.category}
                      type="button"
                      onClick={() =>
                        handlePullUnmappedStream(u.category, u.sawicCode)
                      }
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      + Include {u.category.split(' ')[0]} Row
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              <strong>Rate Verification Reminder:</strong> PRO / EPR rates above are editable reference inputs and must always be verified against active PRO fee schedules (PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA) or official invoices. Temporary &ldquo;Test scenario&rdquo; overrides apply exclusively inside this tab and never write back to your diversion engine.
            </p>
          </section>

          {/* 3. LIVE-REACTIVE EL NINO & PHYSICAL DISRUPTION COST TRACKER */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    3. El Niño &amp; Physical Disruption Cost Tracker
                  </h3>
                  {renderInfoButton(
                    'disruptionSection',
                    'Explain physical disruption tracker'
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Log real weather, water, power, or feedstock disruptions with South African city/province context and persistence notes.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddDisruption}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Disruption Event</span>
              </button>
            </div>

            {snapshot.disruptions.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-2.5">
                <CloudRain className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-800">
                    No Physical Disruption Events Logged Yet
                  </p>
                  <p className="text-xs text-slate-500 max-w-lg mx-auto">
                    Add a real drought, heavy rain washout, extreme heat/power outage, or feedstock delay to quantify operational downtime and ZAR disruption costs alongside EPR obligations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddDisruption}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log First Disruption Event</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {snapshot.disruptions.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-600">
                        Event #{idx + 1} · Client Input
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDisruption(item.id)}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                      <div className="lg:col-span-2">
                        <label className="block text-slate-600 font-semibold mb-1">
                          City / Province / Site or Route
                        </label>
                        <input
                          type="text"
                          maxLength={140}
                          value={item.location}
                          onFocus={beginContinuousEdit}
                          onBlur={commitContinuousEdit}
                          onChange={(e) =>
                            updateDisruptionLive(item.id, {
                              location: e.target.value,
                            })
                          }
                          placeholder="e.g. Durban South Basin, KwaZulu-Natal"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">
                          Weather / Supply Event
                        </label>
                        <select
                          value={item.eventType}
                          onChange={(e) =>
                            updateDisruptionDiscrete(item.id, {
                              eventType: e.target
                                .value as WeatherDisruptionEventType,
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        >
                          {WEATHER_DISRUPTION_EVENTS.map((ev) => (
                            <option key={ev} value={ev}>
                              {ev}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">
                          Period / Dates
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={item.period}
                          onFocus={beginContinuousEdit}
                          onBlur={commitContinuousEdit}
                          onChange={(e) =>
                            updateDisruptionLive(item.id, {
                              period: e.target.value,
                            })
                          }
                          placeholder="e.g. Jan–Mar 2026"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-slate-600 font-semibold mb-1">
                            Downtime (Days)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="3650"
                            step="0.5"
                            value={item.downtimeDays || ''}
                            placeholder="0"
                            onFocus={beginContinuousEdit}
                            onBlur={commitContinuousEdit}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateDisruptionLive(item.id, {
                                downtimeDays:
                                  Number.isFinite(parsed) && parsed >= 0
                                    ? parsed
                                    : 0,
                              });
                            }}
                            className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-right text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 font-semibold mb-1">
                            Est. Impact (ZAR)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="100"
                            value={item.financialImpactZar || ''}
                            placeholder="0"
                            onFocus={beginContinuousEdit}
                            onBlur={commitContinuousEdit}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateDisruptionLive(item.id, {
                                financialImpactZar:
                                  Number.isFinite(parsed) && parsed >= 0
                                    ? parsed
                                    : 0,
                              });
                            }}
                            className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-right text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1 text-xs">
                        Why Disruption Persisted (Root Cause, Backlog, or Operational Delay Note)
                      </label>
                      <input
                        type="text"
                        maxLength={280}
                        value={item.persistenceNote}
                        onFocus={beginContinuousEdit}
                        onBlur={commitContinuousEdit}
                        onChange={(e) =>
                          updateDisruptionLive(item.id, {
                            persistenceNote: e.target.value,
                          })
                        }
                        placeholder="Explain why delays or extra costs continued (e.g. culvert washout, wet-bale surcharges, tankered wash water, generator hire)..."
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Disruption Totals Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Total Downtime (Days)
                </span>
                <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                  {summary.totalDowntimeDays.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}{' '}
                  days
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Total Disruption Cost (ZAR)
                </span>
                <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                  {formatZarCurrency(summary.totalDisruptionCostZar)}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Avg Cost per Day (ZAR/day)
                </span>
                <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                  {summary.avgDisruptionCostPerDayZar !== null
                    ? `${formatZarCurrency(summary.avgDisruptionCostPerDayZar)} / day`
                    : '— (0 downtime days)'}
                </span>
              </div>
            </div>
          </section>

          {/* 4. LIVE-REACTIVE COMBINED FINANCIAL EXPOSURE VIEW */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    4. Combined Indicative Financial Exposure &amp; What-If Sensitivity
                  </h3>
                  {renderInfoButton(
                    'exposureSection',
                    'Explain combined financial exposure'
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Indicative planning &amp; readiness view combining estimated EPR obligation and physical disruption costs.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-600">
                Indicative Planning Figure · Not Audited Financial Statement
              </span>
            </div>

            {/* Equation Breakdown Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-xs font-semibold text-slate-500 block">
                  Estimated EPR Cost
                </span>
                <span className="text-xl font-extrabold font-mono text-slate-900 tabular-nums block">
                  {formatZarCurrency(summary.totalEstimatedEprCostZar)}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {summary.baseCombinedExposureZar > 0
                    ? `${eprSharePct.toFixed(1)}% of base exposure`
                    : '0.0%'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-xs font-semibold text-slate-500 block">
                  El Niño &amp; Disruption Cost
                </span>
                <span className="text-xl font-extrabold font-mono text-slate-900 tabular-nums block">
                  {formatZarCurrency(summary.totalDisruptionCostZar)}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {summary.baseCombinedExposureZar > 0
                    ? `${disruptionSharePct.toFixed(1)}% of base exposure`
                    : '0.0%'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-xs font-semibold text-slate-500 block">
                  Base Combined Exposure
                </span>
                <span className="text-xl font-extrabold font-mono text-slate-900 tabular-nums block">
                  {formatZarCurrency(summary.baseCombinedExposureZar)}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  EPR Cost + Physical Disruption Cost
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#0F172A] text-white space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-300">
                    Adjusted Indicative Exposure
                  </span>
                  <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <span className="text-xl sm:text-2xl font-extrabold font-mono text-emerald-400 tabular-nums block">
                  {formatZarCurrency(summary.adjustedCombinedExposureZar)}
                </span>
                <span className="text-[11px] text-slate-300 font-mono tabular-nums block">
                  Sensitivity ({snapshot.sensitivityPercent >= 0 ? '+' : ''}
                  {snapshot.sensitivityPercent}%):{' '}
                  {summary.sensitivityDeltaZar < 0 ? '−' : '+'}
                  {formatZarCurrency(Math.abs(summary.sensitivityDeltaZar))}
                </span>
              </div>
            </div>

            {/* Proportion Bar */}
            {summary.baseCombinedExposureZar > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-medium">
                  <span>Exposure Composition</span>
                  <span className="font-mono tabular-nums">
                    EPR {eprSharePct.toFixed(0)}% · Physical Disruption{' '}
                    {disruptionSharePct.toFixed(0)}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex border border-slate-200">
                  <div
                    className="bg-[#006838] h-full transition-all"
                    style={{ width: `${eprSharePct}%` }}
                    title={`Estimated EPR Cost: ${eprSharePct.toFixed(1)}%`}
                  />
                  <div
                    className="bg-amber-600 h-full transition-all"
                    style={{ width: `${disruptionSharePct}%` }}
                    title={`Physical Disruption Cost: ${disruptionSharePct.toFixed(1)}%`}
                  />
                </div>
              </div>
            )}

            {/* Live What-If Sensitivity Slider (-20% to +50%) */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-bold text-slate-900">
                    What-If Sensitivity Adjustment (%):{' '}
                    <span className="font-mono text-emerald-800">
                      {snapshot.sensitivityPercent >= 0 ? '+' : ''}
                      {snapshot.sensitivityPercent}%
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {[-20, -10, 0, 10, 25, 50].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onCommitDiscreteSnapshot({
                          ...snapshot,
                          sensitivityPercent: preset,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                        snapshot.sensitivityPercent === preset
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {preset >= 0 ? `+${preset}%` : `${preset}%`}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="range"
                min={-20}
                max={50}
                step={1}
                value={snapshot.sensitivityPercent}
                aria-label="What-If Sensitivity Adjustment Percentage"
                onPointerDown={beginContinuousEdit}
                onPointerUp={commitContinuousEdit}
                onKeyUp={commitContinuousEdit}
                onChange={(e) =>
                  onUpdateLiveSnapshot({
                    ...snapshot,
                    sensitivityPercent: Number(e.target.value),
                  })
                }
                className="w-full accent-[#006838] cursor-pointer"
              />

              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>−20% (Favourable / Rebate)</span>
                <span>0% (Base)</span>
                <span>+25% (Severe Tariff / Weather Stress)</span>
                <span>+50% (Extreme Stress)</span>
              </div>
            </div>

            {/* Governance Boundary Notice */}
            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-700 flex items-start gap-2.5 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
              <div>
                <strong>Indicative Planning &amp; Readiness Scope:</strong> This combined exposure view supports internal financial planning, Section 18 EPR readiness, and IFRS S1/S2 physical-risk governance. It is <strong>not</strong> a SANAS verification, official DFFE/SAWIC/PRO filing, or audited financial statement, and does not alter any existing diversion figures.
              </div>
            </div>
          </section>

          {/* 5. IFRS S2 4-PILLAR DISCLOSURE READINESS SCORECARD */}
          <IfrsReadinessCard result={ifrsReadiness} />
        </>
      )}

      {/* Hidden printable A4 report mounted off-screen when not in A4 PDF Preview mode so PDF Export works from any sub-view */}
      {subView !== 'preview' && (
        <div className="hidden print:block">
          <EprExposureReportPreview
            parties={readOnlyParties}
            snapshot={snapshot}
            summary={summary}
            tier1Percentage={readOnlySummary.tier1Percentage}
            readOnlySummary={readOnlySummary}
          />
        </div>
      )}

      {/* CLICKABLE INFO POP-UP MODAL */}
      {activeTopic && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setActiveInfoKey(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="info-modal-title"
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-slate-200 shadow-xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-800 block">
                  {activeTopic.origin}
                </span>
                <h4
                  id="info-modal-title"
                  className="text-base font-extrabold text-slate-900 mt-0.5"
                >
                  {activeTopic.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfoKey(null)}
                aria-label="Close explanation"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeTopic.formula && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-900 leading-relaxed">
                {activeTopic.formula}
              </div>
            )}

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {activeTopic.explanation}
            </p>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveInfoKey(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV / JSON UPLOAD & PASTE MODAL */}
      {isImportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setIsImportModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-modal-title"
            className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 border border-slate-200 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4
                  id="import-modal-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  Upload / Paste CSV or JSON (PRO Rates &amp; Placed on Market)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Updates only this tab&apos;s POM, Target %, PRO Rate (R/t), and Fee Overrides—never modifies your diversion weights.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                aria-label="Close import modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV Template</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-emerald-700" />
                <span>Choose .CSV or .JSON File</span>
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,.json"
                  onChange={handleUploadImportFile}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setImportText(EPR_CSV_TEMPLATE)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Load Example CSV into Box
              </button>
            </div>

            <textarea
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`CSV format:\nStream, Placed on Market (t), Target (%), PRO Rate (R/t), Actual Fee Override (ZAR)\nPET Plastic, 28, 58, 1450, \n\nOr JSON array:\n[{"streamName":"PET Plastic","placedOnMarketTons":28,"targetPercent":58,"proRateZarPerTon":1450}]`}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />

            {importFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  importFeedback.warnings.length > 0
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Updated {importFeedback.updatedCount} existing stream(s), added{' '}
                    {importFeedback.addedCustomCount} custom stream(s).
                  </span>
                </div>
                {importFeedback.warnings.length > 0 && (
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                    {importFeedback.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleApplyImport}
                className="px-4 py-2 rounded-xl bg-[#006838] hover:bg-[#00522c] text-white text-xs font-bold cursor-pointer"
              >
                Apply Import to Tab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
