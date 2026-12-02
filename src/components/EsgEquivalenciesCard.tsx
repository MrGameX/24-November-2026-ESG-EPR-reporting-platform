import React from 'react';
import { MaterialEntry } from '../types/report';
import { calculateEsgEquivalencies } from '../utils/esgEquivalenciesCalculator';
import { formatLedgerTons, formatProportionalCount } from '../utils/formatters';
import {
  Sprout,
  Droplets,
  CloudOff,
  Trees,
  Zap,
  Car,
  Gem,
  Leaf,
} from 'lucide-react';

interface EsgEquivalenciesCardProps {
  entries: MaterialEntry[];
}

export const EsgEquivalenciesCard: React.FC<EsgEquivalenciesCardProps> = ({
  entries,
}) => {
  const equiv = calculateEsgEquivalencies(entries);

  return (
    <div className="space-y-4 bg-slate-50/80 rounded-2xl p-5 border border-slate-200/90 avoid-break">
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Leaf className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800">
            Standalone ESG Equivalencies Module (Dry Recyclables & Organic Waste)
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Per 1,000 kg (1 t) Net Diverted (Scales Proportionally from 1 kg Upwards) · Read-Only Indicative Estimates
        </span>
      </div>

      {/* Headline Aggregated Equivalents */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <div className="bg-white rounded-xl p-3 border border-slate-200/90 min-w-0">
          <div className="flex items-center justify-between text-emerald-800 mb-1">
            <span className="text-[10px] font-bold uppercase">
              CO2e Avoided
            </span>
            <CloudOff className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-slate-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalCo2eAvoidedKg)}
            <span className="text-[10px] font-normal text-slate-500 ml-1 whitespace-nowrap">kg</span>
          </p>
          <span className="text-[10px] text-slate-500 font-mono break-words block whitespace-nowrap">
            ({(equiv.totalCo2eAvoidedKg / 1000).toFixed(equiv.totalCo2eAvoidedKg > 0 && equiv.totalCo2eAvoidedKg < 1000 ? 3 : 2)} tCO2e)
          </span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 min-w-0">
          <div className="flex items-center justify-between text-sky-800 mb-1">
            <span className="text-[10px] font-bold uppercase">Water Saved</span>
            <Droplets className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-slate-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalWaterSavedLitres)}
            <span className="text-[10px] font-normal text-slate-500 ml-1">L</span>
          </p>
          <span className="text-[10px] text-slate-500">Embedded & loop water</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-emerald-200/90 min-w-0">
          <div className="flex items-center justify-between text-emerald-800 mb-1">
            <span className="text-[10px] font-bold uppercase">Compost</span>
            <Sprout className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-emerald-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalCompostProducedKg)}
            <span className="text-[10px] font-normal text-emerald-700 ml-1">kg</span>
          </p>
          <span className="text-[10px] text-emerald-700">Composting / BSF only</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 min-w-0">
          <div className="flex items-center justify-between text-teal-800 mb-1">
            <span className="text-[10px] font-bold uppercase">Trees</span>
            <Trees className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-slate-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalTreesPreserved)}
          </p>
          <span className="text-[10px] text-slate-500">Mature trees preserved</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 min-w-0">
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <span className="text-[10px] font-bold uppercase">Energy</span>
            <Zap className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-slate-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalEnergySavedKwh)}
            <span className="text-[10px] font-normal text-slate-500 ml-1 whitespace-nowrap">kWh</span>
          </p>
          <span className="text-[10px] text-slate-500">Plastics energy saved</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 min-w-0">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-[10px] font-bold uppercase">Travel</span>
            <Car className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-slate-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalVehicleKmAvoided)}
            <span className="text-[10px] font-normal text-slate-500 ml-1">km</span>
          </p>
          <span className="text-[10px] text-slate-500">Vehicle km avoided</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 min-w-0">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-[10px] font-bold uppercase">Raw Mat.</span>
            <Gem className="w-3.5 h-3.5 shrink-0" />
          </div>
          <p className="text-base font-extrabold font-mono text-slate-900 tabular-nums break-words">
            {formatProportionalCount(equiv.totalVirginRawMaterialKg)}
            <span className="text-[10px] font-normal text-slate-500 ml-1">kg</span>
          </p>
          <span className="text-[10px] text-slate-500">Virgin glass saved</span>
        </div>
      </div>

      {/* Organic Treatment Metadata Strip (when Organic Waste is logged) */}
      {equiv.organicTreatmentMethodsUsed.length > 0 && (
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-[11px] text-emerald-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="font-bold">Organic Waste (SAWIC GW 20) Active:</strong>{' '}
            <span>
              Method(s): {equiv.organicTreatmentMethodsUsed.join(', ')}
              {equiv.organicSubTypesUsed.length > 0
                ? ` · Sub-type(s): ${equiv.organicSubTypesUsed.join(', ')}`
                : ''}
            </span>
          </div>
          <span className="font-mono text-[10px] text-emerald-800 font-semibold">
            Compost applied to {equiv.organicCompostEligibleTons.toFixed(2)} t (Composting/BSF)
          </span>
        </div>
      )}

      {/* Detailed Stream-by-Stream Equivalency Breakdown Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
        <table className="w-full text-left text-[11px] border-collapse">
          <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
            <tr>
              <th className="py-2 px-3">Material Category & SAWIC</th>
              <th className="py-2 px-3 text-right">Net Diverted</th>
              <th className="py-2 px-3 text-right">
                CO2e Avoided
              </th>
              <th className="py-2 px-3 text-right">Water Saved</th>
              <th className="py-2 px-3 text-right">Stream-Specific Impact</th>
              <th className="py-2 px-3 text-slate-500 font-medium">Factor / 1,000 kg Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
            {equiv.buckets.map((bucket) => (
              <tr
                key={bucket.key}
                className={
                  bucket.key === 'organic' && bucket.netDivertedKg > 0
                    ? 'bg-emerald-50/40'
                    : ''
                }
              >
                <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                  {bucket.label}
                  <span className="block text-[10px] font-mono font-normal text-slate-500">
                    {bucket.sawicLabel}
                  </span>
                </td>
                <td className="py-2 px-3 text-right tabular-nums">
                  {bucket.netDivertedKg.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg
                  <span className="block text-[10px] text-slate-400">
                    ({formatLedgerTons(bucket.netDivertedTons)} t)
                  </span>
                </td>
                <td className="py-2 px-3 text-right tabular-nums font-semibold text-emerald-800">
                  {formatProportionalCount(bucket.co2eAvoidedKg)} kg
                </td>
                <td className="py-2 px-3 text-right tabular-nums">
                  {formatProportionalCount(bucket.waterSavedLitres)} L
                </td>
                <td className="py-2 px-3 text-right tabular-nums font-semibold text-slate-900">
                  {bucket.specificMetricValue.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}{' '}
                  {bucket.specificMetricUnit}
                  <span className="block font-sans text-[10px] font-normal text-slate-500">
                    {bucket.specificMetricLabel}
                  </span>
                </td>
                <td className="py-2 px-3 font-sans text-[10px] text-slate-500">
                  {bucket.perTonFactorSummary}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-50 font-mono font-bold text-slate-900 border-t border-slate-200">
            <tr>
              <td className="py-2 px-3 font-sans uppercase text-slate-700">
                Equivalency Totals
              </td>
              <td className="py-2 px-3 text-right tabular-nums">
                {equiv.totalNetDivertedKg.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg
                <span className="block text-[10px] font-normal text-slate-500">
                  ({formatLedgerTons(equiv.totalNetDivertedTons)} t)
                </span>
              </td>
              <td className="py-2 px-3 text-right tabular-nums text-emerald-800">
                {formatProportionalCount(equiv.totalCo2eAvoidedKg)} kg
              </td>
              <td className="py-2 px-3 text-right tabular-nums">
                {formatProportionalCount(equiv.totalWaterSavedLitres)} L
              </td>
              <td colSpan={2} className="py-2 px-3 font-sans text-[10px] font-normal text-slate-600">
                Non-binding indicative ESG equivalencies aligned with engine SAWIC factors (GW 20 &amp; GW 50–53).
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Prominent Stream Coverage & Reconciliation Notice */}
      <div
        className={`rounded-xl px-3.5 py-2.5 border text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
          equiv.excludedSecondaryTons > 0
            ? 'bg-amber-50/80 border-amber-200 text-amber-950'
            : 'bg-white border-slate-200 text-slate-600'
        }`}
      >
        <div>
          <strong className="font-bold">
            {equiv.excludedSecondaryTons > 0
              ? 'Scope Reconciliation (Secondary Stream Exclusion): '
              : 'Scope Reconciliation: '}
          </strong>
          {equiv.excludedSecondaryTons > 0 ? (
            <span>
              This equivalency module covers <strong>{formatLedgerTons(equiv.totalNetDivertedTons)} t</strong> across Organic (GW 20), Paper (GW 50), Plastics (GW 51), Glass (GW 52), and Metals (GW 53). The remaining{' '}
              <strong>{formatLedgerTons(equiv.excludedSecondaryTons)} t</strong> from E-Waste (GW 18) and/or Textiles (GW 10 / GW 99) are excluded from this card&apos;s benchmarks and are fully included in Sections 1, 3, and 6 totals (
              <strong>{formatLedgerTons(equiv.totalNetDivertedTons + equiv.excludedSecondaryTons)} t</strong> combined).
            </span>
          ) : (
            <span>
              Totals ({formatLedgerTons(equiv.totalNetDivertedTons)} t net diverted across GW 20 &amp; GW 50–53) reconcile directly with Sections 1, 3, and 6.
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
