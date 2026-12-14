import React from 'react';
import { CalculatedReportSummary, ReportParties } from '../types/report';
import {
  EprExposureSummary,
  EprExposureTabSnapshot,
} from '../types/eprExposure';
import { formatLedgerTons, formatZarCurrency } from '../utils/formatters';
import { IfrsReadinessCard } from './IfrsReadinessCard';
import { calculateIfrsS2Readiness } from '../utils/ifrsReadinessCalculator';
import {
  MeasuredPrimaryBadge,
  MethodologyVersionStampBanner,
  FormalSourceCitationTable,
  PlatformProtectionFooter,
} from './EnterpriseGovernanceBlocks';
import {
  ShieldAlert,
  Lock,
  TrendingUp,
  CloudRain,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';

interface EprExposureReportPreviewProps {
  parties: ReportParties;
  snapshot: EprExposureTabSnapshot;
  summary: EprExposureSummary;
  tier1Percentage: number;
  readOnlySummary?: CalculatedReportSummary;
}

const NOT_PROVIDED = 'Pending Verification / Not Provided';
const SENSITIVITY_STEPS = [-20, -10, 0, 10, 25, 50];

export const EprExposureReportPreview: React.FC<EprExposureReportPreviewProps> = ({
  parties,
  snapshot,
  summary,
  tier1Percentage,
  readOnlySummary,
}) => {
  const ifrsReadiness = readOnlySummary
    ? calculateIfrsS2Readiness({
        parties,
        summary: readOnlySummary,
        eprSnapshot: snapshot,
      })
    : null;
  const activeOrConfiguredRows = summary.calculatedRows.filter(
    (r) =>
      r.effectiveDivertedTons > 0 ||
      r.row.placedOnMarketTons > 0 ||
      r.estimatedEprCostZar > 0 ||
      r.row.targetPercent > 0 ||
      r.row.proRateZarPerTon > 0
  );

  const rowsToRender =
    activeOrConfiguredRows.length > 0
      ? activeOrConfiguredRows
      : summary.calculatedRows;

  const eprSharePct =
    summary.baseCombinedExposureZar > 0
      ? (summary.totalEstimatedEprCostZar / summary.baseCombinedExposureZar) * 100
      : 0;
  const disruptionSharePct =
    summary.baseCombinedExposureZar > 0
      ? (summary.totalDisruptionCostZar / summary.baseCombinedExposureZar) * 100
      : 0;

  return (
    <div
      id="printable-epr-exposure"
      className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-10 lg:p-12 border border-slate-200/90 shadow-md text-slate-900 font-sans space-y-7"
    >
      {/* HEADER & METADATA BLOCK */}
      <div className="border-b-2 border-slate-900 pb-6 space-y-5 avoid-break">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-800 font-bold block mb-1">
              NEM:WA Sec. 18 EPR · PRO Obligation &amp; IFRS S1/S2 Physical Risk Readiness
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
              EPR &amp; Physical Risk Exposure Summary
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Read-only downstream analysis linking verified material diversion tonnes to Placed on Market (POM) targets, PRO fee exposure, and El Niño operational disruptions
            </p>
          </div>

          <div className="text-left sm:text-right shrink-0 flex sm:flex-col sm:items-end justify-between gap-2 min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0F172A] text-white">
              <span className="text-[10px] font-extrabold tracking-wider text-emerald-400">
                SA
              </span>
              <span className="text-[11px] font-bold">EPR &amp; Risk</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              <span className="block font-bold text-slate-900">
                Read-Only Engine Sync
              </span>
              <span className="block">
                Tier 1 Substantiation: {tier1Percentage.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Party & Reporting Context Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Corporate Client / Producer
            </span>
            <span className="font-bold text-slate-900 break-words">
              {parties.corporateClient.trim() || NOT_PROVIDED}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Issuing Contractor / Recycler
            </span>
            <span className="font-bold text-slate-900 break-words">
              {parties.recyclerName.trim() || NOT_PROVIDED}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Site &amp; Province
            </span>
            <span className="font-semibold text-slate-800 break-words">
              {parties.siteProvince.trim() || NOT_PROVIDED}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Reporting Period
            </span>
            <span className="font-semibold text-slate-800 break-words">
              {parties.reportingPeriod.trim() || NOT_PROVIDED}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Report Reference &amp; Date
            </span>
            <span className="font-mono text-slate-800 break-words">
              {parties.reportReference.trim() || 'Unreferenced'} · {parties.reportDate}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Diversion Ledger Sync
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
              <Lock className="w-3 h-3 shrink-0" />
              <span>{formatLedgerTons(summary.totalSyncedEngineTons)} t Synced (Read-Only)</span>
            </span>
          </div>
        </div>

        <MethodologyVersionStampBanner />
      </div>

      {/* EXECUTIVE KPI STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 avoid-break">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Placed on Market (POM)
          </span>
          <span className="text-xl font-extrabold font-mono text-slate-900 tabular-nums block">
            {formatLedgerTons(summary.totalPlacedOnMarketTons)} t
          </span>
          <span className="text-[10px] text-slate-500 block">
            Origin: Client Input
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 block">
            Diverted / Recovered
          </span>
          <span className="text-xl font-extrabold font-mono text-emerald-900 tabular-nums block">
            {formatLedgerTons(summary.totalEffectiveDivertedTons)} t
          </span>
          <span className="text-[10px] text-emerald-800 block">
            {summary.overallRecoveryVsPomPercent !== null
              ? `Recovery vs. POM: ${summary.overallRecoveryVsPomPercent.toFixed(1)}%`
              : 'Synced from Diversion Engine'}
          </span>
          <MeasuredPrimaryBadge className="mt-1" />
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Net Gap vs. Target
          </span>
          <span
            className={`text-xl font-extrabold font-mono tabular-nums block ${
              summary.totalGapVsTargetTons >= 0
                ? 'text-emerald-800'
                : 'text-amber-800'
            }`}
          >
            {summary.totalGapVsTargetTons >= 0 ? '+' : '−'}
            {formatLedgerTons(Math.abs(summary.totalGapVsTargetTons))} t
          </span>
          <span className="text-[10px] text-slate-600 block">
            Target: {formatLedgerTons(summary.totalTargetTonnes)} t (
            {summary.totalGapVsTargetTons >= 0 ? 'Surplus' : 'Shortfall'})
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0F172A] text-white space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
            Adjusted Exposure ({snapshot.sensitivityPercent >= 0 ? '+' : ''}
            {snapshot.sensitivityPercent}%)
          </span>
          <span className="text-xl font-extrabold font-mono text-emerald-400 tabular-nums block">
            {formatZarCurrency(summary.adjustedCombinedExposureZar)}
          </span>
          <span className="text-[10px] text-slate-300 block">
            Base: {formatZarCurrency(summary.baseCombinedExposureZar)}
          </span>
        </div>
      </div>

      {/* SECTION 1 — EPR MARKET OBLIGATION & PRO RATE COMPARISON */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 avoid-break">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
            <span>1. EPR Market Obligation &amp; PRO Rate Comparison</span>
          </h2>
          <span className="text-[10px] font-mono text-slate-500">
            Metric Tonnes (1,000 kg) · ZAR
          </span>
        </div>

        {(summary.rowsNeedingRateOrTargetCount > 0 ||
          summary.rowsExceedingPomCount > 0) && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex flex-wrap gap-x-4 gap-y-1 avoid-break">
            {summary.rowsNeedingRateOrTargetCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>
                  <strong>Needs Rate/Target:</strong>{' '}
                  {summary.rowsNeedingRateOrTargetCount} stream(s) have active tonnage with a 0% target or R 0/t rate.
                </span>
              </span>
            )}
            {summary.rowsExceedingPomCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>
                  <strong>Check: Exceeds POM:</strong>{' '}
                  {summary.rowsExceedingPomCount} stream(s) show Diverted &gt; Placed on Market (verify carry-over stock or POM).
                </span>
              </span>
            )}
          </div>
        )}

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-2.5">Material Stream &amp; PRO Context</th>
                <th className="py-2.5 px-2.5 text-right">Diverted (t)</th>
                <th className="py-2.5 px-2.5 text-right">POM (t)</th>
                <th className="py-2.5 px-2.5 text-right">Target</th>
                <th className="py-2.5 px-2.5 text-right">Gap (t)</th>
                <th className="py-2.5 px-2.5 text-right">Recovery / POM</th>
                <th className="py-2.5 px-2.5 text-right">PRO Rate (R/t)</th>
                <th className="py-2.5 px-2.5 text-right">Est. EPR Cost (ZAR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {rowsToRender.map((calc) => (
                <tr key={calc.row.id} className="align-top">
                  <td className="py-2 px-2.5">
                    <span className="font-bold text-slate-900 block">
                      {calc.row.streamName}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {calc.row.sawicCode} · {calc.row.proContext}
                    </span>
                    {(calc.needsRateOrTarget || calc.exceedsPom) && (
                      <span className="text-[10px] font-semibold text-amber-800 block mt-0.5">
                        {[
                          calc.needsRateOrTarget ? 'Needs Rate/Target' : null,
                          calc.exceedsPom ? 'Check: Exceeds POM' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    <span className="font-bold text-slate-900 block">
                      {formatLedgerTons(calc.effectiveDivertedTons)} t
                    </span>
                    <span className="text-[9px] font-sans text-slate-500 block">
                      {calc.divertedOrigin === 'Tab Scenario Override'
                        ? 'Scenario Override'
                        : 'Synced (Read-Only)'}
                    </span>
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatLedgerTons(calc.row.placedOnMarketTons)} t
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    <span className="block">{calc.row.targetPercent}%</span>
                    <span className="text-[10px] text-slate-500 block">
                      ({formatLedgerTons(calc.targetTonnes)} t)
                    </span>
                  </td>
                  <td
                    className={`py-2 px-2.5 text-right font-mono font-bold tabular-nums ${
                      calc.gapVsTargetTons >= 0
                        ? 'text-emerald-800'
                        : 'text-amber-800'
                    }`}
                  >
                    {calc.gapVsTargetTons >= 0 ? '+' : '−'}
                    {formatLedgerTons(Math.abs(calc.gapVsTargetTons))} t
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {calc.recoveryVsPomPercent !== null
                      ? `${calc.recoveryVsPomPercent.toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {calc.row.actualFeeOverrideZar !== null
                      ? 'Override'
                      : formatZarCurrency(calc.row.proRateZarPerTon)}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    <span className="font-bold text-slate-900 block">
                      {formatZarCurrency(calc.estimatedEprCostZar)}
                    </span>
                    <span className="text-[9px] font-sans text-slate-500 block">
                      {calc.costOrigin}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold text-slate-900 border-t border-slate-300">
              <tr>
                <td className="py-2.5 px-2.5 uppercase text-slate-700">
                  EPR Obligation Totals
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatLedgerTons(summary.totalEffectiveDivertedTons)} t
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatLedgerTons(summary.totalPlacedOnMarketTons)} t
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatLedgerTons(summary.totalTargetTonnes)} t
                </td>
                <td
                  className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                    summary.totalGapVsTargetTons >= 0
                      ? 'text-emerald-800'
                      : 'text-amber-800'
                  }`}
                >
                  {summary.totalGapVsTargetTons >= 0 ? '+' : '−'}
                  {formatLedgerTons(Math.abs(summary.totalGapVsTargetTons))} t
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {summary.overallRecoveryVsPomPercent !== null
                    ? `${summary.overallRecoveryVsPomPercent.toFixed(1)}%`
                    : '—'}
                </td>
                <td className="py-2.5 px-2.5 text-right text-slate-400">—</td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-emerald-900">
                  {formatZarCurrency(summary.totalEstimatedEprCostZar)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {summary.unmappedGeneralStreams.length > 0 && (
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[10px] text-slate-600 avoid-break">
            <strong>Additional Diverted Streams Outside Default EPR Table:</strong>{' '}
            {summary.unmappedGeneralStreams
              .map(
                (u) =>
                  `${u.category} (${u.sawicCode}: ${formatLedgerTons(u.netTons)} t)`
              )
              .join(', ')}
            . Note: Clean organics (GW 20) and clean textiles (GW 10/99) fall outside mandatory Section 18 packaging EPR unless explicitly added as custom planning rows.
          </div>
        )}
      </div>

      {/* SECTION 2 — EL NINO & PHYSICAL DISRUPTION TRACKER */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 avoid-break">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800 flex items-center gap-1.5">
            <CloudRain className="w-3.5 h-3.5 text-amber-700" />
            <span>2. El Niño &amp; Physical Climate / Supply Disruption Log</span>
          </h2>
          <span className="text-[10px] font-mono text-slate-500">
            {snapshot.disruptions.length} Event(s) · {summary.totalDowntimeDays} Downtime Days ·{' '}
            {formatZarCurrency(summary.totalDisruptionCostZar)}
          </span>
        </div>

        {snapshot.disruptions.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 avoid-break">
            No physical climate, power, or supply-chain disruption events logged in this scenario.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-2.5">Site / City / Province</th>
                  <th className="py-2 px-2.5">Event Type</th>
                  <th className="py-2 px-2.5">Period</th>
                  <th className="py-2 px-2.5 text-right">Downtime</th>
                  <th className="py-2 px-2.5 text-right">Financial Impact</th>
                  <th className="py-2 px-2.5">Operational Persistence Cause</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {snapshot.disruptions.map((d) => (
                  <tr key={d.id} className="align-top">
                    <td className="py-2 px-2.5 font-semibold text-slate-900">
                      {d.location.trim() || 'Unspecified Site'}
                    </td>
                    <td className="py-2 px-2.5">{d.eventType}</td>
                    <td className="py-2 px-2.5 font-mono text-slate-600">
                      {d.period.trim() || 'Period N/A'}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                      {d.downtimeDays} days
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono font-bold text-amber-900 tabular-nums">
                      {formatZarCurrency(d.financialImpactZar)}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600">
                      {d.persistenceNote.trim() || 'No operational note recorded.'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold text-slate-900 border-t border-slate-300">
                <tr>
                  <td colSpan={3} className="py-2 px-2.5 uppercase text-slate-700">
                    Disruption Totals (
                    {summary.avgDisruptionCostPerDayZar !== null
                      ? `Avg ${formatZarCurrency(summary.avgDisruptionCostPerDayZar)}/day`
                      : 'Avg —/day'}
                    )
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {summary.totalDowntimeDays} days
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums text-amber-900">
                    {formatZarCurrency(summary.totalDisruptionCostZar)}
                  </td>
                  <td className="py-2 px-2.5"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* SECTION 3 — COMBINED FINANCIAL EXPOSURE & SENSITIVITY MATRIX */}
      <div className="space-y-3 avoid-break">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
            <span>3. Combined Financial Exposure &amp; Sensitivity Stress Test</span>
          </h2>
          <span className="text-[10px] font-mono text-slate-500">
            Active Scenario: {snapshot.sensitivityPercent >= 0 ? '+' : ''}
            {snapshot.sensitivityPercent}%
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Est. EPR Cost Component ({eprSharePct.toFixed(1)}%)
            </span>
            <span className="text-base font-extrabold font-mono text-slate-900 tabular-nums mt-0.5 block">
              {formatZarCurrency(summary.totalEstimatedEprCostZar)}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Physical Disruption Component ({disruptionSharePct.toFixed(1)}%)
            </span>
            <span className="text-base font-extrabold font-mono text-amber-900 tabular-nums mt-0.5 block">
              {formatZarCurrency(summary.totalDisruptionCostZar)}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Base Combined Exposure (0%)
            </span>
            <span className="text-base font-extrabold font-mono text-slate-950 tabular-nums mt-0.5 block">
              {formatZarCurrency(summary.baseCombinedExposureZar)}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2 px-2.5">Sensitivity Scenario</th>
                <th className="py-2 px-2.5 text-right">Variance vs. Base</th>
                <th className="py-2 px-2.5 text-right">Projected Combined Exposure (ZAR)</th>
                <th className="py-2 px-2.5">Planning Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SENSITIVITY_STEPS.map((pct) => {
                const delta = summary.baseCombinedExposureZar * (pct / 100);
                const projected = summary.baseCombinedExposureZar + delta;
                const isSelected = snapshot.sensitivityPercent === pct;
                const label =
                  pct === -20
                    ? 'Favourable / Rebate Case'
                    : pct === -10
                    ? 'Mild Tariff Relief'
                    : pct === 0
                    ? 'Base Case (Current Inputs)'
                    : pct === 10
                    ? 'Moderate Escalation'
                    : pct === 25
                    ? 'Severe Tariff / Weather Stress'
                    : 'Extreme Stress Case';

                return (
                  <tr
                    key={pct}
                    className={isSelected ? 'bg-emerald-50/70 font-bold' : ''}
                  >
                    <td className="py-1.5 px-2.5 font-mono">
                      {pct >= 0 ? `+${pct}%` : `${pct}%`}
                      {isSelected ? ' (Selected)' : ''}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                      {delta < 0 ? '−' : '+'}
                      {formatZarCurrency(Math.abs(delta))}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatZarCurrency(projected)}
                    </td>
                    <td className="py-1.5 px-2.5 text-slate-600 font-sans font-normal">
                      {label}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* IFRS S2 READINESS SCORECARD */}
      {ifrsReadiness && <IfrsReadinessCard result={ifrsReadiness} compact />}

      {/* SECTION 4 — FORMAL CITATIONS, METHODOLOGY & NON-RELIANCE */}
      <FormalSourceCitationTable />

      <div className="pt-4 border-t-2 border-slate-900 space-y-3 avoid-break">
        <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 text-xs text-slate-700 space-y-1.5 font-sans leading-relaxed">
          <div className="flex items-center gap-1.5 text-slate-900 font-bold uppercase text-[10px] tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-700" />
            <span>Mandatory Data Origin, Scope &amp; Non-Affiliation Notice:</span>
          </div>
          <p className="text-[11px] text-slate-700">
            <strong>(a) Read-Only Data Sync:</strong> Diverted metric tonnes (1,000 kg/t) are synced automatically from the General &amp; EPR Diversion Engine (or clearly flagged if a temporary Tab Scenario Override was used) without modifying source weighbridge tickets, manifests, SDCs, or Hazardous Waste logs.{' '}
            <strong>(b) Indicative Financial Planning Only:</strong> Placed on Market (POM), PRO fee rates (R/t), disruption costs, and sensitivity scenarios are indicative planning figures for internal budgeting, NEM:WA Section 18 EPR readiness, and IFRS S1/S2 physical-risk governance. All rates and targets must be verified against official PRO tariff schedules or invoices.{' '}
            <strong>(c) Independence &amp; Non-Affiliation:</strong> This platform is an independent reporting aid and is <strong>not affiliated with, registered by, or endorsed by DFFE, SAWIC/SAWIS, SANAS, EPWR/EPR schemes, US EPA, UK DESNZ/DEFRA, or any South African PRO</strong> (including PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA, or ROSE Foundation). Outputs do not constitute a SANAS-accredited verification, statutory PRO/SAWIS filing, or audited financial statement.
          </p>
        </div>
        <PlatformProtectionFooter />
      </div>
    </div>
  );
};
