import React from 'react';
import { SA_CONVERSION_FACTORS, MaterialCategory } from '../types/report';
import { WEEE_COMPONENT_FACTORS, WEEE_SIZE_CATEGORY_META } from '../types/weee';
import { METHODOLOGY_VERSION_CONTROL_ROWS } from '../utils/ifrsReadinessCalculator';
import {
  MeasuredPrimaryBadge,
  ModeledEstimateBadge,
  MethodologyVersionStampBanner,
  FormalSourceCitationTable,
  PlatformProtectionFooter,
} from './EnterpriseGovernanceBlocks';
import {
  Download,
  Loader2,
  BookOpen,
  ShieldCheck,
  Scale,
  Calculator,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
} from 'lucide-react';

interface FaqMethodologySectionProps {
  onExportFaqPDF: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
  onBackToWorkspace?: () => void;
}

const PRIMARY_PRO_STREAMS: MaterialCategory[] = [
  'Paper & Cardboard',
  'PET Plastic',
  'HDPE / LDPE / PP Plastics',
];

const ADDITIONAL_STREAMS: MaterialCategory[] = [
  'Glass',
  'Aluminium & Non-Ferrous Metals',
  'Ferrous Metals (Steel/Tin)',
  'E-Waste (WEEE)',
  'Textiles & Cotton',
];

export const FaqMethodologySection: React.FC<FaqMethodologySectionProps> = ({
  onExportFaqPDF,
  isGeneratingPDF = false,
  pdfProgressText = '',
  onBackToWorkspace,
}) => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="no-print bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBackToWorkspace && (
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Report</span>
            </button>
          )}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
              PRO & Auditor Validation Specification
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
              Methodology, Calculation Logic & Auditor FAQ
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onExportFaqPDF}
          disabled={isGeneratingPDF}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#006838] hover:bg-[#00522c] disabled:opacity-75 text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          {isGeneratingPDF ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{pdfProgressText || 'Generating FAQ PDF...'}</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Download FAQ & Methodology (PDF)</span>
            </>
          )}
        </button>
      </div>

      {/* PRINTABLE FAQ & METHODOLOGY DOCUMENT */}
      <div
        id="printable-faq"
        className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-12 border border-slate-200/90 shadow-md text-slate-900 font-sans space-y-8"
      >
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-6 space-y-3 avoid-break">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-800 font-bold block mb-1">
                Technical Validation &amp; Governance Specification
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                Methodology, Conversion Multipliers & Auditor FAQ
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                RecyTrack · South African Material Diversion &amp; Sustainability Reporting · Prepared for Clients, SA PROs (PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA, ROSE Foundation) &amp; External ESG Reviewers
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0 text-xs font-mono text-slate-500">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#0F172A] text-white font-sans mb-1.5">
                <span className="text-[10px] font-extrabold text-emerald-400">SA</span>
                <span className="text-[11px] font-bold">RecyTrack · ESG Reporting</span>
              </div>
              <span className="block font-bold text-slate-900">DFFE NGGEF 0.960 / 0.931</span>
              <span className="block">WARM v16 · DESNZ/DEFRA · IPCC 2006</span>
              <span className="block">NEM:WA · Sec. 18 EPR · SAWIS</span>
            </div>
          </div>
          <MethodologyVersionStampBanner className="mt-1" />
        </div>

        {/* DEDICATED METHODOLOGY VERSION-CONTROL TABLE */}
        <div className="space-y-3 avoid-break">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-200 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Methodology &amp; Regulatory Version-Control Register</span>
            </h2>
            <span className="text-[10px] font-mono text-slate-500">
              Audit Baseline Verification
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Methodology</th>
                  <th className="py-2.5 px-3">Version</th>
                  <th className="py-2.5 px-3">Effective Date</th>
                  <th className="py-2.5 px-3">Applied Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {METHODOLOGY_VERSION_CONTROL_ROWS.map((row) => (
                  <tr key={row.methodology}>
                    <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {row.methodology}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-800">
                      {row.version}
                    </td>
                    <td className="py-2 px-3 font-semibold text-emerald-800 whitespace-nowrap">
                      {row.effectiveDate}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{row.scope}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ ITEMS (Q1 - Q12) */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2 avoid-break">
            <BookOpen className="w-4 h-4 text-emerald-700" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700">
              Part 1 — Core Methodology, SA Regulatory &amp; PRO Audit FAQ (Q1–Q16)
            </h2>
          </div>

          {/* Q1 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q1: How does the system enforce consistent mass-balance calculation rules across departments?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              All operational inputs pass through a <strong>single deterministic calculation pass</strong> whenever data is entered or modified. Before any environmental or socio-economic totals are aggregated, each material row is sanitized (negative or blank gross weights default to zero) and contamination/rejection deductions are strictly clamped between 0% and 100%:
            </p>
            <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 font-mono text-xs text-slate-900 font-semibold">
              Net Recycled Tonnes = [Gross kg × (1 − Contamination %)] / 1,000
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Because <strong>Operational Recovery</strong> (gross weight, sorting losses, and net baled mass), <strong>Compliance & Diversion</strong> (SAWIC codes, Tier 1 substantiation score, and Scope 3 / airspace outputs), and <strong>Financial / EPR Socio-Economic ("S" Pillar)</strong> views all read directly from the exact same <code className="font-mono bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-900">netRecycledTons</code> array and line-item dataset, cross-departmental discrepancies and manual spreadsheet formula drift are minimized.
            </p>
          </div>

          {/* Q2 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q2: Which South African regulatory frameworks and standards does the reporting align with?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              The reporting architecture and factor calibration align with the following South African statutory and international ESG disclosure frameworks:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              <li className="bg-white p-3 rounded-xl border border-slate-200">
                <strong className="text-slate-900 block">NEM:WA &amp; SAWIC / SAWIS Categorisation</strong>
                National Environmental Management: Waste Act (Act No. 59 of 2008) &amp; GN R.625 Waste Information Regulations using SAWIS Annexure 3 codes (<span className="font-mono font-semibold">GW 50</span> Paper, <span className="font-mono font-semibold">GW 51</span> Plastics, <span className="font-mono font-semibold">GW 52</span> Glass, <span className="font-mono font-semibold">GW 53</span> Metals, <span className="font-mono font-semibold">GW 18</span> Decontaminated WEEE, <span className="font-mono font-semibold">GW 20</span> Organics, <span className="font-mono font-semibold">GW 10/99</span> Clean Textiles, <span className="font-mono font-semibold">HW 01–99</span> Hazardous).
              </li>
              <li className="bg-white p-3 rounded-xl border border-slate-200">
                <strong className="text-slate-900 block">NEM:WA Section 18 EPR &amp; SA PROs</strong>
                Structured for South African PRO material tracking (<strong>PETCO</strong>, <strong>Polyco</strong>, <strong>Fibre Circle</strong>, <strong>MetPac-SA</strong>, <strong>TGRC</strong>, <strong>eWASA</strong>, <strong>ROSE Foundation</strong>) plus Informal Waste Reclaimer &amp; SMME buy-back disbursements (ZAR).
              </li>
              <li className="bg-white p-3 rounded-xl border border-slate-200">
                <strong className="text-slate-900 block">DFFE Official Grid Emission Factors</strong>
                Calibrated to DFFE Grid Emission Factors Reports: 2024 <span className="font-mono font-semibold whitespace-nowrap">NGGEF 0.960 tCO2e/MWh</span> (<span className="font-mono whitespace-nowrap">0.960 kg CO2e/kWh</span>) &amp; 2022 <span className="font-mono font-semibold whitespace-nowrap">NGGEF 0.931 tCO2e/MWh</span>, plus <span className="font-mono font-semibold whitespace-nowrap">DLGEF 0.071 tCO2e/MWh</span>.
              </li>
              <li className="bg-white p-3 rounded-xl border border-slate-200">
                <strong className="text-slate-900 block">US EPA WARM v16, UK DESNZ/DEFRA &amp; IFRS</strong>
                GHG Protocol Scope 3 (Cat. 5), US EPA WARM v16 (adjusted from US short tons to <strong>1,000 kg metric tonnes</strong> via × 1.10231), UK DESNZ/DEFRA, IPCC 2006, and JSE / IFRS S1 &amp; S2 disclosure support.
              </li>
            </ul>
          </div>

          {/* Q3 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q3: What exact conversion multipliers per net metric tonne (1,000 kg) are built into the engine?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Every environmental metric multiplies strictly against <strong>Net Recycled Metric Tonnes (1,000 kg/t — never unadjusted 907.185 kg US short tons)</strong> using the transparent per-tonne constants below (primary PRO validation streams listed first, followed by the additional South African material streams supported by the engine):
            </p>

            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Material Stream & SAWIC Code</th>
                    <th className="py-2.5 px-3 text-right">Landfill Airspace (m3/t)</th>
                    <th className="py-2.5 px-3 text-right text-emerald-800 whitespace-nowrap">Scope 3 Carbon (tCO2e/t)</th>
                    <th className="py-2.5 px-3 text-right">Electricity (kWh / MWh per t)</th>
                    <th className="py-2.5 px-3 text-right">Water Conserved (L/t)</th>
                    <th className="py-2.5 px-3 text-right">Trees Spared (trees/t)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                  {PRIMARY_PRO_STREAMS.map((stream) => {
                    const f = SA_CONVERSION_FACTORS[stream];
                    return (
                      <tr key={stream} className="bg-emerald-50/20">
                        <td className="py-2.5 px-3 font-sans font-bold text-slate-900">
                          {stream}
                          <span className="block text-[10px] font-mono font-normal text-emerald-800">
                            {f.sawicCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{f.landfillFactor.toFixed(1)} m3</td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-bold text-emerald-800 whitespace-nowrap">
                          {f.carbonFactor.toFixed(2)} tCO2e
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {f.energyFactor.toLocaleString()} kWh ({(f.energyFactor / 1000).toFixed(1)} MWh)
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{f.waterFactor.toLocaleString()} L</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{f.treesFactor}</td>
                      </tr>
                    );
                  })}
                  {ADDITIONAL_STREAMS.map((stream) => {
                    const f = SA_CONVERSION_FACTORS[stream];
                    return (
                      <tr key={stream}>
                        <td className="py-2 px-3 font-sans font-medium text-slate-800">
                          {stream}
                          <span className="block text-[10px] font-mono text-slate-500">
                            {f.sawicCode}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">{f.landfillFactor.toFixed(1)} m3</td>
                        <td className="py-2 px-3 text-right tabular-nums text-emerald-800 font-semibold whitespace-nowrap">
                          {f.carbonFactor.toFixed(2)} tCO2e
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          {f.energyFactor.toLocaleString()} kWh ({(f.energyFactor / 1000).toFixed(2)} MWh)
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">{f.waterFactor.toLocaleString()} L</td>
                        <td className="py-2 px-3 text-right tabular-nums">{f.treesFactor}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Note: &apos;0&apos; indicates streams without a direct tree-preservation equivalency in the v1.2 benchmark table; per-tonne multipliers represent fixed v1.2 lookup constants calibrated to the cited frameworks.
            </p>
          </div>

          {/* Q4 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q4: How does the system separate substantiated evidence from self-reported weights?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              The engine applies a strict two-tier evidence validation rule to every logged stream so sustainability managers and third-party reviewers can immediately distinguish physical scale custody from unsubstantiated entries:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3.5 rounded-xl border border-emerald-200">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Tier 1: Substantiated (Physical Evidence)</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Requires a valid documentary proof type (<strong>Weighbridge Ticket</strong>, <strong>Safe Disposal Certificate [SDC]</strong>, or <strong>Recycler Manifest</strong>) paired with either a non-empty Document Reference # or an uploaded physical proof scan.
                </p>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                  <Scale className="w-4 h-4 text-slate-500" />
                  <span>Tier 2: Self-Reported</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Automatically flags entries marked as <span className="font-mono">None / Self-Reported</span> or lacking both a reference number and an uploaded file. The Executive Summary displays the <strong>Tier 1 Evidence Score (%)</strong> (<code className="font-mono">Tier 1 Net Tons / Total Net Tons</code>).
                </p>
              </div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Data Confidence Indicators:</strong> Reports classify mass weights by substantiation level (<strong>High Substantiation</strong> ≥80% Tier 1; <strong>Moderate</strong> 40–79%; <strong>Preliminary</strong> &lt;40%), while Scope 3 CO2e, kWh, water, and tree metrics are explicitly labeled as <strong>Modeled Lifecycle Estimates</strong> (calculated per 1,000 kg metric tonne alongside per-tonne intensity benchmarks: <span className="font-mono">tCO2e/t</span>, <span className="font-mono">kWh/t</span>, <span className="font-mono">L/t</span>).
            </div>
          </div>

          {/* Q5 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q5: How are material streams isolated for South African PRO reporting (PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA)?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Material streams map to discrete SAWIC codes so PRO-regulated packaging and WEEE tonnages are never blended together in diversion tables or carbon math:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              <li>
                <strong>Paper &amp; Cardboard (<span className="font-mono">GW 50</span> — Fibre Circle):</strong> Tracked separately (<span className="font-mono whitespace-nowrap">1.15 tCO2e/t</span>; <span className="font-mono whitespace-nowrap">4,000 kWh/t</span>) for K4 corrugated board, kraft, and mixed paper.
              </li>
              <li>
                <strong>PET Plastic (<span className="font-mono">GW 51 - Plastics - PET</span> — PETCO):</strong> Isolated with dedicated rPET bottle-to-bottle conversion factors (<span className="font-mono whitespace-nowrap">1.85 tCO2e/t</span>; <span className="font-mono whitespace-nowrap">5,800 kWh/t</span>) for <strong>PETCO</strong>-aligned tracking.
              </li>
              <li>
                <strong>HDPE / LDPE / PP Plastics (<span className="font-mono">GW 51 - Plastics - Polyolefins</span> — Polyco):</strong> Rigid HDPE, LDPE flexible film, and PP are grouped under polyolefin factors (<span className="font-mono whitespace-nowrap">1.55 tCO2e/t</span>; <span className="font-mono whitespace-nowrap">5,100 kWh/t</span>) for <strong>Polyco</strong>-aligned tracking (extensible to <span className="font-mono">GW 51-01..04</span> resin sub-codes).
              </li>
              <li>
                <strong>Glass (<span className="font-mono">GW 52</span> — TGRC), Metals (<span className="font-mono">GW 53</span> — MetPac-SA) &amp; Decontaminated WEEE (<span className="font-mono">GW 18</span> — eWASA):</strong> Glass cullet (<span className="font-mono">0.35 tCO2e/t</span>), Non-Ferrous Aluminium (<span className="font-mono">9.20 tCO2e/t</span>) vs. Ferrous Steel/Tin (<span className="font-mono">1.80 tCO2e/t</span>), and decontaminated non-hazardous WEEE (<span className="font-mono">2.40 tCO2e/t</span>; note SAWIS <span className="font-mono">GW 54</span> is Tyres, whereas unstripped hazardous WEEE uses <span className="font-mono">HW19</span> and extracted battery/lamp residues use <span className="font-mono">HW 04</span>) are kept separate for downstream reconciliation.
              </li>
              <li>
                <strong>Clean Textiles &amp; Cotton (<span className="font-mono">GW 10 / GW 99</span> — No Mandatory SA PRO Yet):</strong> Applies strictly to clean, uncontaminated pre-consumer off-cuts or dry garments verified by an off-taker slip (industrial rag/insulation downcycling or reuse; <span className="font-mono">2.10 tCO2e/t</span> modeled benchmark). Oil- or solvent-contaminated rags must be logged in the Hazardous Waste Portal (<span className="font-mono">HW 03</span>).
              </li>
            </ul>
          </div>

          {/* Q6 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q6: What are the audit and regulatory scope boundaries of this report?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              All outputs generated by this application are <strong>indicative sustainability and mass-balance disclosures</strong> built to support corporate ESG tracking, JSE Sustainability Disclosure Guidance (Metrics E1.2 & E3.1), and IFRS S1/S2 reporting. They do <strong>not</strong> constitute a SANAS-accredited verification, tradable carbon offset credits, or an official statutory DFFE, PRO, or SAWIC regulatory filing.
            </p>
          </div>

          {/* Q7 (Additive Organic Waste & Standalone ESG Equivalencies) */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q7: How are Organic Waste (SAWIC GW 20) streams and Standalone ESG Equivalencies handled?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Organic Waste is classified under the <strong>National Environmental Management: Waste Act (Act 59 of 2008)</strong>, <strong>SAWIC (GW 20)</strong> (including optional sub-types <strong>GW 20.01 Garden/Green Waste</strong> and <strong>GW 20.02 Food Waste</strong>), and the <strong>DFFE National Norms and Standards for the Treatment of Organic Waste</strong>. Notably, organic waste falls under DFFE Norms &amp; Standards rather than Section 18 EPR packaging regulations. Moisture/contamination deductions (%) adjust gross weight to Net Diverted Weight, and treatment pathways cover Composting, Anaerobic Digestion (Biogas), Black Soldier Fly (BSF) Beneficiation, and Food Redistribution.
            </p>
            <div className="bg-white rounded-xl border border-slate-200 p-3.5 text-[11px] text-slate-700 space-y-1.5">
              <strong className="text-slate-900 block">
                Standalone ESG Equivalencies Module (Per 1,000 kg / 1 Metric Ton Net Diverted — Scales Proportionally from 1 kg Upwards):
              </strong>
              <p className="text-[11px] text-slate-600">
                There is no 1-tonne minimum threshold: for SMMEs, offices, and hospitality venues generating under 1 metric ton (1,000 kg) per annum, all calculations scale linearly per kilogram and Executive KPIs automatically switch to kilogram (kg) and 3-decimal tonnage precision (0.xxx t) so small-volume impacts are never rounded to zero.
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Organic Waste (GW 20):</strong> 600 kg CO2e avoided | 18,000 L embedded water saved | 350 kg nutrient-rich compost produced (Composting / BSF only)
                </li>
                <li>
                  <strong>Paper &amp; Cardboard (GW 50):</strong> 1,150 kg CO2e avoided | 26,500 L water saved | 17 mature trees preserved
                </li>
                <li>
                  <strong>Plastics (GW 51 — PET / Polyolefins):</strong> 1,850 / 1,550 kg CO2e avoided | 5,000 / 4,500 L water saved | 5,800 / 5,100 kWh energy saved
                </li>
                <li>
                  <strong>Metals (GW 53 — Non-Ferrous / Ferrous):</strong> 9,200 / 1,800 kg CO2e avoided | 8,500 / 3,200 L water saved | 46,000 / 9,000 km passenger vehicle travel avoided (@ 0.20 kg CO2e/km)
                </li>
                <li>
                  <strong>Glass Cullet (GW 52):</strong> 350 kg CO2e avoided | 1,200 L water saved | 1,200 kg virgin raw material preserved
                </li>
              </ul>
            </div>
          </div>

          {/* Q8 (Hazardous Waste & Special/Controlled Stream Portal) */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q8: How does the Hazardous Waste &amp; Controlled Stream Portal ensure NEM:WA compliance and data isolation?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Hazardous and controlled streams (e.g., waste oils, solvents, contaminated packaging, oily absorbents, hazardous WEEE/batteries, industrial sludges) operate inside a <strong>separate switchable Hazardous Waste Portal</strong> tab accessible directly from the landing navigation bar so controlled manifests never mix into non-hazardous dry-waste diversion rates:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              <li>
                <strong>South African Statutory Classification:</strong> Entries capture SAWIC codes (<strong>HW 01–HW 99</strong>), Hazard Ratings (<strong>1–4</strong>), and Landfill Assessment Types (<strong>Type 0–4</strong>) aligned with <strong>NEM:WA (Act 59 of 2008)</strong>, <strong>GN R.633</strong> (Waste Classification and Management Regulations), <strong>GN R.634</strong> (Disposal to Landfill), and <strong>GN R.635</strong> (Assessment of Waste for Landfill Disposal).
              </li>
              <li>
                <strong>Transparent Unit Conversions:</strong> Direct scale inputs (<span className="font-mono">kg</span> or <span className="font-mono">tonnes (1,000 kg)</span>) are marked as Direct Scale Weights. Volume inputs (<span className="font-mono">litres</span>) multiply by an explicit, user-editable density factor (<span className="font-mono">kg/L</span>) and are flagged as a <strong>Modeled Density Conversion</strong>.
              </li>
              <li>
                <strong>Zero Blending &amp; Modeled Estimates:</strong> Hazardous generated mass, diverted/recovered/treated mass, landfilled disposal mass, and % hazardous recovery are calculated separately from dry-waste diversion. Any resource/CO2e estimates on recovery routes are explicitly labeled as <strong>Modeled Estimates (not measured meter data)</strong>, and landfill disposal receives 0 recovery credit.
              </li>
              <li>
                <strong>Strict Chain-of-Custody Integrity:</strong> The engine never invents or auto-fills missing weights, weighbridge tickets, transporter references, receiving facility names, or Safe Disposal Certificates / manifests. Missing items render as <span className="font-mono font-semibold">Pending Verification / Not Provided</span> and raise a <span className="font-semibold text-amber-950">Compliance Check Needed</span> flag. Site-specific lab Safety Data Sheets (SDS), TC/LC (TCLP) tests per GN R.635, and facility emission factors should be attached for formal audit sign-off.
              </li>
            </ul>
          </div>

          {/* Q9: South African Section 18 EPR, PRO Timelines & Anti-Double-Counting */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q9: How does the platform support South African Section 18 EPR PRO audits and prevent double-counting?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Under the <strong>NEM:WA Section 18 Extended Producer Responsibility (EPR) Regulations (GN R.1184, as amended)</strong>, South African PROs (including <strong>PETCO</strong>, <strong>Polyco</strong>, <strong>Fibre Circle</strong>, <strong>MetPac-SA</strong>, <strong>TGRC</strong>, <strong>eWASA</strong>, and <strong>ROSE Foundation</strong>) require verifiable mass-balance records for <strong>interim reporting (due 31 July for Jan–Jun)</strong> and <strong>annual external audited performance reports</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              <li>
                <strong>Duplicate Ticket Guardrail:</strong> The Audit Evidence Ledger normalizes every scanned or logged Document # (weighbridge ticket, manifest, or SDC number) and blocks duplicate submissions within the active workspace dataset (and any saved/loaded project state) across both Recyclables and Hazardous Waste streams to prevent accidental double-counting within a reporting batch.
              </li>
              <li>
                <strong>Weight &amp; Contamination Auditability:</strong> Only <em>Net Recycled Tonnes</em> (after deducting sorting/moisture losses) feed environmental claims, while Tier 1 Substantiated Weight is strictly separated from Tier 2 Self-Reported weights.
              </li>
              <li>
                <strong>PRO Fee / Financial Separation:</strong> Client ZAR buy-back disbursements tracked in this tool reflect material purchase value paid to reclaimers/SMMEs and do <strong>not</strong> calculate or substitute for statutory Section 18 EPR fees payable directly to a registered PRO.
              </li>
            </ul>
          </div>

          {/* Q10: SAWIS / SAWIC & GN R.625 Statutory Boundaries */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q10: Does logging data here automatically submit to DFFE SAWIS / SAWIC, or replace a Waste Management Licence?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              <strong>No.</strong> Under the <strong>National Waste Information Regulations (GN R.625 of 2012)</strong>, waste generators, recyclers, and treatment facilities exceeding statutory thresholds must register directly on the DFFE <strong>South African Waste Information System (SAWIS / SAWIC)</strong> and submit quarterly returns within 30 days of quarter-end. This application is an <strong>independent operational aggregation &amp; audit-preparation ledger</strong> that formats weights into SAWIC <span className="font-mono">GW</span>/<span className="font-mono">HW</span> codes and exports chain-of-custody summaries so your compliance officer or recycler can verify and transcribe totals into SAWIS or PRO portals accurately.
            </p>
          </div>

          {/* Q11: Metric Tonnes vs. US Short Tons & DFFE 2024 vs 2022 Grid Factors */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q11: Why do auditors sometimes ask about &ldquo;short tons vs. metric tonnes&rdquo; and DFFE&apos;s 0.960 vs. 0.931 SA grid factor?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Two common technical questions arise during external ESG and PRO reviews—both are resolved transparently in this engine:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              <li>
                <strong>1,000 kg Metric Tonnes Only:</strong> While <strong>US EPA WARM v16</strong> natively publishes factors per US short ton (<span className="font-mono">907.185 kg</span>), South African weighbridges and SAWIC operate exclusively in <strong>metric tonnes (<span className="font-mono">1,000 kg</span>)</strong>. All WARM-derived benchmarks in this system are harmonized to metric tonnes (<span className="font-mono">× 1.10231</span>) alongside <strong>UK DESNZ/DEFRA</strong> metric factors.
              </li>
              <li>
                <strong>DFFE Grid Factor Reconciled (0.960 vs. 0.931 tCO2e/MWh):</strong> In DFFE&apos;s <em>South African Grid Emission Factors Report</em>, the <strong>2024 edition</strong> publishes a National Grid Generation Emission Factor (NGGEF) of <span className="font-mono font-semibold">0.960 tCO2e/MWh</span> (<span className="font-mono">0.960 kg CO2e/kWh</span>; Domestic Generation <span className="font-mono">0.994</span>; DLGEF <span className="font-mono">0.071</span>), whereas the prior <strong>2022 edition</strong> published <span className="font-mono font-semibold">0.931 tCO2e/MWh</span> (<span className="font-mono">0.931 kg CO2e/kWh</span>). This engine aligns directly with the official DFFE South African grid intensity (far more accurate for SA&apos;s coal-heavy grid than generic US ~0.39 or UK ~0.21 factors).
              </li>
            </ul>
          </div>

          {/* Q12: POPIA, International Compatibility & Non-Affiliation */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q12: How are client privacy (POPIA), IFRS S2 4-pillar readiness, international standards, and non-affiliation handled?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Built as a <strong>zero-login client/session workspace</strong>, RecyTrack processes operational weighbridge tickets, site names, and documentary scans within the user&apos;s active session without requiring a centralized personal-data database—avoiding collection of personal ID numbers or bank accounts of informal reclaimers (supporting <strong>POPIA</strong> data-minimization principles). While calibrated primarily for the <strong>South African market</strong>, all mass-balance and GHG Protocol Scope 3 Category 5 outputs remain compatible with international frameworks (<strong>ISO 14064-1</strong>, <strong>GRI 306</strong>, and <strong>IFRS S1/S2</strong>).
            </p>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Indicative IFRS S2 Readiness Score (0%–100%):</strong> Evaluates four equal-weighted pillars dynamically from active session inputs—<strong>Governance</strong> (25%: client/recycler parties, reference #, operations sign-off, ≥50% Tier 1 proof), <strong>Risk Management</strong> (25%: physical climate/supply disruptions &amp; PRO tariff stress modeling), <strong>Metrics</strong> (25%: active metric tonnes, Scope 3 intensity/t &amp; ≥50% Tier 1 proof), and <strong>Targets</strong> (25%: Placed on Market &amp; Section 18 recovery Target % configured)—strictly as an internal disclosure-readiness indicator, not formal assurance. The platform is an independent reporting aid and is <strong>not officially affiliated with, endorsed by, or licensed by DFFE, SAWIC/SAWIS, UK DESNZ/DEFRA, US EPA, SANAS, or any South African PRO</strong>.
            </div>
          </div>

          {/* Q13: Standalone WEEE De-Pollution Gate & Battery/Lighting Decoupling */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q13: Why does the standalone E-Waste (WEEE) module separate De-Polluted GW18 (GW1801–GW1804) from Hazardous HW19, and deduct Portable Batteries and Lighting before calculating PRO targets?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Under South Africa&apos;s <strong>NEM:WA Waste Classification and Management Regulations (GN R.634 &amp; GN R.635)</strong>, unstripped whole electronics (<span className="font-mono">HW19</span>) containing lithium-ion or lead-acid batteries, mercury backlights/lamps, CRT leaded glass, PCB capacitors, or BFR plastics are landfill-prohibited and receive strictly <strong>0% landfill diversion credit</strong> and <strong>0 tCO2e credit</strong> until physically de-polluted, reclassified to <span className="font-mono">GW18</span>, and backed by calibrated weighbridge and beneficiation/safe disposal certificates. Furthermore, because <strong>Portable Batteries</strong> and <strong>Fluorescent/LED Lighting</strong> fall under separate Section 18 EPR Notices, deducting their extracted mass from parent <span className="font-mono">GW18</span>/<span className="font-mono">HW19</span> batches ensures <strong>GN R.1185</strong> EEE equipment-size targets (<span className="whitespace-nowrap">Small &lt; 50 cm</span>, <span className="whitespace-nowrap">Medium 50–100 cm</span>, <span className="whitespace-nowrap">Large &gt; 100 cm</span>) reconcile without double-counting, while separated hazardous residues auto-route to the Hazardous Waste Portal (Class A disposal, 0% diversion credit).
            </p>
          </div>

          {/* Q14: WEEE Bulk Densities & Component Embodied Carbon */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q14: How are WEEE landfill airspace savings (0.15–0.35 t/m3) and component-level embodied-carbon offsets calculated for South Africa?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Because discarded electrical equipment occupies substantial landfill volume relative to mass, airspace avoidance is calibrated by equipment size: <strong>Small Equipment (&lt; 50 cm) = 0.35 t/m3</strong>, <strong>Medium Equipment (50–100 cm) = 0.25 t/m3</strong>, and <strong>Large Equipment (&gt; 100 cm) = 0.15 t/m3</strong> (<span className="font-mono">Airspace Saved (m³) = Credited De-Polluted Tonnes / Bulk Density (t/m³)</span>). Component-level embodied-carbon avoidance (<strong>DFFE 2024 NGGEF 0.960 tCO2e/MWh</strong>, <strong>IPCC 2006</strong>, <strong>WARM v16 metric-adjusted</strong> &amp; <strong>UNEP/eWASA</strong> primary metal displacement) is applied exclusively to verified de-polluted <span className="font-mono">GW18</span> outputs—including Ferrous Steel (1.80 tCO2e/t), Copper (4.20 tCO2e/t), Aluminium (9.20 tCO2e/t), Precious-Metal PCBs (16.50 tCO2e/t), ABS (2.35 tCO2e/t), HIPS (2.10 tCO2e/t), and PC/Clean Glass (1.45 tCO2e/t)—with 0.00 tCO2e/t assigned to Class A hazardous residues and processing fluff.
            </p>
          </div>

          {/* Q15: Tier 1 Measured Data vs Tier 2 Modeled Estimates */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-950">
                Q15: How does RecyTrack separate Tier 1 Primary Measured Data from Tier 2 Modeled Environmental Estimates?
              </h3>
              <div className="flex items-center gap-1.5 flex-wrap">
                <MeasuredPrimaryBadge />
                <ModeledEstimateBadge />
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              To eliminate confusion during third-party assurance (ISO 14064-1, GRI 306, IFRS S1/S2), RecyTrack visually tags every output KPI across all reports into two distinct disclosure tiers: <strong>Tier 1: Primary Measured Data</strong> applies strictly to physical mass tonnage figures (kg and metric tonnes) anchored to verified weighbridge slips, collection manifests, Safe Disposal Certificates (SDCs), and recycler certificates. <strong>Tier 2: Modeled Estimate (DFFE / IPCC Factors)</strong> applies to downstream environmental conversions—specifically Saved Landfill Airspace (m3) and GHG / Carbon Offset (tCO2e) figures, plus energy/water equivalencies—derived by multiplying Tier 1 mass against published DFFE, IPCC (2006 &amp; 2019 Refinement), CSIR/Municipal compaction, and EPA WARM v16 metric-adjusted factors.
            </p>
          </div>

          {/* Q16: Methodology Version IDs & Year-over-Year Audit Reproducibility */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 avoid-break">
            <h3 className="text-sm font-bold text-slate-950">
              Q16: How do Methodology Version IDs (v1.2) lock conversion factors per reporting period for year-over-year audit reproducibility?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Every generated report header and Reference &amp; Methodology Appendix is stamped with a fixed <strong>Methodology Version ID</strong> (<span className="font-mono font-semibold">Methodology Version: v1.2 (Effective: December 2026) | Governed by Annual DFFE Gazette Factor Review Cycle</span>). Conversion constants—including DFFE Grid Emission Factors, IPCC/WARM emission factors, bulk compaction densities, and Section 18 EPR notice thresholds—are pinned to that named release rather than silently overwritten mid-year. If DFFE updates national grid intensity or gazetted EPR rules in a future annual review cycle, a new version ID (e.g., v1.3) is issued, preserving exact mathematical reproducibility whenever auditors re-verify prior-period PDF filings year-over-year.
            </p>
          </div>
        </div>

        {/* PART 2 — 1,000-TON WORKED AUDIT EXAMPLE */}
        <div className="space-y-4 border-t-2 border-slate-900 pt-6">
          <div className="space-y-3 avoid-break">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-emerald-700" />
                <span>Part 2 — 1,000-Metric-Ton Worked Audit Verification Example</span>
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                1,000.00 t Gross → 943.50 t Net Recycled
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              An external reviewer or PRO validation team can verify every figure below with a standard calculator. Suppose a commercial client logs <strong>1,000.00 metric tonnes (1,000,000 kg)</strong> split across Paper & Cardboard (600 t), PET Plastic (250 t), and HDPE/LDPE/PP Plastics (150 t):
            </p>
          </div>

          {/* Table 1: Mass Balance & Substantiation */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl avoid-break">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Material Stream</th>
                  <th className="py-2 px-3 text-right">Gross Input</th>
                  <th className="py-2 px-3 text-right">Contam / Loss</th>
                  <th className="py-2 px-3 text-right text-emerald-800">Net Recycled</th>
                  <th className="py-2 px-3">Sourcing & Buy-Back</th>
                  <th className="py-2 px-3">Evidence Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold text-slate-900">Paper & Cardboard (GW 50)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">600.00 t</td>
                  <td className="py-2 px-3 text-right text-slate-500 whitespace-nowrap">5.0% (30.00 t)</td>
                  <td className="py-2 px-3 text-right font-bold text-emerald-800 whitespace-nowrap">570.00 t</td>
                  <td className="py-2 px-3 font-sans text-slate-600">Formal Collection (R 0.00)</td>
                  <td className="py-2 px-3 font-sans text-emerald-800 font-semibold">Tier 1 (WB-2026-1001)</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold text-slate-900">PET Plastic (GW 51 - PET)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">250.00 t</td>
                  <td className="py-2 px-3 text-right text-slate-500 whitespace-nowrap">7.0% (17.50 t)</td>
                  <td className="py-2 px-3 text-right font-bold text-emerald-800 whitespace-nowrap">232.50 t</td>
                  <td className="py-2 px-3 font-sans text-slate-600">Informal Reclaimers (R 750,000)</td>
                  <td className="py-2 px-3 font-sans text-emerald-800 font-semibold">Tier 1 (SDC-2026-2002)</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold text-slate-900">HDPE / LDPE / PP (GW 51 - Poly)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">150.00 t</td>
                  <td className="py-2 px-3 text-right text-slate-500 whitespace-nowrap">6.0% (9.00 t)</td>
                  <td className="py-2 px-3 text-right font-bold text-emerald-800 whitespace-nowrap">141.00 t</td>
                  <td className="py-2 px-3 font-sans text-slate-600">SMME Buy-Back (R 360,000)</td>
                  <td className="py-2 px-3 font-sans text-slate-500">Tier 2 (Self-Reported)</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50 font-mono font-bold text-slate-900 border-t border-slate-200">
                <tr>
                  <td className="py-2 px-3 font-sans uppercase text-slate-700">Mass-Balance Totals</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">1,000.00 t</td>
                  <td className="py-2 px-3 text-right text-slate-600 whitespace-nowrap">5.65% (56.50 t)</td>
                  <td className="py-2 px-3 text-right text-emerald-800 whitespace-nowrap">943.50 t</td>
                  <td className="py-2 px-3 font-sans">39.6% Informal/SMME · R 1,110,000</td>
                  <td className="py-2 px-3 font-sans text-emerald-800">85.1% Tier 1 (802.50 t)</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Table 2: Worked Environmental Arithmetic */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl avoid-break">
            <table className="w-full text-left text-[11px] font-mono border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-sans">Material (Net Tons)</th>
                  <th className="py-2 px-3 text-right">Landfill Airspace (m3)</th>
                  <th className="py-2 px-3 text-right text-emerald-800 whitespace-nowrap">Scope 3 Avoided (tCO2e)</th>
                  <th className="py-2 px-3 text-right">Grid Electricity (kWh)</th>
                  <th className="py-2 px-3 text-right">Water Conserved (L)</th>
                  <th className="py-2 px-3 text-right">Trees Spared</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">Paper & Cardboard (570.00 t)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">570 × 3.3 = 1,881.00</td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-800 whitespace-nowrap">570 × 1.15 = 655.50</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">570 × 4,000 = 2,280,000</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">570 × 26,500 = 15,105,000</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">570 × 17 = 9,690</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">PET Plastic (232.50 t)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">232.5 × 1.5 = 348.75</td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-800 whitespace-nowrap">232.5 × 1.85 = 430.125</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">232.5 × 5,800 = 1,348,500</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">232.5 × 5,000 = 1,162,500</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">0</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">HDPE/LDPE/PP (141.00 t)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">141 × 1.5 = 211.50</td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-800 whitespace-nowrap">141 × 1.55 = 218.55</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">141 × 5,100 = 719,100</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">141 × 4,500 = 634,500</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">0</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                <tr>
                  <td className="py-2 px-3 font-sans uppercase text-slate-700">Calculated Totals (943.50 t)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">2,441.25 m3</td>
                  <td className="py-2 px-3 text-right text-emerald-800 whitespace-nowrap">
                    1,304.17 tCO2e
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">4,347,600 kWh (4,347.6 MWh)</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">16,902,000 L</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">9,690 trees</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Note: Exact Scope 3 sum is 1,304.175 tCO2e, displayed to two decimal places (1,304.17 tCO2e).
          </p>

          {/* WEEE Reference Appendix: Bulk Densities, Recovery Yields & DFFE/IPCC Multipliers */}
          <div className="space-y-3 pt-4 avoid-break">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 block">
                E-Waste (WEEE) Calibration Appendix — Bulk Density (0.15–0.35 t/m3), Component Yields &amp; DFFE/IPCC Multipliers
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                SAWIC GW18 / HW19 · GN R.1185 &amp; GN R.634/R.635
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {Object.values(WEEE_SIZE_CATEGORY_META).map((sz) => (
                <div
                  key={sz.label}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{sz.shortLabel}</span>
                    <span className="font-mono font-bold text-emerald-800">
                      {sz.bulkDensityTonPerM3.toFixed(2)} t/m3
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {sz.measurementRule}
                  </p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">WEEE Dismantled Component</th>
                    <th className="py-2 px-3">Class</th>
                    <th className="py-2 px-3 text-right">Typical Yield Range</th>
                    <th className="py-2 px-3 text-right text-emerald-800">Embodied Carbon (tCO2e/t)</th>
                    <th className="py-2 px-3">DFFE / IPCC / UNEP Basis</th>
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
                      Hazardous Dismantled Fraction (Class A) &amp; Processing Fluff
                    </td>
                    <td className="py-1.5 px-3 text-amber-900">Hazardous / Residue</td>
                    <td className="py-1.5 px-3 text-right font-mono">4%–17%</td>
                    <td className="py-1.5 px-3 text-right font-mono font-bold text-amber-900">
                      0.00 (0% Credit)
                    </td>
                    <td className="py-1.5 px-3 text-slate-600">
                      0.00 tCO2e/t recovery credit assigned; routed to Class A Hazardous Disposal under NEM:WA GN R.634/R.635.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <FormalSourceCitationTable className="pt-2" />
        </div>

        {/* Governance Disclaimer Footer */}
        <div className="pt-4 border-t-2 border-slate-900 space-y-3 avoid-break">
          <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 text-xs text-slate-700 space-y-1.5 font-sans leading-relaxed">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold uppercase text-[10px] tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-700" />
              <span>Mandatory Methodology, Data Origin &amp; Non-Affiliation Notice:</span>
            </div>
            <p className="text-[11px] text-slate-700">
              <strong>(a) Source Data Origin:</strong> Actual physical mass and volume totals reported in this platform come directly from client-supplied, verified weighbridge tickets, recycler manifests, and Safe Disposal Certificates (SDCs).{' '}
              <strong>(b) Indicative Modeled Estimates:</strong> Greenhouse gas (CO2e), electricity, water, compost, vehicle-km, and tree equivalents are indicative estimates per 1,000 kg metric tonne modeled on published lifecycle and waste frameworks—specifically <strong>US EPA WARM v16</strong> (adjusted from short tons to metric tonnes), <strong>UK DESNZ/DEFRA GHG Conversion Factors</strong>, <strong>IPCC 2006</strong>, and <strong>DFFE South African Grid Emission Factors</strong> (2024 NGGEF 0.960 / 2022 NGGEF 0.931 tCO2e/MWh; DLGEF 0.071 tCO2e/MWh).{' '}
              <strong>(c) Independence &amp; Non-Affiliation:</strong> This platform is an independent reporting aid and is <strong>not</strong> officially affiliated with, endorsed by, or acting on behalf of the South African Department of Forestry, Fisheries and the Environment (DFFE), SAWIC/SAWIS, UK DESNZ/DEFRA, US EPA, SANAS, or any Producer Responsibility Organisation (including PETCO, Polyco, Fibre Circle, MetPac-SA, TGRC, eWASA, or the ROSE Foundation). Outputs do not constitute certified carbon credits, SANAS verification, or statutory SAWIS/PRO filings.
            </p>
            <p className="text-[11px] text-slate-700 pt-1.5 border-t border-slate-200/90">
              <strong>DFFE Organic Waste &amp; Hazardous Stream Scope:</strong> References to the National Environmental Management: Waste Act (Act 59 of 2008), SAWIC (GW 20 &amp; HW 01–HW 99), GN R.625, GN R.633–R.635, and the DFFE National Norms and Standards for the Treatment of Organic Waste are for waste-stream categorisation only (noting that organic waste falls under DFFE Norms &amp; Standards rather than Section 18 EPR packaging regulations).
            </p>
          </div>
          <PlatformProtectionFooter />
        </div>
      </div>
    </div>
  );
};
