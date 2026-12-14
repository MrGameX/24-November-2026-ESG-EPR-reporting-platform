import React, { useState } from 'react';
import {
  MaterialEntry,
  MaterialCategory,
  CalculatedReportSummary,
  SA_CONVERSION_FACTORS,
} from '../types/report';
import { calculateItemMetrics } from '../utils/reportCalculator';
import { formatKgValue, formatLedgerTons, formatFixedWithCommas } from '../utils/formatters';
import { BarChart3 } from 'lucide-react';

interface GeneralAnalyticsChartsProps {
  entries: MaterialEntry[];
  summary: CalculatedReportSummary;
}

const SECTOR_COLORS: Record<MaterialCategory, string> = {
  'Paper & Cardboard': '#047857',
  'PET Plastic': '#0284c7',
  'HDPE / LDPE / PP Plastics': '#0d9488',
  Glass: '#475569',
  'Aluminium & Non-Ferrous Metals': '#d97706',
  'Ferrous Metals (Steel/Tin)': '#1e293b',
  'E-Waste (WEEE)': '#4f46e5',
  'Textiles & Cotton': '#be123c',
  'Organic Waste (SAWIC GW 20)': '#15803d',
};

const ALL_MATERIAL_SECTORS = Object.keys(SA_CONVERSION_FACTORS) as MaterialCategory[];

interface SectorAggregation {
  stream: MaterialCategory;
  sawicCode: string;
  color: string;
  grossKg: number;
  netKg: number;
  netTons: number;
  emissionsAvoided: number;
}

export const GeneralAnalyticsCharts: React.FC<GeneralAnalyticsChartsProps> = ({
  entries,
  summary,
}) => {
  const [showAllSectors, setShowAllSectors] = useState<boolean>(false);
  const sectorMap = new Map<MaterialCategory, SectorAggregation>();

  for (const stream of ALL_MATERIAL_SECTORS) {
    sectorMap.set(stream, {
      stream,
      sawicCode: SA_CONVERSION_FACTORS[stream].sawicCode,
      color: SECTOR_COLORS[stream] || '#047857',
      grossKg: 0,
      netKg: 0,
      netTons: 0,
      emissionsAvoided: 0,
    });
  }

  for (const entry of entries) {
    const m = calculateItemMetrics(entry);
    const existing = sectorMap.get(entry.materialStream);
    if (existing) {
      existing.grossKg += m.grossKg;
      existing.netKg += m.netRecycledKg;
      existing.netTons += m.netRecycledTons;
      existing.emissionsAvoided += m.emissionsAvoided;
    }
  }

  const activeSectors = Array.from(sectorMap.values())
    .filter((s) => s.grossKg > 0 || s.netKg > 0)
    .sort((a, b) => b.netTons - a.netTons);

  const displayedSectors = showAllSectors
    ? Array.from(sectorMap.values()).sort((a, b) => b.netTons - a.netTons)
    : activeSectors;

  const isSubOneTonne = summary.totalGrossTons > 0 && summary.totalNetTons < 1;

  const formatMass = (tons: number, kg: number) =>
    kg <= 0
      ? '0 kg'
      : isSubOneTonne || (tons > 0 && tons < 1)
        ? `${formatKgValue(kg)} kg`
        : `${formatLedgerTons(tons)} t`;

  const formatCo2Short = (tco2: number) =>
    tco2 <= 0
      ? '0 tCO2e'
      : tco2 < 1
        ? `${Math.round(tco2 * 1000).toLocaleString()} kg CO2e`
        : `${formatLedgerTons(tco2)} tCO2e`;

  if (summary.totalGrossTons <= 0 && summary.totalNetTons <= 0) {
    return (
      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-xs text-slate-600 avoid-break">
        <div className="flex items-center gap-2 font-bold text-slate-800 uppercase text-[11px] tracking-wider mb-1">
          <BarChart3 className="w-4 h-4 text-emerald-700" />
          <span>Sector Diversion &amp; Impact Charts</span>
        </div>
        <p className="text-slate-500">
          Enter material weights (or choose <strong>Load Demo</strong>) to render live sector breakdown, Scope 3 CO2e share, and channel charts across all 9 SAWIC material sectors.
        </p>
      </div>
    );
  }

  // Sourcing Channel Totals
  let formalTons = 0;
  let informalReclaimerTons = 0;
  let smmeBuyBackTons = 0;
  for (const entry of entries) {
    const m = calculateItemMetrics(entry);
    if (entry.sourcingChannel === 'Informal Waste Reclaimers') {
      informalReclaimerTons += m.netRecycledTons;
    } else if (entry.sourcingChannel === 'SMME Buy-Back Centre') {
      smmeBuyBackTons += m.netRecycledTons;
    } else {
      formalTons += m.netRecycledTons;
    }
  }

  const totalNet = Math.max(summary.totalNetTons, 0);
  const totalGross = Math.max(summary.totalGrossTons, 0);
  const contamLossTons = Math.max(0, totalGross - totalNet);
  const netYieldPct = totalGross > 0 ? Math.min(100, (totalNet / totalGross) * 100) : 0;
  const maxSectorTons = Math.max(...activeSectors.map((s) => s.netTons), 0.0001);

  // Donut Chart Geometry (Carbon Avoided by Sector)
  const totalCo2 = activeSectors.reduce((acc, s) => acc + s.emissionsAvoided, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let cumulativeCo2Offset = 0;

  const co2Slices = activeSectors
    .filter((s) => s.emissionsAvoided > 0)
    .map((s) => {
      const fraction = totalCo2 > 0 ? s.emissionsAvoided / totalCo2 : 0;
      const strokeLength = fraction * circumference;
      const dashOffset = -cumulativeCo2Offset;
      cumulativeCo2Offset += strokeLength;
      return {
        ...s,
        fraction,
        strokeLength,
        dashOffset,
      };
    });

  const formalPct = totalNet > 0 ? (formalTons / totalNet) * 100 : 0;
  const informalPct = totalNet > 0 ? (informalReclaimerTons / totalNet) * 100 : 0;
  const smmePct = totalNet > 0 ? (smmeBuyBackTons / totalNet) * 100 : 0;

  const tier1Pct = Math.min(100, Math.max(0, summary.tier1Percentage));
  const tier2Pct = Math.max(0, 100 - tier1Pct);
  const tier2Tons = Math.max(0, totalNet - summary.tier1Tons);

  return (
    <div className="space-y-4 avoid-break">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-emerald-700" />
          <span>Visual Sector Analytics — Recovery, Carbon &amp; Custody Breakdown</span>
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-500">
            {activeSectors.length} of {ALL_MATERIAL_SECTORS.length} SAWIC Sectors Active
          </span>
          <button
            type="button"
            onClick={() => setShowAllSectors((v) => !v)}
            className="no-print px-2 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[10px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            {showAllSectors ? 'Active Sectors Only' : 'Show All 9 Sectors'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* CHART 1: Net Recycled Weight & CO2e by SAWIC Sector (7 cols) */}
        <div className="lg:col-span-7 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
              1. Net Diverted Volume by Material Sector
            </span>
            <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
              Total: {formatMass(totalNet, totalNet * 1000)}
            </span>
          </div>

          <div className="space-y-2.5">
            {displayedSectors.map((s) => {
              const barPct = s.netTons > 0 ? Math.max(2, (s.netTons / maxSectorTons) * 100) : 0;
              const sharePct = totalNet > 0 ? (s.netTons / totalNet) * 100 : 0;
              const shortSawic = s.sawicCode.split(' (')[0];
              return (
                <div key={s.stream} className={`space-y-1 ${s.netTons <= 0 ? 'opacity-60' : ''}`}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2 text-[11px]">
                    <div className="flex items-start sm:items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0 mt-1 sm:mt-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="font-semibold text-slate-900 break-words leading-snug">
                        {s.stream}{' '}
                        <span className="text-[10px] font-mono font-normal text-slate-500 whitespace-nowrap">
                          ({shortSawic})
                        </span>
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 tabular-nums sm:text-right whitespace-nowrap shrink-0 pl-4 sm:pl-0">
                      {formatMass(s.netTons, s.netKg)}{' '}
                      <span className="text-[10px] font-normal text-slate-500">
                        ({sharePct.toFixed(1)}% · {formatCo2Short(s.emissionsAvoided)})
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-white rounded-full border border-slate-200/80 overflow-hidden">
                    {barPct > 0 && (
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CHART 2: Scope 3 CO2e Share Donut by Sector (5 cols) */}
        <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-between space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
              2. Scope 3 Avoided Share (tCO2e)
            </span>
            <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
              {totalCo2 > 0 && totalCo2 < 1
                ? `${Math.round(totalCo2 * 1000).toLocaleString()} kg CO2e`
                : `${formatLedgerTons(totalCo2)} tCO2e`}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <svg
              viewBox="0 0 120 120"
              className="w-28 h-28 shrink-0"
              role="img"
              aria-label="Scope 3 emissions avoided share by material sector"
            >
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
              />
              {co2Slices.map((slice) => (
                <circle
                  key={slice.stream}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="16"
                  strokeDasharray={`${slice.strokeLength} ${circumference}`}
                  strokeDashoffset={slice.dashOffset}
                  transform="rotate(-90 60 60)"
                />
              ))}
              <text
                x="60"
                y="57"
                textAnchor="middle"
                className="fill-slate-900 font-mono font-extrabold text-[12px]"
              >
                {totalCo2 > 0 && totalCo2 < 1
                  ? `${Math.round(totalCo2 * 1000)}`
                  : formatFixedWithCommas(totalCo2, 1)}
              </text>
              <text
                x="60"
                y="70"
                textAnchor="middle"
                className="fill-slate-500 font-sans font-semibold text-[8px]"
              >
                {totalCo2 > 0 && totalCo2 < 1 ? 'kg CO2e' : 'tCO2e'}
              </text>
            </svg>

            <div className="flex-1 min-w-0 space-y-1.5 text-[10px]">
              {co2Slices.slice(0, 5).map((slice) => (
                <div
                  key={slice.stream}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-slate-700 font-medium truncate">
                      {slice.stream.split(' (')[0]}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                    {(slice.fraction * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
              {co2Slices.length > 5 && (
                <span className="block text-[10px] text-slate-500 italic">
                  +{co2Slices.length - 5} other sector(s)
                </span>
              )}
            </div>
          </div>

          {/* Mass Yield Strip */}
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1.5 text-[10px]">
            <div className="flex justify-between items-center font-semibold text-slate-700">
              <span>Net Recovery Yield vs. Rejection/Moisture</span>
              <span className="font-mono text-emerald-800 font-bold tabular-nums">
                {netYieldPct.toFixed(1)}% Net
              </span>
            </div>
            <div className="w-full h-2.5 bg-amber-100 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-emerald-700"
                style={{ width: `${netYieldPct}%` }}
              />
            </div>
            <div className="flex justify-between text-slate-500 font-mono">
              <span>Net: {formatMass(totalNet, totalNet * 1000)}</span>
              <span>Loss: {formatMass(contamLossTons, contamLossTons * 1000)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CHART 3: Sourcing Channels ("S" Pillar) & Audit Evidence Split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sourcing Split */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-bold uppercase tracking-wider text-slate-800">
              3. Collection Channels (&ldquo;S&rdquo; Pillar)
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              Formal vs. Inclusive Supply
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden flex">
            {formalPct > 0 && (
              <div
                className="h-full bg-slate-800"
                style={{ width: `${formalPct}%` }}
              />
            )}
            {informalPct > 0 && (
              <div
                className="h-full bg-emerald-600"
                style={{ width: `${informalPct}%` }}
              />
            )}
            {smmePct > 0 && (
              <div
                className="h-full bg-teal-500"
                style={{ width: `${smmePct}%` }}
              />
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
            <div>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-xs bg-slate-800" />
                Formal
              </span>
              <span className="block font-mono font-bold text-slate-900 tabular-nums">
                {formalPct.toFixed(1)}% ({formatMass(formalTons, formalTons * 1000)})
              </span>
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-xs bg-emerald-600" />
                Reclaimers
              </span>
              <span className="block font-mono font-bold text-slate-900 tabular-nums">
                {informalPct.toFixed(1)}% ({formatMass(informalReclaimerTons, informalReclaimerTons * 1000)})
              </span>
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-xs bg-teal-500" />
                SMME
              </span>
              <span className="block font-mono font-bold text-slate-900 tabular-nums">
                {smmePct.toFixed(1)}% ({formatMass(smmeBuyBackTons, smmeBuyBackTons * 1000)})
              </span>
            </div>
          </div>
        </div>

        {/* Audit Evidence Split */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-bold uppercase tracking-wider text-slate-800">
              4. Evidence Substantiation Mix
            </span>
            <span className="font-mono text-[10px] text-emerald-800 font-bold">
              {tier1Pct.toFixed(1)}% Tier 1 Backed
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-amber-200 overflow-hidden flex">
            <div
              className="h-full bg-emerald-700"
              style={{ width: `${tier1Pct}%` }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
            <div>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-xs bg-emerald-700" />
                Tier 1 Physical Proof
              </span>
              <span className="block font-mono font-bold text-emerald-900 tabular-nums">
                {tier1Pct.toFixed(1)}% ({formatMass(summary.tier1Tons, summary.tier1Tons * 1000)})
              </span>
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-xs bg-amber-300" />
                Tier 2 Unverified / Self
              </span>
              <span className="block font-mono font-bold text-slate-800 tabular-nums">
                {tier2Pct.toFixed(1)}% ({formatMass(tier2Tons, tier2Tons * 1000)})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
