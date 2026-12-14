import React, { useState } from 'react';
import { HazardousWasteEntry } from '../types/hazardous';
import {
  calculateHazardousItemMetrics,
  calculateHazardousSummary,
  isValidHazText,
  isValidHazFile,
} from '../utils/hazardousCalculator';
import { formatLedgerTons, formatProportionalCount, formatFixedWithCommas } from '../utils/formatters';
import { HazardousAnalyticsCharts } from './HazardousAnalyticsCharts';
import {
  MeasuredPrimaryBadge,
  ModeledEstimateBadge,
  FormalSourceCitationTable,
} from './EnterpriseGovernanceBlocks';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Paperclip,
  Scale,
} from 'lucide-react';

interface HazardousReportSectionProps {
  entries: HazardousWasteEntry[];
  nonHazardousNetTons?: number;
  standaloneMode?: boolean;
  showCharts?: boolean;
}

const NOT_PROVIDED = 'Pending Verification / Not Provided';

export const HazardousReportSection: React.FC<HazardousReportSectionProps> = ({
  entries,
  nonHazardousNetTons,
  standaloneMode = false,
  showCharts = true,
}) => {
  const [showAuditDrawer, setShowAuditDrawer] = useState<boolean>(false);

  const summary = calculateHazardousSummary(entries);
  const isSubOneTonne =
    summary.totalGeneratedTons > 0 && summary.totalGeneratedTons < 1;

  const formatKgVal = (kg: number) =>
    Number.isInteger(kg)
      ? kg.toLocaleString()
      : kg.toLocaleString(undefined, { maximumFractionDigits: 2 });

  const formatMassDisplay = (kg: number, tons: number) =>
    tons > 0 && tons < 1 ? `${formatKgVal(kg)} kg` : `${formatLedgerTons(tons)} t`;

  const formatMassSubtext = (kg: number, tons: number) =>
    tons > 0 && tons < 1
      ? `${formatFixedWithCommas(tons, 3)} metric tonnes`
      : `${formatKgVal(kg)} kg`;

  return (
    <div className={standaloneMode ? 'space-y-5' : 'space-y-5 border-t-2 border-slate-900 pt-6'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 avoid-break">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-amber-800 font-bold block">
            {standaloneMode
              ? 'Isolated Controlled Waste Ledger · NEM:WA & GN R.635'
              : 'Modular Special / Controlled Waste Disclosure · Reported Separately'}
          </span>
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 mt-0.5 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            <span>
              {standaloneMode
                ? 'Section 1 — Hazardous Waste & Special / Controlled Stream Summary'
                : 'Section 7 — Hazardous Waste & Special/Controlled Stream Add-On'}
            </span>
          </h2>
          <p className="text-[11px] text-slate-600 mt-1">
            Calculated independently from non-hazardous general/packaging recycling diversion so hazardous mass never blends into or inflates standard diversion rates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAuditDrawer((v) => !v)}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-[11px] font-semibold cursor-pointer shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Audit &amp; Methodology</span>
          {showAuditDrawer ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Separate Hazardous KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 avoid-break">
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 min-w-0">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">
            Total Hazardous Generated
          </span>
          <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
            {formatMassDisplay(summary.totalGeneratedKg, summary.totalGeneratedTons)}
          </p>
          <span className="text-[10px] text-slate-500 font-mono mt-1 block break-words">
            {isSubOneTonne
              ? `${formatFixedWithCommas(summary.totalGeneratedTons, 3)} metric tonnes`
              : `${formatKgVal(summary.totalGeneratedKg)} kg`}
          </span>
          <MeasuredPrimaryBadge className="mt-1.5" />
        </div>

        <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200/90 min-w-0">
          <span className="text-[10px] text-emerald-900 font-bold uppercase block">
            Diverted / Recovered / Treated
          </span>
          <p className="text-xl font-extrabold text-emerald-950 font-mono tabular-nums mt-1 break-words">
            {formatMassDisplay(summary.totalDivertedKg, summary.totalDivertedTons)}
          </p>
          <span className="text-[10px] text-emerald-800 font-mono mt-1 block break-words">
            {formatMassSubtext(summary.totalDivertedKg, summary.totalDivertedTons)} · Recovery/treatment
          </span>
          <MeasuredPrimaryBadge className="mt-1.5" />
        </div>

        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 min-w-0">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">
            Hazardous Landfill / Residue
          </span>
          <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
            {formatMassDisplay(
              summary.totalLandfilledKg,
              summary.totalLandfilledTons
            )}
          </p>
          <span className="text-[10px] text-slate-500 font-mono mt-1 block break-words">
            {formatMassSubtext(
              summary.totalLandfilledKg,
              summary.totalLandfilledTons
            )}{' '}
            · 0 recovery credit
          </span>
          <MeasuredPrimaryBadge className="mt-1.5" />
        </div>

        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 min-w-0">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">
            % Hazardous Diversion / Recovery
          </span>
          <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-1 break-words">
            {summary.hazardousDiversionRatePct.toFixed(1)}%
          </p>
          <span className="text-[10px] text-slate-500 mt-1 block">
            Separate from non-hazardous %
          </span>
        </div>

        <div
          className={`col-span-2 lg:col-span-1 p-3.5 rounded-xl border min-w-0 ${
            summary.complianceFlaggedCount > 0
              ? 'bg-amber-50/80 border-amber-300'
              : 'bg-emerald-50/70 border-emerald-200'
          }`}
        >
          <span className="text-[10px] text-slate-700 font-bold uppercase block">
            Chain-of-Custody Check
          </span>
          <p
            className={`text-xl font-extrabold font-mono tabular-nums mt-1 break-words ${
              summary.complianceFlaggedCount > 0
                ? 'text-amber-950'
                : 'text-emerald-900'
            }`}
          >
            {summary.complianceCompleteCount}/{summary.totalEntriesCount}
          </p>
          <span className="text-[10px] font-medium mt-1 block text-slate-700">
            {summary.complianceFlaggedCount > 0
              ? `${summary.complianceFlaggedCount} stream(s) flagged`
              : 'All logged fields supplied'}
          </span>
        </div>
      </div>

      {/* Modeled Equivalencies (Explicitly Distinguished from Measured Data) */}
      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
            Modeled Hazardous Treatment / Recovery Equivalencies (Modeled Estimates — Not Measured Meter Data or Certified Offsets)
          </span>
          <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600">
            {summary.hasModeledVolumeConversions
              ? 'Includes Modeled Density Volume Conversions'
              : 'Direct Scale Weights Only'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white p-3 rounded-lg border border-slate-200 min-w-0">
            <span className="text-[10px] text-slate-500 uppercase font-bold block">
              Modeled CO2e Avoided (Recovery Routes)
            </span>
            <span className="text-base font-extrabold font-mono text-slate-900 block break-words">
              {formatProportionalCount(summary.totalModeledCo2eAvoidedKg)}{' '}
              <span className="whitespace-nowrap">
                kg CO2e
              </span>
            </span>
            <span className="block text-[10px] text-slate-500 mt-0.5">
              Modeled estimate on diverted tons only; 0 credit for landfilling/residue
            </span>
            <ModeledEstimateBadge className="mt-1.5" />
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200 min-w-0">
            <span className="text-[10px] text-slate-500 uppercase font-bold block">
              Modeled Energy / Resource Recovery
            </span>
            <span className="text-base font-extrabold font-mono text-slate-900 block break-words">
              {formatProportionalCount(summary.totalModeledEnergyRecoveredKwh)}{' '}
              <span className="whitespace-nowrap">kWh</span>
            </span>
            <span className="block text-[10px] text-slate-500 mt-0.5">
              Modeled thermal/material displacement estimate (not meter data)
            </span>
            <ModeledEstimateBadge className="mt-1.5" />
          </div>

          {typeof nonHazardousNetTons === 'number' ? (
            <div className="bg-white p-3 rounded-lg border border-slate-200 min-w-0">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">
                Separate Combined Facility Total (GRI 306)
              </span>
              <span className="text-base font-extrabold font-mono text-slate-900 block break-words">
                {formatLedgerTons(nonHazardousNetTons + summary.totalGeneratedTons)} t
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                {formatLedgerTons(nonHazardousNetTons)} t non-haz +{' '}
                {formatLedgerTons(summary.totalGeneratedTons)} t haz (kept unblended)
              </span>
            </div>
          ) : (
            <div className="bg-white p-3 rounded-lg border border-slate-200 min-w-0">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">
                Isolated Hazardous Mass Split (GRI 306)
              </span>
              <span className="text-base font-extrabold font-mono text-slate-900 block break-words">
                {formatMassDisplay(summary.totalGeneratedKg, summary.totalGeneratedTons)}
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                {formatFixedWithCommas(summary.totalDivertedTons, 3)} t diverted · {formatFixedWithCommas(summary.totalLandfilledTons, 3)} t landfilled (never blended)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Hazardous Sector Visuals */}
      {showCharts && <HazardousAnalyticsCharts entries={entries} />}

      {/* Expandable Audit & Methodology Drawer */}
      {showAuditDrawer && (
        <div className="bg-amber-50/50 rounded-xl p-4 border border-amber-200 text-[11px] text-slate-700 space-y-2 avoid-break">
          <strong className="text-slate-900 block">
            Audit &amp; Methodology Formula Basis (Hazardous Add-On):
          </strong>
          {entries.map((entry, idx) => {
            const m = calculateHazardousItemMetrics(entry);
            return (
              <div
                key={entry.id}
                className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1"
              >
                <div className="font-semibold text-slate-900">
                  HW #{idx + 1}:{' '}
                  {isValidHazText(entry.streamDescription)
                    ? entry.streamDescription.trim()
                    : `${entry.presetCategory} (${NOT_PROVIDED})`}
                </div>
                <div className="font-mono text-[10px] text-slate-700">
                  Mass Formula: {m.conversionFormulaText}
                </div>
                <div className="font-mono text-[10px] text-slate-700">
                  Mass Balance: Diverted {formatKgVal(m.divertedKg)} kg ({formatFixedWithCommas(m.divertedTons, 3)} t) | Landfilled/Residue {formatKgVal(m.landfilledKg)} kg ({formatFixedWithCommas(m.landfilledTons, 3)} t)
                </div>
                <div className="text-[10px] text-slate-600">
                  Equivalency Basis (Modeled Estimate): {m.modeledFactorBasis}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hazardous Waste & Chain-of-Custody Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl avoid-break">
        <table className="w-full min-w-[780px] text-left text-[11px] border-collapse">
          <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Stream &amp; SAWIC / GN R.635</th>
              <th className="py-2.5 px-3">Treatment / Disposal Route</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Converted Mass &amp; Basis</th>
              <th className="py-2.5 px-3">Weighbridge &amp; Transporter</th>
              <th className="py-2.5 px-3">Receiving Facility &amp; SDC / Manifest</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Compliance Check</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {entries.map((entry) => {
              const m = calculateHazardousItemMetrics(entry);
              const descValid = isValidHazText(entry.streamDescription);
              const ticketValid = isValidHazText(entry.weighbridgeTicketNo);
              const carrierValid = isValidHazText(entry.transporterRef);
              const facilityValid = isValidHazText(entry.receivingFacility);
              const certRefValid =
                entry.certificateStatus !== 'Pending Verification / Not Provided' &&
                isValidHazText(entry.certificateRef);
              const fileValid = isValidHazFile(entry.fileName);

              return (
                <tr key={entry.id} className="align-top">
                  <td className="py-2.5 px-3 max-w-[180px] break-words">
                    <span className="font-bold text-slate-900 block">
                      {descValid ? (
                        entry.streamDescription.trim()
                      ) : (
                        <span className="text-amber-800 italic">
                          {entry.presetCategory} ({NOT_PROVIDED})
                        </span>
                      )}
                    </span>
                    <span className="block font-mono text-[10px] text-slate-600">
                      {entry.sawicCode}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      {entry.hazardRating} · {entry.landfillType}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 max-w-[175px] break-words">
                    <span className="font-medium text-slate-900 block">
                      {entry.treatmentRoute}
                    </span>
                    <span className="block text-[10px] text-slate-600 font-mono mt-0.5">
                      {m.hasPartialLandfillSplit
                        ? `Diverted: ${formatKgVal(m.divertedKg)} kg (${formatFixedWithCommas(m.divertedTons, 3)} t)`
                        : m.isLandfilled
                        ? 'Disposal (0% diverted · 0 credit)'
                        : '100% Diverted / Treated'}
                    </span>
                    {m.hasPartialLandfillSplit && (
                      <span className="block text-[10px] text-amber-900 font-mono">
                        Residue/Landfill: {formatKgVal(m.landfilledKg)} kg (
                        {formatFixedWithCommas(m.landfilledTons, 3)} t · 0 credit)
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    <span className="font-bold text-slate-900 block whitespace-nowrap">
                      {formatKgVal(m.massKg)} kg ({formatFixedWithCommas(m.massTons, 3)} t)
                    </span>
                    <span className="block font-sans text-[10px] text-slate-500">
                      {m.isModeledVolumeConversion
                        ? m.hasValidDensity
                          ? `Modeled Density Conversion (${formatKgVal(m.sanitizedQuantity)} L × ${m.appliedDensityKgPerLitre} kg/L)`
                          : `Modeled Density Conversion (${formatKgVal(m.sanitizedQuantity)} L × Density Pending)`
                        : `Direct Scale Weight (${
                            entry.unit === 'tonnes'
                              ? `${m.sanitizedQuantity} t × 1,000`
                              : `${formatKgVal(m.sanitizedQuantity)} kg ÷ 1,000`
                          })`}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 font-mono text-[10px] space-y-0.5 max-w-[170px] break-words">
                    <div>
                      <span className="font-sans text-slate-500">Ticket: </span>
                      <span
                        className={
                          ticketValid
                            ? 'font-semibold text-slate-900'
                            : 'font-sans text-amber-800 italic'
                        }
                      >
                        {ticketValid ? entry.weighbridgeTicketNo.trim() : NOT_PROVIDED}
                      </span>
                    </div>
                    <div>
                      <span className="font-sans text-slate-500">Carrier: </span>
                      <span
                        className={
                          carrierValid
                            ? 'font-semibold text-slate-900'
                            : 'font-sans text-amber-800 italic'
                        }
                      >
                        {carrierValid ? entry.transporterRef.trim() : NOT_PROVIDED}
                      </span>
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-[10px] space-y-0.5 max-w-[200px] break-words">
                    <div
                      className={
                        facilityValid
                          ? 'font-semibold text-slate-900'
                          : 'text-amber-800 italic'
                      }
                    >
                      {facilityValid ? entry.receivingFacility.trim() : NOT_PROVIDED}
                    </div>
                    <div
                      className={`font-mono ${
                        entry.certificateStatus === 'Pending Verification / Not Provided'
                          ? 'text-amber-800 font-sans italic'
                          : 'text-slate-600'
                      }`}
                    >
                      {entry.certificateStatus}
                      {certRefValid
                        ? ` (${entry.certificateRef.trim()})`
                        : entry.certificateStatus !== 'Pending Verification / Not Provided' &&
                          !fileValid
                        ? ` (Ref #: ${NOT_PROVIDED})`
                        : ''}
                    </div>
                    {fileValid && entry.fileName && (
                      <div className="flex items-start gap-1 text-emerald-900 font-semibold">
                        <Paperclip className="w-3 h-3 shrink-0 mt-0.5" />
                        <span className="break-all leading-tight">
                          {entry.fileName}
                        </span>
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    {m.complianceCheckNeeded ? (
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-950 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>Compliance Check Needed</span>
                        </span>
                        <span className="block text-[9px] text-amber-900 leading-tight">
                          {m.missingComplianceFields.slice(0, 3).join(', ')}
                          {m.missingComplianceFields.length > 3
                            ? ` (+${m.missingComplianceFields.length - 3} more)`
                            : ''}
                        </span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Complete (Client-Supplied)</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-slate-50 font-mono text-[10px] font-bold text-slate-900 border-t border-slate-200">
            <tr>
              <td className="py-2.5 px-3 font-sans uppercase text-slate-700" colSpan={2}>
                Hazardous Ledger Totals ({summary.totalEntriesCount} stream
                {summary.totalEntriesCount === 1 ? '' : 's'} ·{' '}
                {summary.hazardousDiversionRatePct.toFixed(1)}% Diverted)
              </td>
              <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                {formatKgVal(summary.totalGeneratedKg)} kg (
                {formatFixedWithCommas(summary.totalGeneratedTons, 3)} t)
              </td>
              <td className="py-2.5 px-3 text-emerald-900 tabular-nums" colSpan={2}>
                Diverted: {formatKgVal(summary.totalDivertedKg)} kg (
                {formatFixedWithCommas(summary.totalDivertedTons, 3)} t) · Landfilled/Residue:{' '}
                {formatKgVal(summary.totalLandfilledKg)} kg (
                {formatFixedWithCommas(summary.totalLandfilledTons, 3)} t)
              </td>
              <td className="py-2.5 px-3 text-center font-sans">
                {summary.complianceCompleteCount}/{summary.totalEntriesCount} Complete
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Dedicated Regulatory & Methodology References Block */}
      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5 text-[11px] text-slate-700 avoid-break">
        <div className="flex items-center gap-1.5 font-bold text-slate-900 uppercase text-[10px] tracking-wider">
          <Scale className="w-3.5 h-3.5 text-emerald-800" />
          <span>
            Regulatory &amp; Methodology References (Hazardous Waste &amp; Controlled Streams)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 leading-relaxed">
          <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
            <strong className="text-slate-900 block">
              Statutory &amp; Classification Frameworks (South Africa):
            </strong>
            <p>
              Classification, containment, and manifest tracking align with the{' '}
              <strong>National Environmental Management: Waste Act 59 of 2008 (NEM:WA)</strong>,{' '}
              <strong>Waste Classification and Management Regulations (GN R.633 of 2013)</strong>,{' '}
              <strong>National Norms and Standards for Disposal of Waste to Landfill (GN R.634 of 2013)</strong>,{' '}
              <strong>National Norms and Standards for the Assessment of Waste for Landfill Disposal (GN R.635 of 2013)</strong>,{' '}
              <strong>SAWIC / SAWIS</strong> reporting categories (HW 01–HW 99), and applicable{' '}
              <strong>Section 18 EPR</strong> schemes (e.g., hazardous WEEE, batteries, lighting, waste oils).
            </p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
            <strong className="text-slate-900 block">
              Reporting Principles, Metric-Tonne Formulas &amp; Formal Audit Sign-Off:
            </strong>
            <p>
              Disclosure structure follows <strong>GHG Protocol, ISO 14064-1, and GRI 306: Waste (2020)</strong> separation principles strictly per <strong>1,000 kg metric tonne</strong>.{' '}
              <span className="font-mono text-[10px]">
                Mass (kg) = kg × 1 (÷ 1,000 = t) | t × 1,000 | L × density (kg/L); Diverted (kg) = Mass − Residue/Landfill; Hazardous Diversion % = (Diverted ÷ Total Hazardous) × 100 (Landfill = 0% &amp; 0 recovery credit).
              </span>{' '}
              Actual mass/volume totals come from weighbridge tickets, manifests, and Safe Disposal Certificates (SDCs); recovery equivalents are indicative estimates modeled on <strong>US EPA WARM v16</strong> (metric-adjusted), <strong>UK DESNZ/DEFRA</strong>, <strong>IPCC 2006</strong>, <strong>DFFE SA grid factors</strong> (2024 NGGEF 0.960 / 2022 NGGEF 0.931 tCO2e/MWh), ROSE Foundation, and eWASA (not measured meter data or certified offsets).{' '}
              <strong>
                Site-specific laboratory Safety Data Sheets (SDS), Total/Leachable Concentration (TC/LC / TCLP) assessments per GN R.635, and facility-verified emission factors must be attached for formal audit sign-off.
              </strong>
            </p>
          </div>
        </div>
        <FormalSourceCitationTable className="pt-2" />
      </div>
    </div>
  );
};
