import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCcw,
  Sparkles,
  Download,
  Loader2,
  Printer,
  ChevronDown,
  ShieldAlert,
} from 'lucide-react';
import { formatLedgerTons } from '../utils/formatters';

interface PilotBannerProps {
  activePortal?: 'general' | 'hazardous' | 'weee' | 'epr_exposure' | 'faq';
  onLoadSample: () => void;
  onLoadSmallClientSample?: () => void;
  onLoadBenchmark1000t?: () => void;
  onClearForm: () => void;
  onExportPDF: () => void;
  onPrint: () => void;
  isGeneratingPDF?: boolean;
  pdfProgressText?: string;
  tier1Percentage: number;
  totalNetTons: number;
}

export const PilotBanner: React.FC<PilotBannerProps> = ({
  activePortal = 'general',
  onLoadSample,
  onLoadSmallClientSample,
  onLoadBenchmark1000t,
  onClearForm,
  onExportPDF,
  onPrint,
  isGeneratingPDF = false,
  pdfProgressText = '',
  tier1Percentage,
  totalNetTons,
}) => {
  const [demoMenuOpen, setDemoMenuOpen] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isHazardousPortal = activePortal === 'hazardous';
  const isWeeePortal = activePortal === 'weee';

  return (
    <div className="no-print bg-[#0F172A] text-slate-100 border-b border-slate-800 shadow-sm">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Banner Text */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold tracking-wider uppercase whitespace-nowrap shrink-0">
              SA ESG Reporting
            </span>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-tight">
              <span className="text-white font-semibold">
                RecyTrack — South African Material Diversion &amp; Sustainability Portal
              </span>{' '}
              — Enter waste logs in 3 clear steps to preview and download a client-ready A4 PDF.
            </p>
          </div>
          <p className="text-[11px] text-emerald-300/95 font-semibold tracking-wide">
            Created by Haibo Phanda (NPO 319-995)
          </p>
        </div>

        {/* Contextual Controls */}
        {isHazardousPortal ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-semibold whitespace-nowrap">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Isolated Hazardous Portal · Separate Zero-Login Ledger</span>
            </span>
          </div>
        ) : isWeeePortal ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-semibold whitespace-nowrap">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Standalone E-Waste (WEEE) Portal · GW18 / HW19 &amp; Sec. 18 GN R.1185</span>
            </span>
          </div>
        ) : (
          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-slate-800/80 rounded-lg text-xs font-mono text-slate-300 border border-slate-700/60 whitespace-nowrap">
              <span className="text-slate-400">Net Weight:</span>
              <span className="font-bold text-white tabular-nums">
                {totalNetTons > 0 && totalNetTons < 1
                  ? `${Math.round(totalNetTons * 1000).toLocaleString()} kg`
                  : `${formatLedgerTons(totalNetTons)} t`}
              </span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">Tier 1:</span>
              <span className="font-bold text-emerald-400 tabular-nums">
                {tier1Percentage.toFixed(0)}%
              </span>
            </div>

            {/* Single Consolidated Load Demo Dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setDemoMenuOpen((v) => !v)}
                disabled={isGeneratingPDF}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="Load a ready-to-present demo dataset"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Load Demo</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {demoMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadSample();
                      setDemoMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-xs transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 block">
                      Commercial B2B Sample
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Multi-stream retail &amp; industrial recycling demo
                    </span>
                  </button>

                  {onLoadSmallClientSample && (
                    <button
                      type="button"
                      onClick={() => {
                        onLoadSmallClientSample();
                        setDemoMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-xs transition-colors cursor-pointer border-t border-slate-100"
                    >
                      <span className="font-bold text-slate-900 block">
                        Small Business (&lt;1 t/yr SMME)
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        Kilogram-precision sub-1-tonne demo
                      </span>
                    </button>
                  )}

                  {onLoadBenchmark1000t && (
                    <button
                      type="button"
                      onClick={() => {
                        onLoadBenchmark1000t();
                        setDemoMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-xs transition-colors cursor-pointer border-t border-slate-100"
                    >
                      <span className="font-bold text-slate-900 block">
                        1,000 t PRO Audit Benchmark
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        Matches Methodology &amp; FAQ Part 2 (943.50 t net)
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Reset / Clear Form */}
            <button
              type="button"
              onClick={onClearForm}
              disabled={isGeneratingPDF}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Clear all parties and material rows back to a blank slate"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {/* Download / Save PDF */}
            <button
              type="button"
              onClick={onExportPDF}
              disabled={isGeneratingPDF}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-75 rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="Generates and downloads a client-ready A4 PDF report directly to your computer"
            >
              {isGeneratingPDF ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                  <span>{pdfProgressText || 'Generating PDF...'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-slate-900" />
                  <span>Download / Save PDF</span>
                </>
              )}
            </button>

            {/* Secondary Action: Print */}
            <button
              type="button"
              onClick={onPrint}
              disabled={isGeneratingPDF}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Print report using browser print dialog"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
