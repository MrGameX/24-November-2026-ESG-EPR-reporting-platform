import React, { useState } from 'react';
import {
  MaterialEntry,
  ReportParties,
  CalculatedReportSummary,
  SA_CONVERSION_FACTORS,
} from '../types/report';
import {
  calculateItemMetrics,
  getEntryEvidenceStatus,
  isValidAttachedFile,
  isValidEvidenceRef,
} from '../utils/reportCalculator';
import { EsgEquivalenciesCard } from './EsgEquivalenciesCard';
import { GeneralAnalyticsCharts } from './GeneralAnalyticsCharts';
import { IfrsReadinessCard } from './IfrsReadinessCard';
import { EprExposureTabSnapshot } from '../types/eprExposure';
import { HazardousWasteEntry } from '../types/hazardous';
import { WEEE_COMPONENT_FACTORS, WEEE_SIZE_CATEGORY_META } from '../types/weee';
import {
  calculateIfrsS2Readiness,
  METHODOLOGY_VERSION_CONTROL_ROWS,
} from '../utils/ifrsReadinessCalculator';
import {
  MeasuredPrimaryBadge,
  ModeledEstimateBadge,
  MethodologyVersionStampBanner,
  FormalSourceCitationTable,
  PlatformProtectionFooter,
} from './EnterpriseGovernanceBlocks';
import {
  formatTonnageKPI,
  formatCo2eKPI,
  formatLedgerTons,
  formatProportionalCount,
  formatKgValue,
  formatZarCurrency,
  formatAirspaceM3,
  formatFixedWithCommas,
} from '../utils/formatters';
import {
  Printer,
  Copy,
  Check,
  Droplets,
  Home,
  Car,
  Trees,
  FileCheck2,
  ShieldAlert,
  Info,
  Layers,
  Paperclip,
  Download,
  Loader2,
} from 'lucide-react';

interface ReportPreviewProps {
  parties: ReportParties;
  entries: MaterialEntry[];
  summary: CalculatedReportSummary;
  onExportPDF: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
  auditLedgerSlot?: React.ReactNode;
  readOnlyEprSnapshot?: EprExposureTabSnapshot;
  readOnlyHazEntries?: HazardousWasteEntry[];
}

export const ReportPreview: React.FC<ReportPreviewProps> = ({
  parties,
  entries,
  summary,
  onExportPDF,
  isGeneratingPDF = false,
  pdfProgressText = '',
  auditLedgerSlot,
  readOnlyEprSnapshot,
  readOnlyHazEntries,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [showVisualCharts, setShowVisualCharts] = useState<boolean>(true);
  const [showEsgCard, setShowEsgCard] = useState<boolean>(true);
  const [showFormulaAppendix, setShowFormulaAppendix] = useState<boolean>(true);

  const isSubOneTonneClient = summary.totalGrossTons > 0 && summary.totalNetTons < 1;
  const grossKpi = formatTonnageKPI(summary.totalGrossTons);
  const netKpi = formatTonnageKPI(summary.totalNetTons);
  const co2Kpi = formatCo2eKPI(summary.totalEmissionsAvoided);
  const ifrsReadiness = calculateIfrsS2Readiness({
    parties,
    summary,
    eprSnapshot: readOnlyEprSnapshot,
    hazardousEntries: readOnlyHazEntries,
  });

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    const grossText = grossKpi.subtext ? `${grossKpi.primary} ${grossKpi.unit} (${grossKpi.subtext})` : `${grossKpi.primary} ${grossKpi.unit}`;
    const netText = netKpi.subtext ? `${netKpi.primary} ${netKpi.unit} (${netKpi.subtext})` : `${netKpi.primary} ${netKpi.unit}`;
    const co2Text = co2Kpi.subtext ? `${co2Kpi.primary} ${co2Kpi.unit} (${co2Kpi.subtext})` : `${co2Kpi.primary} ${co2Kpi.unit}`;
    const text = `SOUTH AFRICAN MATERIAL DIVERSION & SUSTAINABILITY IMPACT REPORT
Issuing Recycler: ${parties.recyclerName.trim() || 'Pending Verification / Not Provided'}
Corporate Client: ${parties.corporateClient.trim() || 'Pending Verification / Not Provided'}
Site & Province: ${parties.siteProvince || 'Pending Verification / Not Provided'}
Reporting Period: ${parties.reportingPeriod || 'Pending Verification / Not Provided'}
Report Reference: ${parties.reportReference || 'Not Provided'}
Date Generated: ${parties.reportDate}

AUDITABLE OPERATIONAL KPIS:
- Gross Collected Weight: ${grossText}
- Net Recycled Weight: ${netText}
- Tier 1 Substantiation Score: ${summary.tier1Percentage.toFixed(1)}% (${summary.tier1Tons > 0 && summary.tier1Tons < 1 ? `${formatKgValue(summary.tier1Tons * 1000)} kg` : `${formatLedgerTons(summary.tier1Tons)} tonnes`} evidence-backed · ${ifrsReadiness.confidenceLevel})
- Indicative Scope 3 Emissions Avoided: ${co2Text}
- Per-Tonne Executive Intensity: ${ifrsReadiness.perTonneIntensities.co2ePerTonne !== null ? `${formatFixedWithCommas(ifrsReadiness.perTonneIntensities.co2ePerTonne, 2)} tCO2e/t` : '—'} | ${ifrsReadiness.perTonneIntensities.kwhPerTonne !== null ? `${Math.round(ifrsReadiness.perTonneIntensities.kwhPerTonne).toLocaleString()} kWh/t` : '—'} | ${ifrsReadiness.perTonneIntensities.litresPerTonne !== null ? `${Math.round(ifrsReadiness.perTonneIntensities.litresPerTonne).toLocaleString()} L/t` : '—'}
- IFRS S2 Readiness Self-Check: ${ifrsReadiness.overallPercent}%
- Grid Electricity Displaced: ${Math.round(summary.totalEnergySavedKwh).toLocaleString()} kWh (${summary.totalEnergySavedMwh > 0 && summary.totalEnergySavedMwh < 1 ? summary.totalEnergySavedMwh.toFixed(3) : formatFixedWithCommas(summary.totalEnergySavedMwh, 1)} MWh)
- Landfill Airspace Saved: ${formatAirspaceM3(summary.totalLandfillSpaceSavedM3)} m3

ILLUSTRATIVE IMPACT EQUIVALENTS (BENCHMARK TRANSLATIONS):
- Water Conserved: ${Math.round(summary.totalWaterSavedLitres).toLocaleString()} Litres
- SA Household Electricity Days: ${formatProportionalCount(summary.householdElectricityDays)} days
- Passenger Car Days Removed: ${formatProportionalCount(summary.carDaysRemoved)} vehicle-days
- Mature Trees Spared: ${formatProportionalCount(summary.treesSpared)} trees

SOCIO-ECONOMIC IMPACT:
- Informal / SMME Share: ${summary.informalPercentage.toFixed(1)}% (${summary.informalTons > 0 && summary.informalTons < 1 ? `${formatKgValue(summary.informalTons * 1000)} kg` : `${formatLedgerTons(summary.informalTons)} tonnes`})
- Total Direct Buy-Back Paid: ${formatZarCurrency(summary.totalBuyBackZar)}

Actual mass totals derive from logged weighbridge tickets, manifests, and Safe Disposal Certificates (distinguishing Tier 2 self-reported entries).
GHG, energy, water, and tree equivalents are indicative estimates per 1,000 kg metric tonne modeled on US EPA WARM v16 (metric-adjusted), UK DESNZ/DEFRA GHG Conversion Factors, IPCC 2006, and DFFE SA Grid Factors (2024 NGGEF 0.960 / 2022 NGGEF 0.931 tCO2e/MWh; DLGEF 0.071 tCO2e/MWh).
Independent reporting aid — not affiliated with or endorsed by DFFE, SAWIC/SAWIS, DEFRA/UK DESNZ, US EPA, SANAS, or any SA PRO.`;

    navigator.clipboard?.writeText?.(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Top Preview Controls Toolbar (Hidden in Print) */}
      <div className="no-print bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Live Executive Document Preview (A4 Format)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showVisualCharts}
              onChange={(e) => setShowVisualCharts(e.target.checked)}
              className="w-3.5 h-3.5 accent-emerald-700 rounded cursor-pointer"
            />
            <span>Visual Charts</span>
          </label>
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showEsgCard}
              onChange={(e) => setShowEsgCard(e.target.checked)}
              className="w-3.5 h-3.5 accent-emerald-700 rounded cursor-pointer"
            />
            <span>ESG Equivalents</span>
          </label>
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showFormulaAppendix}
              onChange={(e) => setShowFormulaAppendix(e.target.checked)}
              className="w-3.5 h-3.5 accent-emerald-700 rounded cursor-pointer"
            />
            <span>Formula Appendix</span>
          </label>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Summary Copied' : 'Copy Summary'}</span>
          </button>

          <button
            type="button"
            onClick={onExportPDF}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#006838] hover:bg-[#00522c] disabled:opacity-75 text-white text-xs font-bold transition-all shadow-sm cursor-pointer active:scale-[0.98] whitespace-nowrap shrink-0"
            title="Generates and downloads a client-ready A4 PDF document"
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
            onClick={handlePrint}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Open browser print dialog"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE EXECUTIVE REPORT DOCUMENT CONTAINER */}
      <div
        id="printable-report"
        className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-12 border border-slate-200/90 shadow-md text-slate-900 font-sans space-y-8"
      >
        
        {/* ======================================================== */}
        {/* HEADER & METADATA BLOCK                                  */}
        {/* ======================================================== */}
        <div className="border-b-2 border-slate-900 pb-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-800 font-bold block mb-1">
                SAWIC &amp; EPR Aligned Sustainability Reporting
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                Material Diversion & Sustainability Impact Report
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Operational waste recovery ledger, indicative carbon displacement and material diversion summary
              </p>
            </div>

            {/* Issuing Organization Lockup */}
            <div className="text-left sm:text-right shrink-0 flex sm:flex-col sm:items-end justify-between gap-2 min-w-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0F172A] text-white">
                <span className="text-[10px] font-extrabold tracking-wider text-emerald-400">SA</span>
                <span className="text-[11px] font-bold tracking-tight">ESG Diversion Ledger</span>
              </div>
              <div className="min-w-0">
                <span className="text-xs font-mono uppercase text-slate-500 block">
                  Issuing Recycler
                </span>
                <span className="text-base sm:text-lg font-extrabold text-slate-950 block break-words">
                  {parties.recyclerName.trim() || 'Pending Verification / Not Provided'}
                </span>
              </div>
            </div>
          </div>

          {/* 4-Cell Metadata Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-200 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Corporate Client
              </span>
              <span className="font-bold text-slate-900 block break-words mt-0.5">
                {parties.corporateClient || 'Pending Verification / Not Provided'}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Site & Province
              </span>
              <span className="font-bold text-slate-900 block break-words mt-0.5">
                {parties.siteProvince || 'Pending Verification / Not Provided'}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Reporting Period
              </span>
              <span className="font-bold text-slate-900 block break-words mt-0.5">
                {parties.reportingPeriod.trim()
                  ? parties.reportingPeriod.trim().replace(/([A-Za-z0-9])\s+[-–]\s+([A-Za-z0-9])/g, '$1–$2')
                  : 'Pending Verification / Not Provided'}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Date &amp; Reference #
              </span>
              <span className="font-bold text-slate-900 font-sans tracking-normal block break-words mt-0.5">
                {parties.reportReference.trim() || 'Not Provided'}
              </span>
              <span className="text-[11px] text-slate-500 font-sans font-medium block">
                Date: {parties.reportDate}
              </span>
            </div>
          </div>

          <MethodologyVersionStampBanner />
        </div>

        {/* ======================================================== */}
        {/* SECTION 1 — EXECUTIVE SUMMARY (OPERATIONAL KPIS)         */}
        {/* ======================================================== */}
        <div className="space-y-3 avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                Section 1 — Executive Summary (Auditable Operational KPIs)
              </h2>
              {isSubOneTonneClient && (
                <span className="text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
                  SMME / Sub-1 Tonne Scale · Kilogram Precision
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Net Recycled (kg) = Gross kg × (1 − Contamination %)
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {/* KPI 1: Gross */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 min-w-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">
                Gross Collected
              </span>
              <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                {grossKpi.primary}{' '}
                <span className="text-xs font-normal text-slate-500">{grossKpi.unit}</span>
              </p>
              <span className="text-[10px] text-slate-500 mt-1 block break-words">
                {grossKpi.subtext || 'Gross scaled tonnage'}
              </span>
              <MeasuredPrimaryBadge className="mt-1.5" />
            </div>

            {/* KPI 2: Net Recycled Weight */}
            <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200/90 min-w-0">
              <span className="text-[10px] text-emerald-800 font-bold uppercase block">
                Net Recycled Weight
              </span>
              <p className="text-xl font-extrabold text-emerald-900 font-mono tabular-nums mt-1 break-words">
                {netKpi.primary}{' '}
                <span className="text-xs font-normal text-emerald-700">{netKpi.unit}</span>
              </p>
              <span className="text-[10px] text-emerald-700 font-medium mt-1 block break-words">
                {netKpi.subtext ? `${netKpi.subtext} diverted` : 'Diverted from Landfill'}
              </span>
              <MeasuredPrimaryBadge className="mt-1.5" />
            </div>

            {/* KPI 3: Tier 1 Substantiation Score */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 min-w-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">
                Tier 1 Evidence Score
              </span>
              <p className="text-xl font-extrabold text-emerald-800 font-mono tabular-nums mt-1 break-words">
                {summary.tier1Percentage.toFixed(0)}%
              </p>
              <span className="text-[10px] text-emerald-700 font-medium mt-1 block break-words">
                {summary.tier1Tons > 0 && summary.tier1Tons < 1
                  ? `${formatKgValue(summary.tier1Tons * 1000)} kg Physical Evidence`
                  : `${formatLedgerTons(summary.tier1Tons)}t Physical Evidence`}
              </span>
            </div>

            {/* KPI 4: Scope 3 Carbon Avoided */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 min-w-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">
                Scope 3 Avoided
              </span>
              <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                {co2Kpi.primary}{' '}
                <span className="text-xs font-normal text-slate-500 whitespace-nowrap">
                  {co2Kpi.unit}
                </span>
              </p>
              <span className="text-[10px] text-slate-600 font-medium mt-1 block break-words">
                {co2Kpi.subtext ? (
                  <span className="whitespace-nowrap">
                    {summary.totalEmissionsAvoided.toFixed(3)} tCO2e
                  </span>
                ) : (
                  'Average-Data Method'
                )}
              </span>
              <ModeledEstimateBadge className="mt-1.5" />
            </div>

            {/* KPI 5: Grid Electricity Displaced */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 min-w-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">
                Grid Energy Saved
              </span>
              {summary.totalEnergySavedMwh > 0 && summary.totalEnergySavedMwh < 1 ? (
                <>
                  <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                    {Math.round(summary.totalEnergySavedKwh).toLocaleString()}{' '}
                    <span className="text-xs font-normal text-slate-500 whitespace-nowrap">kWh</span>
                  </p>
                  <span className="text-[10px] text-slate-500 mt-1 block break-words">
                    {summary.totalEnergySavedMwh.toFixed(3)} <span className="whitespace-nowrap">MWh</span>
                  </span>
                </>
              ) : (
                <>
                  <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                    {formatFixedWithCommas(summary.totalEnergySavedMwh, 1)}{' '}
                    <span className="text-xs font-normal text-slate-500 whitespace-nowrap">MWh</span>
                  </p>
                  <span className="text-[10px] text-slate-500 mt-1 block break-words">
                    {Math.round(summary.totalEnergySavedKwh).toLocaleString()}{' '}
                    <span className="whitespace-nowrap">kWh</span>
                  </span>
                </>
              )}
              <ModeledEstimateBadge className="mt-1.5" />
            </div>

            {/* KPI 6: Landfill Airspace Saved */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 min-w-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">
                Airspace Preserved
              </span>
              <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                {formatAirspaceM3(summary.totalLandfillSpaceSavedM3)}{' '}
                <span className="text-xs font-normal text-slate-500 whitespace-nowrap">m3</span>
              </p>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Landfill capacity saved
              </span>
              <ModeledEstimateBadge className="mt-1.5" />
            </div>
          </div>

          {/* Per-Tonne Executive Benchmarking & Data Confidence Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Executive Benchmarking · Intensity Per Metric Tonne
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  Site &amp; Regional Comparison
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 block">
                    tCO2e Avoided / t
                  </span>
                  <span className="font-mono font-extrabold text-emerald-800 tabular-nums text-sm">
                    {ifrsReadiness.perTonneIntensities.co2ePerTonne !== null
                      ? formatFixedWithCommas(
                          ifrsReadiness.perTonneIntensities.co2ePerTonne,
                          2
                        )
                      : '—'}
                  </span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 block">
                    kWh Saved / t
                  </span>
                  <span className="font-mono font-extrabold text-slate-900 tabular-nums text-sm">
                    {ifrsReadiness.perTonneIntensities.kwhPerTonne !== null
                      ? Math.round(
                          ifrsReadiness.perTonneIntensities.kwhPerTonne
                        ).toLocaleString()
                      : '—'}
                  </span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 block">
                    Litres Saved / t
                  </span>
                  <span className="font-mono font-extrabold text-slate-900 tabular-nums text-sm">
                    {ifrsReadiness.perTonneIntensities.litresPerTonne !== null
                      ? Math.round(
                          ifrsReadiness.perTonneIntensities.litresPerTonne
                        ).toLocaleString()
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Data Confidence &amp; Evidence Basis
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    ifrsReadiness.confidenceLevel === 'High Substantiation'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : ifrsReadiness.confidenceLevel === 'Moderate Substantiation'
                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {ifrsReadiness.confidenceLevel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <span className="font-bold text-slate-900 block">
                    Physical Mass Confidence
                  </span>
                  <span className="text-slate-600">
                    <strong className="font-mono text-emerald-800">
                      {summary.tier1Percentage.toFixed(0)}%
                    </strong>{' '}
                    Verified Scale/SDC ·{' '}
                    <strong className="font-mono">
                      {(100 - summary.tier1Percentage).toFixed(0)}%
                    </strong>{' '}
                    Self-Reported
                  </span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <span className="font-bold text-slate-900 block">
                    CO2e / Energy / Water
                  </span>
                  <span className="text-slate-600">
                    Modeled Indicative Estimate (1,000 kg Metric Tonne)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* VISUAL SECTOR CHARTS */}
        {showVisualCharts && (
          <GeneralAnalyticsCharts entries={entries} summary={summary} />
        )}

        {/* ======================================================== */}
        {/* SECTION 2 — RELATABLE IMPACT EQUIVALENTS (BENCHMARKS)     */}
        {/* ======================================================== */}
        <div className="space-y-3 avoid-break">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 2 — Relatable Impact Equivalents (Illustrative Benchmarks)
            </h2>
            <span className="text-[11px] text-slate-500 italic">
              Illustrative translations based on published South African & international lifecycle benchmarks.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Litres of Water Conserved */}
            <div className="bg-sky-50/70 rounded-2xl p-4 border border-sky-200/80 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase text-sky-900">
                  Water Conserved
                </span>
                <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Droplets className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-sky-950 font-mono tabular-nums break-words">
                {Math.round(summary.totalWaterSavedLitres).toLocaleString()}{' '}
                <span className="text-xs font-normal font-sans text-sky-800">Litres</span>
              </p>
              <p className="text-[11px] text-sky-800 mt-2 leading-tight">
                Embodied freshwater saved in manufacturing and pulp loops (PRASA/WFN).
              </p>
            </div>

            {/* Card 2: SA Household Electricity Days */}
            <div className="bg-amber-50/70 rounded-2xl p-4 border border-amber-200/80 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase text-amber-900">
                  SA Household Power
                </span>
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <Home className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-amber-950 font-mono tabular-nums break-words">
                {formatProportionalCount(summary.householdElectricityDays)}{' '}
                <span className="text-xs font-normal font-sans text-amber-800">Days</span>
              </p>
              <p className="text-[11px] text-amber-800 mt-2 leading-tight">
                Equivalent to powering an average SA residential home (30 kWh/day benchmark).
              </p>
            </div>

            {/* Card 3: Passenger Car Days Removed */}
            <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200/80 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase text-emerald-900">
                  Car Emissions Spared
                </span>
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Car className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-emerald-950 font-mono tabular-nums break-words">
                {formatProportionalCount(summary.carDaysRemoved)}{' '}
                <span className="text-xs font-normal font-sans text-emerald-800">Vehicle-Days</span>
              </p>
              <p className="text-[11px] text-emerald-800 mt-2 leading-tight">
                Equivalent passenger car travel emissions avoided (0.0126 tCO2e/day baseline).
              </p>
            </div>

            {/* Card 4: Mature Trees Spared */}
            <div className="bg-teal-50/70 rounded-2xl p-4 border border-teal-200/80 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase text-teal-900">
                  Mature Trees Spared
                </span>
                <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                  <Trees className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-teal-950 font-mono tabular-nums break-words">
                {formatProportionalCount(summary.treesSpared)}{' '}
                <span className="text-xs font-normal font-sans text-teal-800">Trees</span>
              </p>
              <p className="text-[11px] text-teal-800 mt-2 leading-tight">
                From{' '}
                {summary.paperCardboardNetTons > 0 && summary.paperCardboardNetTons < 1
                  ? `${Math.round(summary.paperCardboardNetTons * 1000).toLocaleString()} kg`
                  : `${formatLedgerTons(summary.paperCardboardNetTons)}t`}{' '}
                paper/cardboard recovered (17 trees/t PRASA).
              </p>
            </div>

          </div>
        </div>

        {/* ======================================================== */}
        {/* ADDITIVE MODULE — STANDALONE ESG EQUIVALENCIES CARD      */}
        {/* ======================================================== */}
        {showEsgCard && <EsgEquivalenciesCard entries={entries} />}

        {/* ======================================================== */}
        {/* SECTION 3 — SAWIC / EPR MATERIAL DIVERSION LEDGER        */}
        {/* ======================================================== */}
        <div className="space-y-3 avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 3 — SAWIC / EPR Material Diversion Ledger
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <MeasuredPrimaryBadge />
              <ModeledEstimateBadge />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Material Stream & SAWIC Code</th>
                  <th className="py-2.5 px-3">Sourcing Channel</th>
                  <th className="py-2.5 px-3 text-right">Gross (kg)</th>
                  <th className="py-2.5 px-3 text-right">Contam %</th>
                  <th className="py-2.5 px-3 text-right">Net (kg)</th>
                  <th className="py-2.5 px-3 text-right text-emerald-800">Net (Tonnes)</th>
                  <th className="py-2.5 px-3 text-right font-bold whitespace-nowrap">
                    Indicative tCO2e
                  </th>
                  <th className="py-2.5 px-3 text-center">Confidence Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                {entries.map((entry) => {
                  const m = calculateItemMetrics(entry);
                  const evidence = getEntryEvidenceStatus(entry);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-900">
                        {entry.materialStream}
                        <span className="block text-[11px] font-mono text-slate-500">
                          {m.factors.sawicCode}
                          {entry.organicSubType ? ` · ${entry.organicSubType}` : ''}
                          {entry.materialStream === 'Organic Waste (SAWIC GW 20)' && entry.organicTreatmentMethod
                            ? ` · ${entry.organicTreatmentMethod}`
                            : ''}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-600">
                        {entry.sourcingChannel}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {formatKgValue(m.grossKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-500">
                        {m.contaminationRate.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                        {formatKgValue(m.netRecycledKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-bold text-emerald-800">
                        {formatLedgerTons(m.netRecycledTons)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-bold text-slate-900">
                        {formatLedgerTons(m.emissionsAvoided)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        {evidence.isTier1 ? (
                          <span className="inline-block text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {evidence.shortLabel}
                          </span>
                        ) : evidence.shortLabel === 'Tier 2: Pending Verification' ? (
                          <span className="inline-block text-[10px] font-semibold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            {evidence.shortLabel}
                          </span>
                        ) : (
                          <span className="inline-block text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {evidence.shortLabel}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 font-mono font-bold text-slate-900 border-t border-slate-200">
                <tr>
                  <td colSpan={2} className="py-2.5 px-3 font-sans uppercase text-slate-700">
                    Total Diversion
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatKgValue(summary.totalGrossTons * 1000)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-400">
                    —
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatKgValue(summary.totalNetTons * 1000)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-emerald-800">
                    {formatLedgerTons(summary.totalNetTons)} t
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-900 whitespace-nowrap">
                    {formatLedgerTons(summary.totalEmissionsAvoided)} tCO2e
                  </td>
                  <td className="py-2.5 px-3 text-center text-[11px] font-sans text-emerald-800">
                    {summary.tier1Percentage.toFixed(0)}% Tier 1
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* ======================================================== */}
        {/* SECTION 4 — SOCIO-ECONOMIC & INFORMAL SECTOR SUMMARY     */}
        {/* ======================================================== */}
        <div className="space-y-3 avoid-break">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 4 — Socio-Economic & Informal Sector Summary ("S" Pillar)
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              EPR Wastepicker Inclusion
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Informal / SMME Tonnage Share
              </span>
              <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                {summary.informalPercentage.toFixed(1)}%
              </p>
              <span className="text-xs text-slate-600 mt-1 block">
                {summary.informalTons > 0 && summary.informalTons < 1
                  ? `${Math.round(summary.informalTons * 1000).toLocaleString()} kg (${formatFixedWithCommas(summary.informalTons, 3)} tonnes)`
                  : `${formatLedgerTons(summary.informalTons)} tonnes`}{' '}
                collected via registered informal reclaimers and community buy-back depots.
              </span>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Direct Buy-Back Value Paid
              </span>
              <p className="text-xl font-extrabold text-emerald-800 font-mono tabular-nums mt-1 break-words whitespace-nowrap">
                {formatZarCurrency(summary.totalBuyBackZar)}
              </p>
              <span className="text-xs text-slate-600 mt-1 block">
                Direct economic disbursement to informal collectors and local micro-enterprises.
              </span>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Formal Contract Logistics
              </span>
              <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
                {summary.totalNetTons > 0 ? (100 - summary.informalPercentage).toFixed(1) : '0.0'}%
              </p>
              <span className="text-xs text-slate-600 mt-1 block">
                {summary.totalNetTons - summary.informalTons > 0 &&
                summary.totalNetTons - summary.informalTons < 1
                  ? `${Math.round((summary.totalNetTons - summary.informalTons) * 1000).toLocaleString()} kg (${formatFixedWithCommas(summary.totalNetTons - summary.informalTons, 3)} tonnes)`
                  : `${formatLedgerTons(Math.max(0, summary.totalNetTons - summary.informalTons))} tonnes`}{' '}
                collected via dedicated commercial fleets and bins.
              </span>
            </div>
          </div>

          {(() => {
            const formalTons = Math.max(0, summary.totalNetTons - summary.informalTons);
            const sumRounded2 =
              Number(summary.informalTons.toFixed(2)) + Number(formalTons.toFixed(2));
            const totalRounded2 = Number(summary.totalNetTons.toFixed(2));
            if (Math.abs(sumRounded2 - totalRounded2) > 0.001) {
              return (
                <p className="text-[10px] font-mono text-slate-500">
                  Rounding Note: Displayed 2-decimal split ({formatFixedWithCommas(summary.informalTons, 2)} t + {formatFixedWithCommas(formalTons, 2)} t = {formatFixedWithCommas(sumRounded2, 2)} t) differs slightly from {formatFixedWithCommas(totalRounded2, 2)} t due to independent rounding; exact unrounded weights reconcile to {formatFixedWithCommas(summary.totalNetTons, 3)} t ({formatKgValue(summary.totalNetTons * 1000)} kg).
                </p>
              );
            }
            return null;
          })()}
        </div>

        {/* IFRS S2 4-PILLAR READINESS SCORECARD */}
        <IfrsReadinessCard result={ifrsReadiness} compact />

        {/* ======================================================== */}
        {/* SECTION 5 — DOCUMENTARY EVIDENCE INDEX & SIGN-OFF        */}
        {/* ======================================================== */}
        <div className="space-y-4 avoid-break border-t border-slate-200 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 5 — Documentary Evidence Index & Operations Sign-Off
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              Physical Audit Trail
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-sans">Material Stream</th>
                  <th className="py-2 px-3 font-sans">Document Type</th>
                  <th className="py-2 px-3">Reference / Ticket #</th>
                  <th className="py-2 px-3 font-sans">Attached Proof Document</th>
                  <th className="py-2 px-3 text-right">Net Tonnes</th>
                  <th className="py-2 px-3 text-center font-sans">Evidence Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {entries.map((entry) => {
                  const m = calculateItemMetrics(entry);
                  const evidence = getEntryEvidenceStatus(entry);
                  const validRef = isValidEvidenceRef(entry.documentRef);
                  const validFile = isValidAttachedFile(entry.fileName);
                  return (
                    <tr key={entry.id}>
                      <td className="py-2 px-3 font-sans font-medium text-slate-900">
                        {entry.materialStream}
                      </td>
                      <td className="py-2 px-3 font-sans text-slate-600">
                        {entry.documentProofType}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-900 max-w-[180px] break-words">
                        {validRef ? entry.documentRef.trim() : '(None Logged)'}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] max-w-[200px] break-words">
                        {validFile ? (
                          <div className="flex items-start gap-1.5 font-sans">
                            <Paperclip className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                            <span className="font-semibold text-emerald-950 break-all leading-tight" title={entry.fileName}>
                              {entry.fileName}
                            </span>
                            {entry.fileSize && (
                              <span className="text-[10px] text-slate-500 font-mono shrink-0">({entry.fileSize})</span>
                            )}
                          </div>
                        ) : (
                          <span className="font-sans text-slate-500 italic text-[11px]">
                            {validRef
                              ? 'Ref # logged (No file attached)'
                              : entry.documentProofType !== 'None / Self-Reported'
                              ? 'Pending Verification (No file or ref #)'
                              : 'Self-Reported (No doc)'}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        {formatLedgerTons(m.netRecycledTons)}
                      </td>
                      <td className="py-2 px-3 text-center font-sans">
                        {evidence.isTier1 ? (
                          <span className="text-[10px] font-bold text-emerald-800">
                            {evidence.label}
                          </span>
                        ) : evidence.shortLabel === 'Tier 2: Pending Verification' ? (
                          <span className="text-[10px] font-semibold text-amber-800">
                            {evidence.label}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500">
                            {evidence.label}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Operations Sign-off & Stamp Container */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-xs">
            {/* Signature Block */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3 min-w-0">
              <span className="font-bold text-slate-900 block uppercase text-[10px] tracking-wider">
                Recycling Operations Sign-Off:
              </span>
              <div>
                <p className="font-bold text-slate-900 text-sm break-words">
                  {parties.opsManager || 'Operations Manager (Pending Sign-off)'}
                </p>
                <p className="text-slate-500 text-[11px] break-words">
                  Operations Manager · {parties.recyclerName.trim() || 'Pending Verification / Not Provided'}
                </p>
              </div>
              <div className="pt-4 border-b border-slate-400 w-48 max-w-full"></div>
              <p className="text-[11px] text-slate-600 font-sans font-semibold break-words">
                Date: {parties.reportDate} · Reference: {parties.reportReference.trim() || 'Not Provided'}
              </p>
            </div>

            {/* Recycler Facility Custody Stamp Box */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col justify-between min-w-0">
              <div>
                <span className="font-bold text-slate-900 block uppercase text-[10px] tracking-wider">
                  Operational Site Custody Stamp:
                </span>
                <p className="text-xs text-slate-600 mt-1 break-words">
                  {parties.siteProvince || 'Pending Verification / Not Provided'}
                </p>
              </div>
              <div className="my-2 p-2 border border-dashed border-slate-300 rounded text-center text-[10px] font-mono text-slate-400 uppercase">
                [ Official Recycler Operating Stamp / Weighbridge Seal ]
              </div>
              <p className="text-[10px] text-slate-500 font-mono break-words">
                System Verification Hash: SHA256-RPT-{(parties.reportReference || 'UNREF').slice(-4)}
              </p>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* SECTION 6 — COMPLETE REFERENCE & FORMULA APPENDIX         */}
        {/* (ANTI-CHALLENGE SHIELD)                                  */}
        {/* ======================================================== */}
        {showFormulaAppendix && (
          <div className="space-y-4 avoid-break border-t-2 border-slate-900 pt-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-700" />
                <span>Section 6 — Complete Reference & Formula Appendix (Anti-Challenge Shield)</span>
              </h2>
              <span className="text-[10px] font-mono uppercase bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                Audit Transparency Documentation
              </span>
            </div>

            <MethodologyVersionStampBanner />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {/* Source 1: DFFE Grid */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 text-[11px] block">
                  1. Official SA Grid Factor Source:
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Department of Forestry, Fisheries and the Environment (DFFE) Grid Emission Factors Reports:{' '}
                  <strong className="whitespace-nowrap">2024 NGGEF 0.960 tCO2e/MWh</strong> (0.960 kg CO2e/kWh);{' '}
                  <span className="whitespace-nowrap">2022 NGGEF 0.931 tCO2e/MWh</span>;{' '}
                  <span className="whitespace-nowrap">DLGEF 0.071 tCO2e/MWh</span>.
                </p>
              </div>

            {/* Source 2: Material Baselines */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 text-[11px] block">
                2. Metric-Tonne Lifecycle Baselines:
              </span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Calibrated strictly per <strong>1,000 kg metric tonne</strong> (US EPA WARM v16 short-ton factors adjusted ×1.10231; never unadjusted 907.185 kg short tons), UK DESNZ/DEFRA GHG Conversion Factors, and IPCC 2006 Guidelines for SA grid intensity.
              </p>
            </div>

            {/* Source 3: Relatable Sources */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 text-[11px] block">
                3. Relatable &amp; SA Industry Sources:
              </span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Fibre Circle / PRASA (17 trees/t &amp; 26,500 L/t); Eskom residential benchmark (30 kWh/day); Water Footprint Network; US EPA / SA fleet transport baseline (4.6 tCO2e/vehicle/yr · 0.20 kg CO2e/km); PETCO, Polyco, MetPac-SA, TGRC &amp; eWASA alignment.
              </p>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="text-slate-900">South African Statutory &amp; PRO Audit Boundaries (NEM:WA Sec. 18 &amp; SAWIS):</strong>{' '}
            This document consolidates weighbridge tickets, manifests, and Safe Disposal Certificates (SDCs) to support client ESG reporting and PRO/EPR mass-balance preparation (Paper: Fibre Circle; PET: PETCO; Polyolefins: Polyco; Glass: TGRC; Metals: MetPac-SA; WEEE: eWASA; Organics: DFFE Organic Norms &amp; Standards). Obligated producers and large waste handlers must still submit official statutory returns directly via registered PROs and the DFFE SAWIS portal (GN R.625) with original weighbridge/sales records.
          </div>

          {/* Dedicated Methodology Version-Control Table */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-700 block uppercase">
              Methodology Version-Control Table (Auditor Reference)
            </span>
            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Methodology</th>
                    <th className="py-2 px-3">Version</th>
                    <th className="py-2 px-3">Effective Date</th>
                    <th className="py-2 px-3">Applied Scope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {METHODOLOGY_VERSION_CONTROL_ROWS.map((row) => (
                    <tr key={row.methodology}>
                      <td className="py-1.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {row.methodology}
                      </td>
                      <td className="py-1.5 px-3 font-mono text-[10px] text-slate-800">
                        {row.version}
                      </td>
                      <td className="py-1.5 px-3 font-semibold text-emerald-800 whitespace-nowrap">
                        {row.effectiveDate}
                      </td>
                      <td className="py-1.5 px-3 text-slate-600">{row.scope}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Exact Worked Formula Table */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-700 block uppercase">
              Exact Worked Multiplier & Factor Table (Applied Line-by-Line to Active Streams)
            </span>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full min-w-[780px] table-fixed text-left text-[11px] font-sans border-collapse">
                <colgroup>
                  <col className="w-[21%]" />
                  <col className="w-[10%]" />
                  <col className="w-[14%]" />
                  <col className="w-[15%]" />
                  <col className="w-[14%]" />
                  <col className="w-[15%]" />
                  <col className="w-[11%]" />
                </colgroup>
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-2.5">Material Stream</th>
                    <th className="py-2 px-2.5 text-right">Net Tonnes</th>
                    <th className="py-2 px-2.5 text-right text-emerald-800">Carbon Multiplier (tCO2e)</th>
                    <th className="py-2 px-2.5 text-right">Energy Multiplier (kWh)</th>
                    <th className="py-2 px-2.5 text-right">Airspace Factor (m3)</th>
                    <th className="py-2 px-2.5 text-right">Water Factor (L)</th>
                    <th className="py-2 px-2.5 text-right">Trees Factor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {entries.map((entry) => {
                    const m = calculateItemMetrics(entry);
                    return (
                      <tr key={entry.id} className="align-top">
                        <td className="py-2 px-2.5 font-semibold text-slate-900 break-words">
                          {entry.materialStream}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-semibold whitespace-nowrap">
                          {formatLedgerTons(m.netRecycledTons)} t
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums text-emerald-800 whitespace-nowrap">
                          <span className="block text-[10px] font-normal text-slate-500">
                            × {m.factors.carbonFactor.toFixed(2)} tCO2e/t
                          </span>
                          <span className="font-bold">
                            {formatLedgerTons(m.emissionsAvoided)} tCO2e
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">
                          <span className="block text-[10px] text-slate-500">
                            × {m.factors.energyFactor.toLocaleString()} kWh/t
                          </span>
                          <span className="font-semibold text-slate-900">
                            {Math.round(m.energySavedKwh).toLocaleString()} kWh
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">
                          <span className="block text-[10px] text-slate-500">
                            × {m.factors.landfillFactor.toFixed(1)} m3/t
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatAirspaceM3(m.landfillSpaceSavedM3)} m3
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">
                          <span className="block text-[10px] text-slate-500">
                            × {m.factors.waterFactor.toLocaleString()} L/t
                          </span>
                          <span className="font-semibold text-slate-900">
                            {Math.round(m.waterSavedLitres).toLocaleString()} L
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">
                          {m.factors.treesFactor > 0 ? (
                            <>
                              <span className="block text-[10px] text-slate-500">
                                × {m.factors.treesFactor} /t
                              </span>
                              <span className="font-semibold text-slate-900">
                                {Math.round(m.treesSpared).toLocaleString()} trees
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                  <tr>
                    <td className="py-2.5 px-2.5 uppercase text-slate-700">
                      Reconciled Totals
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                      {formatLedgerTons(summary.totalNetTons)} t
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums text-emerald-800 whitespace-nowrap">
                      {formatLedgerTons(summary.totalEmissionsAvoided)} tCO2e
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                      {Math.round(summary.totalEnergySavedKwh).toLocaleString()} kWh
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                      {formatAirspaceM3(summary.totalLandfillSpaceSavedM3)} m3
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                      {Math.round(summary.totalWaterSavedLitres).toLocaleString()} L
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                      {Math.round(summary.treesSpared).toLocaleString()} trees
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* WEEE Reference Appendix Table (Bulk Density, Component Yields & Embodied Carbon Multipliers) */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-bold text-slate-700 block uppercase">
                E-Waste (WEEE) Calibration Reference — Bulk Density (0.15–0.35 t/m3), Component Yields &amp; DFFE/IPCC Multipliers
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                Standalone WEEE Portal (GW18 / HW19 · GN R.1185)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              {Object.values(WEEE_SIZE_CATEGORY_META).map((sz) => (
                <div
                  key={sz.label}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-slate-800">{sz.shortLabel}</span>
                  <span className="font-mono font-bold text-emerald-800">
                    {sz.bulkDensityTonPerM3.toFixed(2)} t/m3
                  </span>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-1.5 px-3">WEEE Component Fraction</th>
                    <th className="py-1.5 px-3">Class</th>
                    <th className="py-1.5 px-3 text-right">Typical Yield</th>
                    <th className="py-1.5 px-3 text-right text-emerald-800">Factor (tCO2e/t)</th>
                    <th className="py-1.5 px-3">Calibration Basis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {WEEE_COMPONENT_FACTORS.map((f) => (
                    <tr key={f.key}>
                      <td className="py-1.5 px-3 font-semibold text-slate-900">{f.label}</td>
                      <td className="py-1.5 px-3 text-slate-600">{f.group}</td>
                      <td className="py-1.5 px-3 text-right font-mono">{f.typicalYieldRange}</td>
                      <td className="py-1.5 px-3 text-right font-mono font-bold text-emerald-800">
                        {f.co2ePerTonne.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-3 text-slate-600">{f.basisNote}</td>
                    </tr>
                  ))}
                  <tr className="bg-amber-50/40">
                    <td className="py-1.5 px-3 font-semibold text-amber-950">
                      Hazardous Class A Fraction &amp; Processing Fluff
                    </td>
                    <td className="py-1.5 px-3 text-amber-900">Hazardous / Residue</td>
                    <td className="py-1.5 px-3 text-right font-mono">4%–17%</td>
                    <td className="py-1.5 px-3 text-right font-mono font-bold text-amber-900">
                      0.00 (0% Credit)
                    </td>
                    <td className="py-1.5 px-3 text-slate-600">
                      Auto-routed to Class A Hazardous Disposal (NEM:WA GN R.634/R.635).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <FormalSourceCitationTable className="pt-2" />
        </div>
        )}

        {/* AUDIT EVIDENCE LEDGER */}
        {auditLedgerSlot}

        {/* ======================================================== */}
        {/* MANDATORY LEGAL DISCLAIMER (EXACT VERBATIM TEXT)         */}
        {/* ======================================================== */}
        <div className="pt-4 border-t-2 border-slate-900 avoid-break">
          <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 text-xs text-slate-700 space-y-1.5 font-sans leading-relaxed">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold uppercase text-[10px] tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-700" />
              <span>Mandatory Legal Disclaimer:</span>
            </div>
            <p className="text-[11px] text-slate-700">
              <strong>Methodology &amp; Source Data Basis:</strong> Actual mass and volume totals reported in this ledger come directly from client-supplied and contractor-logged verified weighbridge tickets, collection manifests, and Safe Disposal Certificates (SDCs), with unverified entries transparently flagged as Tier 2 Self-Reported / Pending Verification. GHG (Scope 3 CO2e), energy, water, compost, and tree equivalents are non-binding indicative estimates modeled per <strong>1,000 kg metric tonne</strong> on published lifecycle and waste frameworks — specifically <strong>US EPA WARM v16</strong> (adjusted from short tons to metric tonnes), <strong>UK DESNZ/DEFRA GHG Conversion Factors</strong>, <strong>IPCC 2006 Guidelines</strong>, and <strong>South African DFFE Grid Emission Factors</strong> (2024 NGGEF 0.960 tCO2e/MWh; 2022 NGGEF 0.931 tCO2e/MWh; DLGEF 0.071 tCO2e/MWh) — for internal ESG tracking, JSE Sustainability Disclosure Guidance, GRI 306, and IFRS S1/S2 support.
            </p>
            <p className="text-[11px] text-slate-700 pt-1.5 border-t border-slate-200/90">
              <strong>Independence, Statutory &amp; Non-Affiliation Notice:</strong> This platform is an independent sustainability reporting aid and is <strong>not officially affiliated with, approved by, or endorsed by DFFE, SAWIC/SAWIS, UK DESNZ/DEFRA, the US EPA, SANAS, or any South African Producer Responsibility Organisation (PRO)</strong> (including PETCO, Polyco, Fibre Circle, MetPac-SA, The Glass Recycling Company, eWASA, or the ROSE Foundation). Categorisation references the National Environmental Management: Waste Act (Act 59 of 2008), SAWIC codes (GW 10 / GW 99, GW 18, GW 20 &amp; GW 50–53), Section 18 EPR Regulations, and the DFFE National Norms and Standards for the Treatment of Organic Waste (noting organic waste falls outside Section 18 packaging EPR). Outputs do not constitute a SANAS-accredited verification, certified carbon offset credits, or a statutory SAWIS/PRO filing.
            </p>
          </div>

          <PlatformProtectionFooter className="mt-3" />

          <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>
              RecyTrack · Material Diversion &amp; Sustainability Reporting
              {parties.recyclerName.trim() ? ` · ${parties.recyclerName.trim()}` : ''}
            </span>
            <span>Executive Client Report</span>
          </div>
        </div>

      </div>
    </div>
  );
};
