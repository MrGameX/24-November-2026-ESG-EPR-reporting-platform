import React from 'react';
import { IfrsS2ReadinessResult } from '../utils/ifrsReadinessCalculator';
import { CheckCircle2, Clock, AlertCircle, ShieldCheck } from 'lucide-react';

interface IfrsReadinessCardProps {
  result: IfrsS2ReadinessResult;
  compact?: boolean;
}

export const IfrsReadinessCard: React.FC<IfrsReadinessCardProps> = ({
  result,
  compact = false,
}) => {
  return (
    <div
      className={`bg-slate-50 rounded-2xl border border-slate-200 avoid-break ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900">
              IFRS S2 Disclosure Readiness Score
            </h3>
          </div>
          <p className="text-[11px] text-slate-600">
            Live 4-pillar readiness self-check across Governance, Risk Management, Metrics &amp; Targets (internal preparation indicator, not formal IFRS assurance).
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-[#0F172A] text-white font-mono text-xs font-extrabold tabular-nums">
            {result.overallPercent}%{' '}
            <span className="font-sans font-semibold text-emerald-400">
              IFRS S2 Ready
            </span>
          </div>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
        <div
          className="h-full bg-[#006838] transition-all"
          style={{ width: `${result.overallPercent}%` }}
        />
      </div>

      {/* 4 IFRS S2 Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {result.pillars.map((pillar) => {
          const isComplete = pillar.status === 'Complete';
          const isPartial = pillar.status === 'Partial';
          return (
            <div
              key={pillar.key}
              className={`p-3 rounded-xl border text-xs space-y-1 bg-white ${
                isComplete
                  ? 'border-emerald-200'
                  : isPartial
                  ? 'border-amber-200'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  {isComplete ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  ) : isPartial ? (
                    <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span>{pillar.label}</span>
                </span>
                <span
                  className={`text-[10px] font-mono font-bold ${
                    isComplete
                      ? 'text-emerald-800'
                      : isPartial
                      ? 'text-amber-800'
                      : 'text-slate-500'
                  }`}
                >
                  {pillar.scorePercent}% / 25%
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {pillar.detail}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
