import React, { useState } from 'react';
import { ReportParties } from '../types/report';
import {
  WeeeBatchEntry,
  WeeeSawicCode,
  WeeeSizeCategory,
  WeeeSizePomRow,
  WEEE_COMPONENT_FACTORS,
  WEEE_SIZE_CATEGORY_META,
} from '../types/weee';
import {
  calculateWeeeBatchMetrics,
  calculateWeeeSummary,
  createBlankWeeeBatchEntry,
} from '../utils/weeeCalculator';
import { formatAirspaceM3, formatKgValue, formatLedgerTons } from '../utils/formatters';
import { WeeeReportPreview } from './WeeeReportPreview';
import {
  Cpu,
  Plus,
  Trash2,
  Sparkles,
  RotateCcw,
  Download,
  Loader2,
  Printer,
  HelpCircle,
  X,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ArrowRight,
  SplitSquareVertical,
  Edit3,
  Eye,
  ShieldAlert,
} from 'lucide-react';

interface WeeePortalProps {
  parties: ReportParties;
  batches: WeeeBatchEntry[];
  sizePomRows: WeeeSizePomRow[];
  onPartiesChange: (updates: Partial<ReportParties>) => void;
  onBatchesChange: (updated: WeeeBatchEntry[]) => void;
  onSizePomChange: (updated: WeeeSizePomRow[]) => void;
  onLoadSample: () => void;
  onResetBlank: () => void;
  onExportPDF: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
  onNavigateToHazardous: () => void;
}

const SAWIC_WEEE_CODES: WeeeSawicCode[] = [
  'GW1801 — Large Appliances (De-Polluted > 100 cm)',
  'GW1802 — IT & Telecoms Equipment (De-Polluted)',
  'GW1803 — Consumer Electronics & Screens (De-Polluted)',
  'GW1804 — Small Household & Commercial EEE (De-Polluted)',
  'GW18 — General De-Polluted WEEE',
  'HW19 — Hazardous / Unstripped Whole WEEE (0% Credit Gate)',
];

const SIZE_CATEGORIES: WeeeSizeCategory[] = [
  'Small Equipment (< 50 cm)',
  'Medium Equipment (50–100 cm)',
  'Large Equipment (> 100 cm)',
];

type HelpTopicKey =
  | 'depollution_gate'
  | 'size_categories'
  | 'decoupling'
  | 'component_mass_balance'
  | 'certificates'
  | 'hazardous_handover';

const HELP_TOPICS: Record<
  HelpTopicKey,
  { title: string; subtitle: string; body: string[]; example?: string }
> = {
  depollution_gate: {
    title: 'SAWIC GW18 vs. HW19 & The 0% Diversion Credit Gate',
    subtitle: 'NEM:WA GN R.634 / GN R.635 Landfill Prohibition Compliance',
    body: [
      'Unstripped whole electronics (HW19) contain hazardous substances such as lithium-ion or lead-acid batteries, mercury backlights, CRT leaded glass, PCB capacitors, and brominated flame-retardant (BFR) plastics.',
      'Under South African Waste Classification and Management Regulations (GN R.634 & GN R.635), un-depolluted or unassessed HW19 WEEE is strictly locked at 0% landfill diversion credit and 0 tCO2e credit.',
      'To unlock diversion credit, the batch must be physically de-polluted by removing hazardous parts, reclassified to a De-Polluted GW18 / GW1801–GW1804 code, and backed by calibrated weighbridge + beneficiation certificates.',
    ],
    example:
      'Example: A 1,200 kg batch of unstripped HW19 monitors shows 0 kg Credited Diverted until de-pollution is confirmed and certificates are attached.',
  },
  size_categories: {
    title: 'DFFE Section 18 EPR Size Categories (GN R.1185) & Bulk Density',
    subtitle: 'Measuring Longest External Edge & Equipment Landfill Airspace',
    body: [
      'Under South Africa’s Section 18 EPR regulations for Electrical & Electronic Equipment (GN R.1185), equipment is grouped by longest external dimension: Small (< 50 cm), Medium (50–100 cm), and Large (> 100 cm).',
      'Unlike dense paper bales or crushed cullet, hollow appliances and IT hardware displace large volumes of municipal landfill airspace per tonne: 0.35 t/m3 (Small), 0.25 t/m3 (Medium), and 0.15 t/m3 (Large).',
      'Airspace Saved (m3) = Credited De-Polluted Tonnes ÷ Equipment Bulk Density (t/m3).',
    ],
    example:
      'Example: 1.000 t of Large Appliances at 0.15 t/m3 saves 1.000 ÷ 0.15 = 6.67 m3 of municipal airspace.',
  },
  decoupling: {
    title: 'Portable Batteries & Lighting Sub-Stream Decoupling',
    subtitle: 'Preventing Double-Counting Across Adjacent Section 18 EPR Notices',
    body: [
      'In South Africa, Portable Batteries and Fluorescent/LED Lighting are governed by their own separate Section 18 EPR Notices and PRO recovery targets.',
      'When technicians strip portable batteries or fluorescent/LED tubes out of incoming WEEE batches, entering their mass here automatically deducts those kilograms from the parent GW18/HW19 batch.',
      'Formula: Parent Net WEEE (kg) = Gross Intake (kg) − Portable Batteries (kg) − Lighting (kg). This guarantees PRO targets reconcile cleanly without double-counting.',
    ],
    example:
      'Example: 2,500 kg gross IT intake minus 120 kg extracted Li-ion batteries and 30 kg lighting tubes leaves 2,350 kg net parent WEEE.',
  },
  component_mass_balance: {
    title: 'Closed-Loop Component Recovery & Embodied Carbon',
    subtitle: 'Ferrous, Copper, Aluminium, PCBs & Polymers (DFFE / IPCC)',
    body: [
      'A true WEEE audit reconciles every kilogram of incoming weighbridge mass into outputs: Decoupled Batteries/Lighting + Recovered Metals (Ferrous, Copper, Aluminium, PCBs) + Recovered Polymers/Glass (ABS, HIPS, PC) + Hazardous Class A Fraction + Processing Residue.',
      'Because South Africa’s grid emission factor is high (DFFE 2024 NGGEF 0.960 tCO2e/MWh), recycling primary-intensive metals extracted from electronics—especially Aluminium (9.20 tCO2e/t), Copper (4.20 tCO2e/t), and Precious-Metal PCBs (16.50 tCO2e/t)—delivers substantial avoided emissions compared to raw mining and smelting.',
    ],
  },
  certificates: {
    title: 'Required SA WEEE Chain-of-Custody Certificates',
    subtitle: 'No Certificate = 0% Diversion Credit',
    body: [
      '1. Calibrated Weighbridge Intake Ticket #: Proves exact gross incoming weight.',
      '2. Licensed WEEE Recycler / Facility Name: Identifies the compliant dismantling facility.',
      '3. Beneficiation / Safe Disposal Certificate #: Required to verify downstream metal, PCB, and polymer recovery.',
      '4. Hazardous Manifest # (when Hazardous Fraction > 0 kg or HW19): Required under GN R.634 for Class A hazardous disposal of leaking batteries, mercury lamps, or CRT glass.',
    ],
  },
  hazardous_handover: {
    title: 'Automatic Handover to Class A Hazardous Disposal Workflow',
    subtitle: 'Cross-Module Sync with Zero Diversion Credit',
    body: [
      'Whenever dismantled hazardous residues (e.g., swelling Li-ion cells, leaking lead-acid batteries, CRT funnel glass, or mercury backlights) are entered in the Hazardous Dismantled Fraction (kg) field, this module automatically routes ONLY that residue mass into the Hazardous Waste Portal.',
      'In the Hazardous Waste Portal, the residue is locked to "Licensed Hazardous Landfill Disposal" (Type 1 Class A Containment) with 0% diversion credit and 0 CO2e recovery credit so it can never inflate recycling figures.',
    ],
  },
};

type GuidedStepFilter = 'all' | 1 | 2 | 3 | 4;

export const WeeePortal: React.FC<WeeePortalProps> = ({
  parties,
  batches,
  sizePomRows,
  onPartiesChange,
  onBatchesChange,
  onSizePomChange,
  onLoadSample,
  onResetBlank,
  onExportPDF,
  isGeneratingPDF = false,
  pdfProgressText = '',
  onNavigateToHazardous,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'form' | 'report'>('split');
  const [guidedStep, setGuidedStep] = useState<GuidedStepFilter>('all');
  const [activeHelpTopic, setActiveHelpTopic] = useState<HelpTopicKey | null>(null);

  const summary = calculateWeeeSummary(batches, sizePomRows);

  const handleAddBatch = () => {
    onBatchesChange([...batches, createBlankWeeeBatchEntry()]);
  };

  const handleUpdateBatch = (id: string, updates: Partial<WeeeBatchEntry>) => {
    onBatchesChange(
      batches.map((b) => {
        if (b.id !== id) return b;
        const next = { ...b, ...updates };
        if (updates.sawicCode && updates.sawicCode.startsWith('HW19')) {
          next.isDepolluted = false;
        }
        return next;
      })
    );
  };

  const handleRemoveBatch = (id: string) => {
    const remaining = batches.filter((b) => b.id !== id);
    onBatchesChange(remaining.length > 0 ? remaining : [createBlankWeeeBatchEntry()]);
  };

  const handleUpdateSizePom = (
    sizeCategory: WeeeSizeCategory,
    updates: Partial<WeeeSizePomRow>
  ) => {
    onSizePomChange(
      sizePomRows.map((row) =>
        row.sizeCategory === sizeCategory ? { ...row, ...updates } : row
      )
    );
  };

  const HelpButton: React.FC<{ topic: HelpTopicKey; label?: string }> = ({
    topic,
    label,
  }) => (
    <button
      type="button"
      onClick={() => setActiveHelpTopic(topic)}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-950 text-[10px] font-bold cursor-pointer transition-colors"
      title={`Info: ${HELP_TOPICS[topic].title}`}
      aria-label={`Help: ${HELP_TOPICS[topic].title}`}
    >
      <HelpCircle className="w-3 h-3 text-emerald-700" />
      {label ? <span>{label}</span> : <span>?</span>}
    </button>
  );

  const showStep = (step: 1 | 2 | 3 | 4) =>
    guidedStep === 'all' || guidedStep === step;

  const autoRoutedBatchesCount = batches.filter(
    (b) => (Number(b.hazardousFractionKg) || 0) > 0
  ).length;

  return (
    <div className="space-y-5">
      {/* Top Action Toolbar */}
      <div className="no-print bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold shrink-0">
            <Cpu className="w-3.5 h-3.5 text-emerald-700" />
            <span>E-Waste (WEEE) Module</span>
          </div>
          <span className="text-xs text-slate-600">
            GW18 / HW19 De-Pollution Gate · Sec. 18 GN R.1185 · Closed-Loop Mass Balance
          </span>
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">|</span>
          <span className="text-xs font-mono text-slate-800 font-semibold tabular-nums whitespace-nowrap">
            {summary.totalCreditedDivertedTonnes > 0 && summary.totalCreditedDivertedTonnes < 1
              ? `${formatKgValue(summary.totalCreditedDivertedKg)} kg`
              : `${formatLedgerTons(summary.totalCreditedDivertedTonnes)} t`}{' '}
            Credited · {formatKgValue(summary.totalHazardousHandoverKg)} kg Class A Handover
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>Load Sample WEEE Demo</span>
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
            onClick={onExportPDF}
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

          <button
            type="button"
            onClick={() => window.print()}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Guided 4-Step Walkthrough Bar + View Switcher */}
      <div className="no-print bg-white rounded-2xl px-4 py-3 border border-slate-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-bold text-slate-900 mr-1">Guided Flow:</span>
          {(
            [
              ['all', 'All Steps'],
              [1, '1. Batch & Weighbridge'],
              [2, '2. De-Pollution Gate'],
              [3, '3. EPR Size & Decoupling'],
              [4, '4. Components & Certs'],
            ] as [GuidedStepFilter, string][]
          ).map(([stepVal, stepLabel]) => (
            <button
              key={String(stepVal)}
              type="button"
              onClick={() => setGuidedStep(stepVal)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                guidedStep === stepVal
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {stepLabel}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold shrink-0 self-start lg:self-auto">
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
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Report</span>
          </button>
        </div>
      </div>

      {/* Live Cross-Module Hazardous Handover Banner */}
      <div className="no-print bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
          <div className="text-slate-800 leading-relaxed">
            <strong className="text-amber-950">
              Cross-Module Hazardous Handover Link Active:
            </strong>{' '}
            {summary.totalHazardousHandoverKg > 0 ? (
              <>
                <strong>{formatKgValue(summary.totalHazardousHandoverKg)} kg</strong>{' '}
                of separated hazardous WEEE residue across{' '}
                <strong>{autoRoutedBatchesCount}</strong> batch
                {autoRoutedBatchesCount === 1 ? '' : 'es'} is automatically routed into the{' '}
                <strong>Hazardous Waste Portal (Class A Disposal · 0% Diversion Credit)</strong>.
              </>
            ) : (
              <>
                Enter any dismantled hazardous fraction (e.g., leaking batteries, CRT glass, mercury lamps) in Step 4 to automatically route it into the Class A Hazardous Waste workflow with 0% diversion credit.
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <HelpButton topic="hazardous_handover" label="How Handover Works" />
          <button
            type="button"
            onClick={onNavigateToHazardous}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
          >
            <span>Open Hazardous Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split / Focused Layout */}
      <div
        className={`grid gap-8 items-start ${
          viewMode === 'split'
            ? 'grid-cols-1 xl:grid-cols-12'
            : 'grid-cols-1 max-w-5xl mx-auto'
        }`}
      >
        {/* LEFT COLUMN: INPUTS */}
        <div
          className={`no-print space-y-6 ${
            viewMode === 'split'
              ? 'xl:col-span-5'
              : viewMode === 'form'
              ? 'block'
              : 'hidden'
          }`}
        >
          {/* Report Header / Parties Card (Shown in Step 1 or All) */}
          {showStep(1) && (
            <section className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Client, WEEE Recycler &amp; Reporting Header
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Blank by default — enter client details or load the Sample WEEE Demo
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Corporate Client / Generator
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={parties.corporateClient}
                    onChange={(e) =>
                      onPartiesChange({ corporateClient: e.target.value })
                    }
                    placeholder="Enter corporate client name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Licensed WEEE Recycler / Dismantler
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={parties.recyclerName}
                    onChange={(e) =>
                      onPartiesChange({ recyclerName: e.target.value })
                    }
                    placeholder="Enter licensed recycler name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Site / Province
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={parties.siteProvince}
                    onChange={(e) =>
                      onPartiesChange({ siteProvince: e.target.value })
                    }
                    placeholder="e.g. Midrand, Gauteng"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reporting Period
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={parties.reportingPeriod}
                    onChange={(e) =>
                      onPartiesChange({ reportingPeriod: e.target.value })
                    }
                    placeholder="e.g. Q3 2026 (Jul–Sep)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>
              </div>
            </section>
          )}

          {/* STEP 3 GLOBAL PANEL: DFFE SECTION 18 EPR BY EQUIPMENT SIZE */}
          {showStep(3) && (
            <section className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0">
                    3A
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        DFFE Section 18 EPR Size Targets (GN R.1185)
                      </h3>
                      <HelpButton topic="size_categories" />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Track Placed-on-Market (POM) vs. Credited Recycled tonnes across Small, Medium &amp; Large EEE
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {sizePomRows.map((row) => {
                  const meta = WEEE_SIZE_CATEGORY_META[row.sizeCategory];
                  const summaryRow = summary.sizeRows.find(
                    (s) => s.sizeCategory === row.sizeCategory
                  );
                  return (
                    <div
                      key={row.sizeCategory}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {row.sizeCategory}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {meta.measurementRule} · Density: {meta.bulkDensityTonPerM3.toFixed(2)} t/m3
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-emerald-800">
                          Credited: {(summaryRow?.creditedDivertedTonnes ?? 0).toFixed(3)} t
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                            Placed on Market (POM t)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.placedOnMarketTons || ''}
                            placeholder="0.00"
                            onChange={(e) =>
                              handleUpdateSizePom(row.sizeCategory, {
                                placedOnMarketTons: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                            Section 18 Target (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="any"
                            value={row.targetPercent || ''}
                            placeholder={`Ref: ${meta.defaultTargetPercent}%`}
                            onChange={(e) =>
                              handleUpdateSizePom(row.sizeCategory, {
                                targetPercent: Math.min(
                                  100,
                                  Math.max(0, Number(e.target.value) || 0)
                                ),
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* BATCH CARDS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                WEEE Processing &amp; Dismantling Batches ({batches.length})
              </span>
              <button
                type="button"
                onClick={handleAddBatch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add WEEE Batch</span>
              </button>
            </div>

            {batches.map((batch, idx) => {
              const m = calculateWeeeBatchMetrics(batch);
              return (
                <section
                  key={batch.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm space-y-4"
                >
                  {/* Batch Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-500">
                        WEEE #{idx + 1}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {batch.batchRef.trim() || 'Untitled WEEE Batch'}
                      </span>
                      {m.diversionGatePassed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>GW18 Credited ({formatKgValue(m.creditedDivertedKg)} kg)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold">
                          <Lock className="w-3 h-3" />
                          <span>0% Diversion Credit</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveBatch(batch.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Remove batch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Gate Banner */}
                  <div
                    className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
                      m.diversionGatePassed
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/70 border-amber-200 text-amber-950'
                    }`}
                  >
                    <strong>De-Pollution &amp; Compliance Gate:</strong> {m.gateReason}
                  </div>

                  {/* STEP 1: Batch & Weighbridge Intake */}
                  {showStep(1) && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                          Step 1 — Batch &amp; Weighbridge Intake
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Batch Reference #
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={batch.batchRef}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, { batchRef: e.target.value })
                            }
                            placeholder="e.g. WEEE-2026-Q3-01"
                            className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Generator / Origin Site
                          </label>
                          <input
                            type="text"
                            maxLength={140}
                            value={batch.generatorSite}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                generatorSite: e.target.value,
                              })
                            }
                            placeholder="e.g. Johannesburg IT Hub"
                            className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Gross Weighbridge Intake (kg)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={batch.grossIntakeKg || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                grossIntakeKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Equipment Size Category (GN R.1185)
                          </label>
                          <select
                            value={batch.sizeCategory}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                sizeCategory: e.target.value as WeeeSizeCategory,
                              })
                            }
                            className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                          >
                            {SIZE_CATEGORIES.map((sc) => (
                              <option key={sc} value={sc}>
                                {sc} ({WEEE_SIZE_CATEGORY_META[sc].bulkDensityTonPerM3.toFixed(2)} t/m3)
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: De-Pollution & SAWIC GW18/HW19 Check */}
                  {showStep(2) && (
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                          Step 2 — SAWIC Classification &amp; De-Pollution Gate
                        </span>
                        <HelpButton topic="depollution_gate" label="HW19 0% Rule" />
                      </div>
                      <div className="grid grid-cols-1 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            SAWIC WEEE Code (GW1801–GW1804 De-Polluted vs. HW19 Unstripped)
                          </label>
                          <select
                            value={batch.sawicCode}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                sawicCode: e.target.value as WeeeSawicCode,
                              })
                            }
                            className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                          >
                            {SAWIC_WEEE_CODES.map((code) => (
                              <option key={code} value={code}>
                                {code}
                              </option>
                            ))}
                          </select>
                        </div>

                        <label
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer select-none ${
                            batch.sawicCode.startsWith('HW19')
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                              : batch.isDepolluted
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                              : 'bg-slate-50 border-slate-300 text-slate-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={batch.sawicCode.startsWith('HW19')}
                            checked={batch.isDepolluted && !batch.sawicCode.startsWith('HW19')}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                isDepolluted: e.target.checked,
                              })
                            }
                            className="w-4 h-4 accent-emerald-700 mt-0.5 rounded shrink-0"
                          />
                          <div className="text-[11px] leading-relaxed">
                            <strong className="block">
                              De-Pollution Gate Confirmation (GN R.634 / R.635)
                            </strong>
                            Confirm all batteries, mercury lamps/backlights, CRT glass, PCB capacitors, and BFR-containing fractions have been physically separated prior to GW18 beneficiation.
                          </div>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Battery & Lighting Decoupling */}
                  {showStep(3) && (
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                          Step 3B — Adjacent EPR Sub-Stream Decoupling
                        </span>
                        <HelpButton topic="decoupling" label="Why Deducted?" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Portable Batteries Extracted (kg)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={batch.portableBatteriesKg || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                portableBatteriesKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Fluorescent / LED Lighting (kg)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={batch.lightingKg || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                lightingKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            Net Parent WEEE Mass
                          </span>
                          <span className="font-mono font-bold text-slate-950 text-xs">
                            {formatKgValue(m.parentWeeeNetKg)} kg ({m.parentWeeeNetTonnes.toFixed(3)} t)
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: Closed-Loop Components, Hazardous Fraction & Certificates */}
                  {showStep(4) && (
                    <div className="space-y-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                          Step 4 — Component Mass Balance &amp; Certificates
                        </span>
                        <div className="flex items-center gap-1.5">
                          <HelpButton topic="component_mass_balance" label="Mass Balance" />
                          <HelpButton topic="certificates" label="Certificates" />
                        </div>
                      </div>

                      {/* Component Inputs */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        {WEEE_COMPONENT_FACTORS.map((factor) => (
                          <div key={factor.key}>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1 truncate" title={factor.label}>
                              {factor.label.split(' (')[0]} (kg)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={batch[factor.key] || ''}
                              placeholder="0"
                              onChange={(e) =>
                                handleUpdateBatch(batch.id, {
                                  [factor.key]: Math.max(0, Number(e.target.value) || 0),
                                } as Partial<WeeeBatchEntry>)
                              }
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                            />
                          </div>
                        ))}

                        <div>
                          <label className="block text-[10px] font-bold text-amber-900 mb-1">
                            Hazardous Class A Fraction (kg)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={batch.hazardousFractionKg || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                hazardousFractionKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-amber-50/60 border border-amber-300 rounded-lg font-mono font-bold text-xs text-amber-950"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                            Processing Residue / Fluff (kg)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={batch.processingResidueKg || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                processingResidueKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                      </div>

                      {/* Mass-Balance Variance Status */}
                      <div
                        className={`p-2.5 rounded-lg border text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 ${
                          m.grossIntakeKg <= 0
                            ? 'bg-slate-50 border-slate-200 text-slate-500'
                            : m.isMassBalanced
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                        }`}
                      >
                        <span>
                          Accounted: {formatKgValue(m.totalAccountedKg)} /{' '}
                          {formatKgValue(m.grossIntakeKg)} kg
                        </span>
                        <span className="font-bold">
                          {m.grossIntakeKg <= 0
                            ? 'Awaiting intake weight'
                            : m.isMassBalanced
                            ? 'Closed-Loop Balanced (±0.5 kg)'
                            : `Unreconciled Variance: ${m.massBalanceVarianceKg >= 0 ? '+' : ''}${formatKgValue(m.massBalanceVarianceKg)} kg`}
                        </span>
                      </div>

                      {/* Certificates Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Weighbridge Intake Ticket #
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={batch.weighbridgeTicketNo}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                weighbridgeTicketNo: e.target.value,
                              })
                            }
                            placeholder="Required for diversion credit"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Licensed WEEE Receiving Facility
                          </label>
                          <input
                            type="text"
                            maxLength={140}
                            value={batch.receivingFacility}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                receivingFacility: e.target.value,
                              })
                            }
                            placeholder="Licensed dismantling facility"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Beneficiation / Safe Disposal Cert #
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={batch.beneficiationCertNo}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                beneficiationCertNo: e.target.value,
                              })
                            }
                            placeholder="Required for GW18 credit"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Hazardous Class A Manifest #
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={batch.hazardousManifestRef}
                            onChange={(e) =>
                              handleUpdateBatch(batch.id, {
                                hazardousManifestRef: e.target.value,
                              })
                            }
                            placeholder={
                              m.requiresHazardousManifest
                                ? 'Required for Hazardous Fraction / HW19'
                                : 'Optional if 0 kg hazardous residue'
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE REPORT PREVIEW */}
        <div
          className={`w-full ${
            viewMode === 'split'
              ? 'xl:col-span-7'
              : viewMode === 'report'
              ? 'block'
              : 'hidden'
          }`}
        >
          <WeeeReportPreview
            parties={parties}
            batches={batches}
            sizePomRows={sizePomRows}
            onExportPDF={onExportPDF}
            isGeneratingPDF={isGeneratingPDF}
            pdfProgressText={pdfProgressText}
          />
        </div>
      </div>

      {/* CLICKABLE ? INFO POP-UP MODAL */}
      {activeHelpTopic && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setActiveHelpTopic(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-950">
                  {HELP_TOPICS[activeHelpTopic].title}
                </h4>
                <p className="text-[11px] font-mono text-emerald-800 mt-0.5">
                  {HELP_TOPICS[activeHelpTopic].subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveHelpTopic(null)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              {HELP_TOPICS[activeHelpTopic].body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              {HELP_TOPICS[activeHelpTopic].example && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-[11px]">
                  {HELP_TOPICS[activeHelpTopic].example}
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveHelpTopic(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
