import React, { useState } from 'react';
import { HazardousWasteEntry, SawicHazardousCode } from '../types/hazardous';
import {
  calculateHazardousItemMetrics,
  calculateHazardousSummary,
} from '../utils/hazardousCalculator';
import { formatKgValue, formatLedgerTons } from '../utils/formatters';
import { BarChart3 } from 'lucide-react';

interface HazardousAnalyticsChartsProps {
  entries: HazardousWasteEntry[];
}

const ALL_SAWIC_HW_CODES: SawicHazardousCode[] = [
  'HW 01 (Waste Oils & Hydrocarbons)',
  'HW 02 (Solvents & Organic Chemicals)',
  'HW 03 (Contaminated Packaging & Absorbents)',
  'HW 04 (Hazardous Dismantled Residues & Mercury Lamps — Non-WEEE)',
  'HW 05 (Industrial Sludges & Residues)',
  'HW 06 (Acids, Alkalis & Inorganic Chemicals)',
  'HW 07 (Healthcare / Infectious Risk Waste)',
  'HW 99 (Other Controlled / Hazardous Waste)',
];

interface HazSectorBucket {
  sawicCode: SawicHazardousCode;
  shortCode: string;
  label: string;
  totalKg: number;
  divertedKg: number;
  landfilledKg: number;
}

export const HazardousAnalyticsCharts: React.FC<HazardousAnalyticsChartsProps> = ({
  entries,
}) => {
  const [showAllHwSectors, setShowAllHwSectors] = useState<boolean>(false);
  const summary = calculateHazardousSummary(entries);

  const sectorMap = new Map<SawicHazardousCode, HazSectorBucket>();
  for (const code of ALL_SAWIC_HW_CODES) {
    sectorMap.set(code, {
      sawicCode: code,
      shortCode: code.split(' (')[0],
      label: code.replace(/^HW \d+\s*\(/, '').replace(/\)$/, ''),
      totalKg: 0,
      divertedKg: 0,
      landfilledKg: 0,
    });
  }

  for (const entry of entries) {
    const m = calculateHazardousItemMetrics(entry);
    if (m.massKg <= 0) continue;
    const existing = sectorMap.get(entry.sawicCode);
    if (existing) {
      existing.totalKg += m.massKg;
      existing.divertedKg += m.divertedKg;
      existing.landfilledKg += m.landfilledKg;
    }
  }

  const activeSectors = Array.from(sectorMap.values())
    .filter((s) => s.totalKg > 0)
    .sort((a, b) => b.totalKg - a.totalKg);

  const displayedSectors = showAllHwSectors
    ? Array.from(sectorMap.values()).sort((a, b) => b.totalKg - a.totalKg)
    : activeSectors;

  const formatMass = (kg: number) =>
    kg <= 0
      ? '0 kg'
      : summary.totalGeneratedTons < 1 || kg < 1000
        ? `${formatKgValue(kg)} kg`
        : `${formatLedgerTons(kg / 1000)} t`;

  if (summary.totalGeneratedKg <= 0) {
    return (
      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-xs text-slate-600 avoid-break">
        <div className="flex items-center gap-2 font-bold text-slate-800 uppercase text-[11px] tracking-wider mb-1">
          <BarChart3 className="w-4 h-4 text-amber-700" />
          <span>Hazardous Sector &amp; Custody Visuals</span>
        </div>
        <p className="text-slate-500">
          Enter hazardous quantities (or load the <strong>3-Row Sample</strong>) to visualize all SAWIC HW 01–HW 99 sectors, recovery vs. landfill splits, and custody completeness.
        </p>
      </div>
    );
  }

  const maxSectorKg = Math.max(...activeSectors.map((s) => s.totalKg), 1);
  const divertedPct = Math.min(100, Math.max(0, summary.hazardousDiversionRatePct));
  const landfilledPct = Math.max(0, 100 - divertedPct);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const divertedStroke = (divertedPct / 100) * circumference;
  const landfilledStroke = (landfilledPct / 100) * circumference;

  const custodyCompletePct =
    summary.totalEntriesCount > 0
      ? (summary.complianceCompleteCount / summary.totalEntriesCount) * 100
      : 0;

  return (
    <div className="space-y-3 avoid-break">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700 flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-amber-700" />
          <span>Hazardous Sector Visuals (Isolated from General Recycling)</span>
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-slate-500">
            {activeSectors.length} of {ALL_SAWIC_HW_CODES.length} SAWIC HW Sectors Active
          </span>
          <button
            type="button"
            onClick={() => setShowAllHwSectors((v) => !v)}
            className="no-print px-2 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[10px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            {showAllHwSectors ? 'Active HW Only' : 'Show All 8 HW Sectors'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* CHART 1: Hazardous Mass by SAWIC HW Code (Stacked Diverted vs Landfilled) */}
        <div className="lg:col-span-7 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
              1. Mass by SAWIC Hazardous Sector (Diverted vs. Landfilled)
            </span>
            <div className="flex items-center gap-3 text-[10px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-700" />
                Recovered/Treated
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-amber-600" />
                Landfilled (0 credit)
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {displayedSectors.map((s) => {
              const rowScalePct = s.totalKg > 0 ? Math.max(4, (s.totalKg / maxSectorKg) * 100) : 0;
              const divPartPct = s.totalKg > 0 ? (s.divertedKg / s.totalKg) * 100 : 0;
              const landPartPct = s.totalKg > 0 ? (s.landfilledKg / s.totalKg) * 100 : 0;
              return (
                <div key={s.sawicCode} className={`space-y-1 ${s.totalKg <= 0 ? 'opacity-60' : ''}`}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2 text-[11px]">
                    <div className="flex items-start sm:items-center gap-1.5 min-w-0">
                      <span className="font-mono font-bold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded text-[10px] shrink-0">
                        {s.shortCode}
                      </span>
                      <span className="font-semibold text-slate-900 break-words leading-snug">
                        {s.label}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 tabular-nums sm:text-right shrink-0 whitespace-nowrap">
                      {formatMass(s.totalKg)}{' '}
                      <span className="text-[10px] font-normal text-slate-500">
                        ({divPartPct.toFixed(0)}% rec)
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-white rounded-full border border-slate-200 overflow-hidden">
                    {rowScalePct > 0 && (
                      <div
                        className="h-full flex rounded-full overflow-hidden"
                        style={{ width: `${rowScalePct}%` }}
                      >
                        {divPartPct > 0 && (
                          <div
                            className="h-full bg-emerald-700"
                            style={{ width: `${divPartPct}%` }}
                          />
                        )}
                        {landPartPct > 0 && (
                          <div
                            className="h-full bg-amber-600"
                            style={{ width: `${landPartPct}%` }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CHART 2: Hazardous Outcome Donut & Chain-of-Custody Bar */}
        <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-between space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
              2. Recovery vs. Landfill Outcome
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {formatMass(summary.totalGeneratedKg)} Total
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <svg
              viewBox="0 0 120 120"
              className="w-28 h-28 shrink-0"
              role="img"
              aria-label="Hazardous recovery versus landfill outcome chart"
            >
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
              />
              {divertedStroke > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#047857"
                  strokeWidth="16"
                  strokeDasharray={`${divertedStroke} ${circumference}`}
                  strokeDashoffset={0}
                  transform="rotate(-90 60 60)"
                />
              )}
              {landfilledStroke > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="16"
                  strokeDasharray={`${landfilledStroke} ${circumference}`}
                  strokeDashoffset={-divertedStroke}
                  transform="rotate(-90 60 60)"
                />
              )}
              <text
                x="60"
                y="57"
                textAnchor="middle"
                className="fill-slate-900 font-mono font-extrabold text-[13px]"
              >
                {divertedPct.toFixed(0)}%
              </text>
              <text
                x="60"
                y="70"
                textAnchor="middle"
                className="fill-slate-500 font-sans font-semibold text-[8px]"
              >
                Diverted
              </text>
            </svg>

            <div className="flex-1 min-w-0 space-y-2 text-[10px]">
              <div>
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700" />
                  Recovered / Treated
                </span>
                <span className="block font-mono font-bold text-emerald-900 tabular-nums mt-0.5">
                  {formatMass(summary.totalDivertedKg)} ({divertedPct.toFixed(1)}%)
                </span>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-600" />
                  Landfilled / Residue
                </span>
                <span className="block font-mono font-bold text-amber-950 tabular-nums mt-0.5">
                  {formatMass(summary.totalLandfilledKg)} ({landfilledPct.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>

          {/* Custody Compliance Strip */}
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1.5 text-[10px]">
            <div className="flex flex-wrap justify-between items-center gap-1 font-semibold text-slate-700">
              <span>Chain-of-Custody Paperwork Check</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                {summary.complianceCompleteCount}/{summary.totalEntriesCount} Complete
              </span>
            </div>
            <div className="w-full h-2.5 bg-amber-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-700"
                style={{ width: `${custodyCompletePct}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-slate-500 font-mono tabular-nums">
              <span>Verified: {summary.complianceCompleteCount}</span>
              <span>Flagged: {summary.complianceFlaggedCount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
