import React, { useState } from 'react';
import { ReportParties } from '../types/report';
import {
  WeeeBatchEntry,
  WeeeSizePomRow,
  WEEE_COMPONENT_FACTORS,
  WEEE_SIZE_CATEGORY_META,
} from '../types/weee';
import {
  calculateWeeeBatchMetrics,
  calculateWeeeSummary,
  isValidWeeeRef,
} from '../utils/weeeCalculator';
import { formatAirspaceM3, formatKgValue, formatLedgerTons, formatFixedWithCommas } from '../utils/formatters';
import {
  MeasuredPrimaryBadge,
  ModeledEstimateBadge,
  MethodologyVersionStampBanner,
  FormalSourceCitationTable,
  PlatformProtectionFooter,
} from './EnterpriseGovernanceBlocks';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Printer,
  ShieldAlert,
  Lock,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

interface WeeeReportPreviewProps {
  parties: ReportParties;
  batches: WeeeBatchEntry[];
  sizePomRows: WeeeSizePomRow[];
  onExportPDF: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
}

const NOT_PROVIDED = 'Pending Verification / Not Provided';

export const WeeeReportPreview: React.FC<WeeeReportPreviewProps> = ({
  parties,
  batches,
  sizePomRows,
  onExportPDF,
  isGeneratingPDF = false,
  pdfProgressText = '',
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const summary = calculateWeeeSummary(batches, sizePomRows);

  const handleCopyPlainSummary = () => {
    const text = `SOUTH AFRICAN E-WASTE (WEEE) DE-POLLUTION & SECTION 18 EPR SUMMARY
Issuing Recycler / Contractor: ${parties.recyclerName.trim() || NOT_PROVIDED}
Corporate Client / Generator: ${parties.corporateClient.trim() || NOT_PROVIDED}
Site & Province: ${parties.siteProvince.trim() || NOT_PROVIDED}
Reporting Period: ${parties.reportingPeriod.trim() || NOT_PROVIDED}
Report Reference: ${parties.reportReference.trim() || 'Not Provided'}

MASS BALANCE & DE-POLLUTION GATE:
- Gross WEEE Weighbridge Intake: ${formatKgValue(summary.totalGrossIntakeKg)} kg (${formatFixedWithCommas(summary.totalGrossIntakeTonnes, 3)} t)
- Decoupled Portable Batteries (Separate EPR): ${formatKgValue(summary.totalPortableBatteriesKg)} kg
- Decoupled Lighting / Lamps (Separate EPR): ${formatKgValue(summary.totalLightingKg)} kg
- Net Parent WEEE Subject to GW18/HW19: ${formatKgValue(summary.totalParentWeeeNetKg)} kg (${formatFixedWithCommas(summary.totalParentWeeeNetTonnes, 3)} t)
- Credited De-Polluted WEEE Diverted (GW18 + Certs): ${formatKgValue(summary.totalCreditedDivertedKg)} kg (${formatFixedWithCommas(summary.totalCreditedDivertedTonnes, 3)} t)
- Auto-Routed Class A Hazardous Fraction (0% Credit): ${formatKgValue(summary.totalHazardousHandoverKg)} kg (${formatFixedWithCommas(summary.totalHazardousHandoverTonnes, 3)} t)
- Blocked Potential (Un-Depolluted HW19 / Missing Proof): ${formatKgValue(summary.totalBlockedPotentialKg)} kg (0% credit)

MODELED RESOURCE & CARBON AVOIDANCE (DE-POLLUTED GW18 ONLY):
- Component Embodied Carbon Avoided: ${formatFixedWithCommas(summary.totalCo2eAvoidedTonnes, 3)} tCO2e
- Landfill Airspace Saved (0.15–0.35 t/m3): ${formatAirspaceM3(summary.totalLandfillAirspaceSavedM3)} m3

Independent reporting aid — not officially affiliated with DFFE, SAWIC/SAWIS, eWASA, ERA, SANAS, or any PRO.`;
    navigator.clipboard?.writeText?.(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Top Preview Toolbar */}
      <div className="no-print bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Live E-Waste (WEEE) A4 Compliance Report
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleCopyPlainSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Summary Copied' : 'Copy Summary'}</span>
          </button>

          <button
            type="button"
            onClick={onExportPDF}
            disabled={isGeneratingPDF}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 disabled:opacity-75 text-white text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* A4 DOCUMENT CONTAINER */}
      <div
        id="printable-weee-report"
        className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-10 lg:p-12 border border-slate-200/90 shadow-md text-slate-900 font-sans space-y-7"
      >
        {/* DOCUMENT HEADER */}
        <div className="border-b-2 border-slate-900 pb-6 space-y-5 avoid-break">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-800 font-bold block mb-1">
                NEM:WA GN R.634 / R.635 · Section 18 EPR (GN R.1185) · SAWIC GW18 / HW19
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                E-Waste (WEEE) De-Pollution &amp; EPR Recovery Report
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Component-level closed-loop mass balance, Section 18 size tracking, adjacent EPR battery/lighting decoupling, and Class A hazardous residue handover
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0 flex sm:flex-col sm:items-end justify-between gap-2 min-w-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <span className="text-[10px] font-extrabold tracking-wider">SA</span>
                <span className="text-[11px] font-bold">WEEE · GW18/HW19</span>
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                <span className="block font-bold text-slate-900">
                  Gate Status: {summary.depollutedBatchesCount}/{summary.depollutedBatchesCount + summary.blockedHw19OrUnverifiedCount} Passed
                </span>
                <span className="block">
                  Date: {parties.reportDate}
                </span>
              </div>
            </div>
          </div>

          {/* Parties Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Corporate Client / Generator
              </span>
              <span className="font-bold text-slate-950 break-words">
                {parties.corporateClient.trim() || NOT_PROVIDED}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Issuing WEEE Recycler / Contractor
              </span>
              <span className="font-bold text-slate-950 break-words">
                {parties.recyclerName.trim() || NOT_PROVIDED}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Site / Province
              </span>
              <span className="font-semibold text-slate-800 break-words">
                {parties.siteProvince.trim() || NOT_PROVIDED}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Reporting Period &amp; Ref #
              </span>
              <span className="font-semibold text-slate-800 break-words">
                {parties.reportingPeriod.trim() || NOT_PROVIDED}
                {parties.reportReference.trim() ? ` · ${parties.reportReference.trim()}` : ''}
              </span>
            </div>
          </div>

          <MethodologyVersionStampBanner />
        </div>

        {/* KPI SUMMARY */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 avoid-break">
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 block">
              Credited De-Polluted WEEE
            </span>
            <p className="text-2xl font-extrabold font-mono text-emerald-950 mt-1 tabular-nums">
              {summary.totalCreditedDivertedTonnes > 0 && summary.totalCreditedDivertedTonnes < 1
                ? `${formatKgValue(summary.totalCreditedDivertedKg)} kg`
                : `${formatLedgerTons(summary.totalCreditedDivertedTonnes)} t`}
            </p>
            <span className="text-[11px] text-emerald-900/80 block mt-1">
              {summary.overallDiversionRatePct.toFixed(1)}% of parent net WEEE (GW18 + certs verified)
            </span>
            <MeasuredPrimaryBadge className="mt-1.5" />
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Component CO2e Avoided (Est.)
            </span>
            <p className="text-2xl font-extrabold font-mono text-slate-950 mt-1 tabular-nums">
              {summary.totalCo2eAvoidedTonnes > 0 && summary.totalCo2eAvoidedTonnes < 1
                ? `${Math.round(summary.totalCo2eAvoidedTonnes * 1000).toLocaleString()} kg`
                : `${formatLedgerTons(summary.totalCo2eAvoidedTonnes)} tCO2e`}
            </p>
            <span className="text-[11px] text-slate-600 block mt-1">
              Modeled Cu, Al, PCB, steel &amp; polymer primary offsets
            </span>
            <ModeledEstimateBadge className="mt-1.5" />
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Landfill Airspace Saved
            </span>
            <p className="text-2xl font-extrabold font-mono text-slate-950 mt-1 tabular-nums">
              {formatAirspaceM3(summary.totalLandfillAirspaceSavedM3)} m3
            </p>
            <span className="text-[11px] text-slate-600 block mt-1">
              Calibrated equipment densities: 0.15–0.35 t/m3
            </span>
            <ModeledEstimateBadge className="mt-1.5" />
          </div>

          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-950 block">
              Class A Hazardous Handover
            </span>
            <p className="text-2xl font-extrabold font-mono text-amber-950 mt-1 tabular-nums">
              {formatKgValue(summary.totalHazardousHandoverKg)} kg
            </p>
            <span className="text-[11px] text-amber-900 block mt-1">
              Auto-routed to Hazardous Portal · 0% diversion credit
            </span>
            <MeasuredPrimaryBadge className="mt-1.5" />
          </div>
        </div>

        {/* SECTION 1 — BATCH INTAKE, DE-POLLUTION GATE & DECOUPLING */}
        <div className="space-y-3 avoid-break">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 1 — Batch Intake, De-Pollution Gate &amp; Sub-Stream Decoupling
            </h2>
            <MeasuredPrimaryBadge />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Batch Ref &amp; SAWIC Code</th>
                  <th className="py-2 px-3">Size Class</th>
                  <th className="py-2 px-3 text-right">Gross (kg)</th>
                  <th className="py-2 px-3 text-right">Batt / Light Deducted</th>
                  <th className="py-2 px-3 text-right">Parent Net (kg)</th>
                  <th className="py-2 px-3 text-right text-emerald-800">Credited (kg)</th>
                  <th className="py-2 px-3 text-center">Gate &amp; Certs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                {batches.map((b, idx) => {
                  const m = calculateWeeeBatchMetrics(b);
                  return (
                    <tr key={b.id} className="align-top">
                      <td className="py-2.5 px-3 font-sans">
                        <span className="font-bold text-slate-950 block">
                          {b.batchRef.trim() || `Batch #${idx + 1}`}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 block">
                          {b.sawicCode}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          WB: {isValidWeeeRef(b.weighbridgeTicketNo) ? b.weighbridgeTicketNo : 'Pending'} · Cert: {isValidWeeeRef(b.beneficiationCertNo) ? b.beneficiationCertNo : 'Pending'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-700">
                        {WEEE_SIZE_CATEGORY_META[b.sizeCategory].shortLabel}
                        <span className="block text-[10px] font-mono text-slate-500">
                          {m.bulkDensityTonPerM3.toFixed(2)} t/m3
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {formatKgValue(m.grossIntakeKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                        {formatKgValue(m.decoupledAdjacentKg)}
                        <span className="block text-[10px] text-slate-400">
                          ({formatKgValue(m.portableBatteriesKg)} B / {formatKgValue(m.lightingKg)} L)
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                        {formatKgValue(m.parentWeeeNetKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-bold text-emerald-800">
                        {formatKgValue(m.creditedDivertedKg)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        {m.diversionGatePassed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>GW18 Credited</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold">
                            <Lock className="w-3 h-3" />
                            <span>0% Locked</span>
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
                    Reconciled WEEE Batch Totals
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatKgValue(summary.totalGrossIntakeKg)} kg
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                    {formatKgValue(summary.totalDecoupledAdjacentKg)} kg
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatKgValue(summary.totalParentWeeeNetKg)} kg
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-emerald-800">
                    {formatKgValue(summary.totalCreditedDivertedKg)} kg
                  </td>
                  <td className="py-2.5 px-3 text-center font-sans text-[11px]">
                    {summary.overallDiversionRatePct.toFixed(1)}% Credited
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* SECTION 2 — SECTION 18 EPR (GN R.1185) SIZE CATEGORY MATRIX */}
        <div className="space-y-3 avoid-break">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 2 — DFFE Section 18 EPR Compliance by EEE Size Category (GN R.1185)
            </h2>
            <span className="text-[10px] font-mono text-slate-500">
              Batteries &amp; Lighting Excluded from Parent Totals
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Equipment Size Category</th>
                  <th className="py-2 px-3 text-right">Bulk Density</th>
                  <th className="py-2 px-3 text-right">POM (t)</th>
                  <th className="py-2 px-3 text-right">Target %</th>
                  <th className="py-2 px-3 text-right">Target (t)</th>
                  <th className="py-2 px-3 text-right text-emerald-800">Credited (t)</th>
                  <th className="py-2 px-3 text-right">Variance vs Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                {summary.sizeRows.map((row) => (
                  <tr key={row.sizeCategory}>
                    <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                      {row.sizeCategory}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-600">
                      {row.bulkDensityTonPerM3.toFixed(2)} t/m3
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {formatFixedWithCommas(row.placedOnMarketTons, 3)} t
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {row.targetPercent > 0 ? `${row.targetPercent.toFixed(1)}%` : 'Needs Target'}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {formatFixedWithCommas(row.targetTonnes, 3)} t
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-bold text-emerald-800">
                      {formatFixedWithCommas(row.creditedDivertedTonnes, 3)} t
                    </td>
                    <td
                      className={`py-2 px-3 text-right tabular-nums font-bold ${
                        row.targetTonnes <= 0
                          ? 'text-slate-400'
                          : row.gapVsTargetTonnes >= 0
                          ? 'text-emerald-800'
                          : 'text-amber-800'
                      }`}
                    >
                      {row.targetTonnes <= 0
                        ? 'Needs Input'
                        : `${row.gapVsTargetTonnes >= 0 ? '+' : '−'}${formatFixedWithCommas(Math.abs(row.gapVsTargetTonnes), 3)} t`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 3 — COMPONENT-LEVEL EMBODIED CARBON & CLOSED-LOOP LEDGER */}
        <div className="space-y-3 avoid-break">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Section 3 — Component Recovery &amp; Embodied-Carbon Calibration (DFFE / IPCC)
            </h2>
            <ModeledEstimateBadge />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Recovered Component Fraction</th>
                  <th className="py-2 px-3">Class</th>
                  <th className="py-2 px-3 text-right">Yield Benchmark</th>
                  <th className="py-2 px-3 text-right">Factor (tCO2e/t)</th>
                  <th className="py-2 px-3 text-right">Logged Mass (kg)</th>
                  <th className="py-2 px-3 text-right text-emerald-800">Credited tCO2e</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                {WEEE_COMPONENT_FACTORS.map((factor) => {
                  const totalLoggedKg = batches.reduce(
                    (sum, b) => sum + Math.max(0, Number(b[factor.key]) || 0),
                    0
                  );
                  const totalCreditedCo2 = batches.reduce((sum, b) => {
                    const m = calculateWeeeBatchMetrics(b);
                    const comp = m.componentBreakdown.find((c) => c.key === factor.key);
                    return sum + (comp ? comp.co2eTonnes : 0);
                  }, 0);
                  return (
                    <tr key={factor.key}>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                        {factor.label}
                      </td>
                      <td className="py-2 px-3 font-sans text-slate-600">
                        {factor.group}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-500">
                        {factor.typicalYieldRange}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {factor.co2ePerTonne.toFixed(2)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        {formatKgValue(totalLoggedKg)} kg
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-bold text-emerald-800">
                        {formatFixedWithCommas(totalCreditedCo2, 3)} tCO2e
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-amber-50/40">
                  <td className="py-2 px-3 font-sans font-semibold text-amber-950">
                    Hazardous Dismantled Fraction (Class A Handover)
                  </td>
                  <td className="py-2 px-3 font-sans text-amber-900">Hazardous</td>
                  <td className="py-2 px-3 text-right text-slate-500">1%–5%</td>
                  <td className="py-2 px-3 text-right">0.00</td>
                  <td className="py-2 px-3 text-right tabular-nums font-semibold">
                    {formatKgValue(summary.totalHazardousHandoverKg)} kg
                  </td>
                  <td className="py-2 px-3 text-right text-amber-900 font-bold">
                    0.000 (0% Credit)
                  </td>
                </tr>
                <tr className="bg-slate-50/60">
                  <td className="py-2 px-3 font-sans font-semibold text-slate-700">
                    Non-Recovered Processing Residue / Fluff
                  </td>
                  <td className="py-2 px-3 font-sans text-slate-600">Residue</td>
                  <td className="py-2 px-3 text-right text-slate-500">3%–12%</td>
                  <td className="py-2 px-3 text-right">0.00</td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    {formatKgValue(summary.totalProcessingResidueKg)} kg
                  </td>
                  <td className="py-2 px-3 text-right text-slate-500">
                    0.000 (0% Credit)
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50 font-mono font-bold text-slate-900 border-t border-slate-200">
                <tr>
                  <td colSpan={4} className="py-2.5 px-3 font-sans uppercase text-slate-700">
                    Total Credited Component Carbon Avoidance
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatKgValue(
                      summary.totalRecoveredMetalsKg + summary.totalRecoveredPolymersGlassKg
                    )}{' '}
                    kg logged
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-emerald-800">
                    {formatFixedWithCommas(summary.totalCo2eAvoidedTonnes, 3)} tCO2e
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* FORMAL SOURCE CITATION TABLE */}
        <FormalSourceCitationTable />

        {/* MANDATORY LEGAL DISCLAIMER & PLATFORM NON-RELIANCE */}
        <div className="pt-4 border-t-2 border-slate-900 space-y-3 avoid-break">
          <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold uppercase text-[10px] tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-700" />
              <span>Mandatory Legal Disclaimer &amp; Non-Affiliation Notice:</span>
            </div>
            <p className="text-[11px] text-slate-700">
              Mass weights, battery/lighting decoupling deductions, and component breakdowns reflect client-supplied weighbridge tickets, licensed recycler beneficiation certificates, and Class A hazardous manifests. Unstripped <span className="font-mono">HW19</span> batches or batches missing mandatory de-pollution confirmation and certificates receive strictly <strong>0% diversion credit</strong> under NEM:WA GN R.634/R.635. Modeled embodied-carbon offsets reference DFFE SA grid factors (2024 NGGEF 0.960 tCO2e/MWh), IPCC 2006, US EPA WARM v16 (metric-adjusted), and UNEP/eWASA recovery baselines. This platform is an independent reporting aid and is <strong>not affiliated with, endorsed by, or acting on behalf of DFFE, SAWIC/SAWIS, eWASA, ERA, SANAS, or any Producer Responsibility Organisation (PRO)</strong>.
            </p>
          </div>
          <PlatformProtectionFooter />
        </div>
      </div>
    </div>
  );
};
