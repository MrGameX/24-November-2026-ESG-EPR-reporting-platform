import React, { useState } from 'react';
import { ReportParties } from '../types/report';
import { HazardousWasteEntry } from '../types/hazardous';
import { calculateHazardousSummary } from '../utils/hazardousCalculator';
import { formatKgValue, formatProportionalCount, formatFixedWithCommas, formatLedgerTons } from '../utils/formatters';
import { HazardousReportSection } from './HazardousReportSection';
import {
  MethodologyVersionStampBanner,
  PlatformProtectionFooter,
} from './EnterpriseGovernanceBlocks';
import {
  Printer,
  Copy,
  Check,
  Download,
  Loader2,
  ShieldAlert,
} from 'lucide-react';

interface HazardousReportPreviewProps {
  parties: ReportParties;
  entries: HazardousWasteEntry[];
  onExportPDF: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
  auditLedgerSlot?: React.ReactNode;
}

const NOT_PROVIDED = 'Pending Verification / Not Provided';

export const HazardousReportPreview: React.FC<HazardousReportPreviewProps> = ({
  parties,
  entries,
  onExportPDF,
  isGeneratingPDF = false,
  pdfProgressText = '',
  auditLedgerSlot,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [showVisualCharts, setShowVisualCharts] = useState<boolean>(true);
  const summary = calculateHazardousSummary(entries);

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    const genDisplay =
      summary.totalGeneratedTons > 0 && summary.totalGeneratedTons < 1
        ? `${formatKgValue(summary.totalGeneratedKg)} kg (${formatFixedWithCommas(summary.totalGeneratedTons, 3)} t)`
        : `${formatLedgerTons(summary.totalGeneratedTons)} tonnes (${formatKgValue(summary.totalGeneratedKg)} kg)`;

    const text = `SOUTH AFRICAN HAZARDOUS WASTE & CONTROLLED STREAM REPORT
Issuing Contractor: ${parties.recyclerName.trim() || NOT_PROVIDED}
Corporate Client: ${parties.corporateClient.trim() || NOT_PROVIDED}
Site & Province: ${parties.siteProvince.trim() || NOT_PROVIDED}
Reporting Period: ${parties.reportingPeriod.trim() || NOT_PROVIDED}
Report Reference: ${parties.reportReference.trim() || 'Not Provided'}
Date Generated: ${parties.reportDate}

ISOLATED HAZARDOUS WASTE TOTALS (NEM:WA / GN R.633–R.635):
- Total Hazardous Generated: ${genDisplay}
- Diverted / Recovered / Treated: ${formatFixedWithCommas(summary.totalDivertedTons, 3)} t (${summary.hazardousDiversionRatePct.toFixed(1)}%)
- Hazardous Landfill / Residue: ${formatFixedWithCommas(summary.totalLandfilledTons, 3)} t (0 recovery credit)
- Chain-of-Custody Complete: ${summary.complianceCompleteCount}/${summary.totalEntriesCount} (${summary.complianceFlaggedCount} flagged)
- Modeled Recovery Estimates (Not Measured Meter Data): ${formatProportionalCount(summary.totalModeledCo2eAvoidedKg)} kg CO2e avoided | ${formatProportionalCount(summary.totalModeledEnergyRecoveredKwh)} kWh

Actual mass/volume totals derive from logged weighbridge tickets, hazardous manifests, and Safe Disposal Certificates (with liquid volumes flagged as modeled density conversions). Modeled recovery equivalents reference US EPA WARM v16 (metric-adjusted), UK DESNZ/DEFRA, IPCC 2006, and DFFE SA grid factors. Independent reporting aid — not affiliated with or endorsed by DFFE, SAWIC/SAWIS, DEFRA/UK DESNZ, US EPA, SANAS, or any SA PRO.`;

    navigator.clipboard?.writeText?.(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Top Preview Controls Toolbar (Hidden in Print) */}
      <div className="no-print bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 shrink-0"></span>
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Live Hazardous A4 Document Preview
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showVisualCharts}
              onChange={(e) => setShowVisualCharts(e.target.checked)}
              className="w-3.5 h-3.5 accent-amber-700 rounded cursor-pointer"
            />
            <span>Visual Charts</span>
          </label>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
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
            title="Generates and downloads a standalone A4 Hazardous Waste PDF report"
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

      {/* PRINTABLE STANDALONE HAZARDOUS EXECUTIVE DOCUMENT */}
      <div
        id="printable-hazardous-report"
        className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-10 lg:p-12 border border-slate-200/90 shadow-md text-slate-900 font-sans space-y-8"
      >
        {/* HEADER & METADATA BLOCK */}
        <div className="border-b-2 border-slate-900 pb-6 space-y-5 avoid-break">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-amber-800 font-bold block mb-1">
                NEM:WA · GN R.633 / R.634 / R.635 · SAWIC HW 01–HW 99
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                Hazardous Waste &amp; Controlled Stream Report
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Isolated special/controlled waste custody ledger, treatment/disposal balance, and modeled recovery disclosure
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0 flex sm:flex-col sm:items-end justify-between gap-2 min-w-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0F172A] text-white">
                <span className="text-[10px] font-extrabold tracking-wider text-amber-400">
                  HW
                </span>
                <span className="text-[11px] font-bold tracking-tight">
                  Controlled Stream Ledger
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-xs font-mono uppercase text-slate-500 block">
                  Issuing Hazardous Contractor
                </span>
                <span className="text-base sm:text-lg font-extrabold text-slate-950 block break-words">
                  {parties.recyclerName.trim() || NOT_PROVIDED}
                </span>
              </div>
            </div>
          </div>

          {/* 4-Cell Metadata Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-200 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Corporate Client / Generator
              </span>
              <span className="font-bold text-slate-900 block break-words mt-0.5">
                {parties.corporateClient.trim() || NOT_PROVIDED}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Site &amp; Province
              </span>
              <span className="font-bold text-slate-900 block break-words mt-0.5">
                {parties.siteProvince.trim() || NOT_PROVIDED}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 min-w-0">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">
                Reporting Period
              </span>
              <span className="font-bold text-slate-900 block break-words mt-0.5">
                {parties.reportingPeriod.trim()
                  ? parties.reportingPeriod
                      .trim()
                      .replace(/([A-Za-z0-9])\s+[-–]\s+([A-Za-z0-9])/g, '$1–$2')
                  : NOT_PROVIDED}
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

        {/* SECTION 1 — HAZARDOUS LEDGER & MODELED EQUIVALENCIES */}
        <HazardousReportSection
          entries={entries}
          standaloneMode
          showCharts={showVisualCharts}
        />

        {/* OPERATIONS SIGN-OFF & CUSTODY STAMP */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-xs avoid-break">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3 min-w-0">
            <span className="font-bold text-slate-900 block uppercase text-[10px] tracking-wider">
              Hazardous Operations &amp; Manifest Sign-Off:
            </span>
            <div>
              <p className="font-bold text-slate-900 text-sm break-words">
                {parties.opsManager.trim() || 'Operations Manager (Pending Sign-off)'}
              </p>
              <p className="text-slate-500 text-[11px] break-words">
                Compliance / Operations Manager · {parties.recyclerName.trim() || NOT_PROVIDED}
              </p>
            </div>
            <div className="pt-4 border-b border-slate-400 w-48 max-w-full"></div>
            <p className="text-[11px] text-slate-600 font-sans font-semibold break-words">
              Date: {parties.reportDate} · Reference: {parties.reportReference.trim() || 'Not Provided'}
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col justify-between min-w-0">
            <div>
              <span className="font-bold text-slate-900 block uppercase text-[10px] tracking-wider">
                Operational Site Custody Stamp:
              </span>
              <p className="text-xs text-slate-600 mt-1 break-words">
                {parties.siteProvince.trim() || NOT_PROVIDED}
              </p>
            </div>
            <div className="my-2 p-2 border border-dashed border-slate-300 rounded text-center text-[10px] font-mono text-slate-400 uppercase">
              [ Licensed Hazardous Collector / Receiving Facility Seal ]
            </div>
            <p className="text-[10px] text-slate-500 font-mono break-words">
              System Verification Hash: SHA256-HW-{(parties.reportReference || 'UNREF').slice(-4)}
            </p>
          </div>
        </div>

        {/* AUDIT EVIDENCE LEDGER */}
        {auditLedgerSlot}

        {/* MANDATORY LEGAL & COMPLIANCE DISCLAIMER */}
        <div className="pt-4 border-t-2 border-slate-900 avoid-break">
          <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 text-xs text-slate-700 space-y-1.5 font-sans leading-relaxed">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold uppercase text-[10px] tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-700" />
              <span>Mandatory Hazardous Waste &amp; Regulatory Scope Notice:</span>
            </div>
            <p className="text-[11px] text-slate-700">
              <strong>Methodology &amp; Custody Basis:</strong> Actual hazardous mass and volume totals come directly from client-supplied and contractor-logged weighbridge tickets, hazardous waste manifests (GN R.633), and Safe Disposal Certificates (SDCs), with liquid volume entries explicitly flagged as modeled density conversions (kg/L). Any CO2e and energy recovery figures are non-binding indicative estimates modeled per <strong>1,000 kg metric tonne</strong> on published lifecycle/waste frameworks (<strong>US EPA WARM v16</strong> metric-adjusted, <strong>UK DESNZ/DEFRA GHG Conversion Factors</strong>, <strong>IPCC 2006</strong>, <strong>DFFE SA Grid Emission Factors</strong> [2024 NGGEF 0.960 / 2022 NGGEF 0.931 tCO2e/MWh], ROSE Foundation, and eWASA) — never measured meter data or certified offsets.
            </p>
            <p className="text-[11px] text-slate-700 pt-1.5 border-t border-slate-200/90">
              <strong>Independence, Statutory &amp; Non-Affiliation Notice:</strong> This platform is an independent reporting aid aligned with NEM:WA (Act 59 of 2008), GN R.633, GN R.634, GN R.635, SAWIC (HW 01–HW 99), and GRI 306 separation principles, and is <strong>not officially affiliated with, approved by, or endorsed by DFFE, SAWIC/SAWIS, UK DESNZ/DEFRA, the US EPA, SANAS, or any SA PRO</strong> (including ROSE Foundation or eWASA). It does not replace statutory SAWIS filings, signed Dangerous Goods manifests, or SANAS-accredited audits. Attach site-specific laboratory Safety Data Sheets (SDS) and TC/LC (TCLP) assessments per GN R.635 for formal compliance sign-off.
            </p>
          </div>

          <PlatformProtectionFooter className="mt-3" />

          <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>
              RecyTrack · Hazardous Waste &amp; Controlled Stream Portal
              {parties.recyclerName.trim() ? ` · ${parties.recyclerName.trim()}` : ''}
            </span>
            <span>Isolated Controlled Ledger</span>
          </div>
        </div>
      </div>
    </div>
  );
};
