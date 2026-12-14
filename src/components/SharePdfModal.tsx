import React, { useState } from 'react';
import {
  X,
  Download,
  Share2,
  Printer,
  Copy,
  Check,
  FileText,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { formatLedgerTons } from '../utils/formatters';

interface SharePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string | null;
  fileName: string;
  clientName: string;
  period: string;
  totalNetTons: number;
  emissionsAvoided: number;
  documentType?: 'report' | 'faq' | 'hazardous' | 'epr_exposure' | 'weee';
  eprMetrics?: {
    placedOnMarketTons: number;
    effectiveDivertedTons: number;
    baseCombinedExposureZar: number;
    adjustedCombinedExposureZar: number;
    sensitivityPercent: number;
  };
}

export const SharePdfModal: React.FC<SharePdfModalProps> = ({
  isOpen,
  onClose,
  pdfUrl,
  fileName,
  clientName,
  period,
  totalNetTons,
  emissionsAvoided,
  documentType = 'report',
  eprMetrics,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [shareSuccess, setShareSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const isFaqDoc = documentType === 'faq';
  const isHazDoc = documentType === 'hazardous';
  const isEprExposureDoc = documentType === 'epr_exposure';
  const isWeeeDoc = documentType === 'weee';

  const handleDownloadAgain = () => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleShare = async () => {
    const title = isFaqDoc
      ? 'RecyTrack — Methodology, Multipliers & Auditor FAQ'
      : isHazDoc
      ? `${clientName} - Hazardous Waste & Controlled Stream Report (${period})`
      : isWeeeDoc
      ? `${clientName} - E-Waste (WEEE) De-Pollution & EPR Compliance Report (${period})`
      : isEprExposureDoc
      ? `${clientName} - EPR & Physical Risk Exposure Summary (${period})`
      : `${clientName} - Sustainability & Material Diversion Report (${period})`;
    const netDisplay =
      totalNetTons > 0 && totalNetTons < 1
        ? `${Math.round(totalNetTons * 1000).toLocaleString()} kg (${formatLedgerTons(totalNetTons)} t)`
        : `${formatLedgerTons(totalNetTons)} tonnes`;
    const co2Display =
      emissionsAvoided > 0 && emissionsAvoided < 1
        ? `${Math.round(emissionsAvoided * 1000).toLocaleString()} kg CO2e`
        : `${formatLedgerTons(emissionsAvoided)} tCO2e`;
    const text = isFaqDoc
      ? 'Methodology, Conversion Multipliers & Auditor FAQ for RecyTrack (DFFE NGGEF 0.960, NEM:WA / SAWIC GW 20, GW 50 & GW 51, IPCC 2006).'
      : isHazDoc
      ? `Hazardous Waste & Controlled Stream Report for ${clientName} (${period}). Total Hazardous Generated: ${netDisplay}. Modeled Recovery Estimates: ${co2Display} avoided.`
      : isWeeeDoc
      ? `E-Waste (WEEE) De-Pollution & Section 18 EPR Compliance Report for ${clientName} (${period}). Credited De-Polluted WEEE Diverted: ${netDisplay}. Indicative Component Embodied Carbon Avoided: ${co2Display}.`
      : isEprExposureDoc
      ? `EPR & Physical Risk Exposure Summary for ${clientName} (${period}). Synced Diverted: ${formatLedgerTons(eprMetrics?.effectiveDivertedTons ?? totalNetTons)} t | POM: ${formatLedgerTons(eprMetrics?.placedOnMarketTons ?? 0)} t | Adjusted Indicative Exposure: R ${(eprMetrics?.adjustedCombinedExposureZar ?? 0).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`
      : `Material Diversion & Sustainability Impact Report for ${clientName} (${period}). Total Net Diverted: ${netDisplay}. Indicative Scope 3 Emissions Avoided: ${co2Display}.`;

    if (navigator.share && pdfUrl) {
      try {
        await navigator.share({
          title,
          text,
          url: window.location.href,
        });
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 3000);
        return;
      } catch (err) {
        // Fallback to copy link
      }
    }

    navigator.clipboard?.writeText?.(
      `${text}\nReport Link: ${window.location.href}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-[#0F172A] text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold shadow-xs shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white">
                  {isFaqDoc
                    ? 'Methodology & FAQ PDF Saved'
                    : isHazDoc
                    ? 'Hazardous Report PDF Saved'
                    : isWeeeDoc
                    ? 'E-Waste (WEEE) Report PDF Saved'
                    : isEprExposureDoc
                    ? 'EPR & Risk Exposure PDF Saved'
                    : 'PDF Report Generated & Saved'}
                </h3>
                <span className="text-[10px] font-mono uppercase bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded whitespace-nowrap">
                  Ready to View / Share
                </span>
              </div>
              <p className="text-xs text-slate-300 font-mono truncate">
                {fileName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Success Banner */}
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/90 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
            <div className="text-xs leading-relaxed text-slate-700">
              <strong className="text-slate-900 block font-semibold text-sm mb-0.5">
                PDF successfully compiled and downloaded to your device!
              </strong>
              {isFaqDoc
                ? 'Your FAQ & Methodology validation specification is saved in your downloads folder. You can re-download, preview, or share it with South African PROs (PETCO, Polyco, Fibre Circle) and ESG reviewers below.'
                : isWeeeDoc
                ? 'Your E-Waste (WEEE) De-Pollution & Section 18 EPR Compliance Report is saved in your downloads folder. You can re-download, preview, or share it below.'
                : isEprExposureDoc
                ? 'Your EPR & Physical Risk Exposure A4 report is saved in your downloads folder. You can re-download, preview, or share this indicative planning summary with finance and ESG stakeholders below.'
                : 'Your file is saved in your downloads folder. You can also re-download, preview, or share the sustainability summary directly with your corporate client below.'}
            </div>
          </div>

          {/* Document Summary Card */}
          {isFaqDoc ? (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between items-center gap-4 text-slate-500 font-medium">
                <span>Document Scope:</span>
                <span className="font-bold text-slate-900 font-sans text-right">Methodology, Conversion Multipliers & Auditor FAQ</span>
              </div>
              <div className="flex justify-between items-center gap-4 text-slate-500 font-medium">
                <span>Regulatory Alignment:</span>
                <span className="font-bold text-slate-900 font-sans text-right">NEM:WA · SAWIC (GW 50 / GW 51) · DFFE 2024 · IPCC 2006</span>
              </div>
              <div className="flex justify-between items-center gap-4 text-slate-500 font-medium">
                <span>Worked Audit Example:</span>
                <span className="font-bold text-emerald-800 font-mono text-right">1,000.00 t Gross → 943.50 t Net</span>
              </div>
              <div className="flex justify-between items-center gap-4 text-slate-500 font-medium">
                <span>Example Scope 3 Avoided:</span>
                <span className="font-bold text-slate-900 font-mono text-right whitespace-nowrap">
                  1,304.17 tCO2e
                </span>
              </div>
            </div>
          ) : isEprExposureDoc && eprMetrics ? (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Client Organization:</span>
                <span className="font-bold text-slate-900 font-sans">{clientName}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Reporting Period:</span>
                <span className="font-bold text-slate-900 font-sans">{period}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Placed on Market / Diverted:</span>
                <span className="font-bold text-emerald-800 font-mono">
                  {formatLedgerTons(eprMetrics.placedOnMarketTons)} t POM · {formatLedgerTons(eprMetrics.effectiveDivertedTons)} t Diverted
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>
                  Adjusted Exposure ({eprMetrics.sensitivityPercent >= 0 ? '+' : ''}
                  {eprMetrics.sensitivityPercent}%):
                </span>
                <span className="font-bold text-slate-900 font-mono whitespace-nowrap">
                  R {eprMetrics.adjustedCombinedExposureZar.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Client Organization:</span>
                <span className="font-bold text-slate-900 font-sans">{clientName}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Reporting Period:</span>
                <span className="font-bold text-slate-900 font-sans">{period}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>
                  {isHazDoc
                    ? 'Total Hazardous Generated:'
                    : isWeeeDoc
                    ? 'Credited De-Polluted WEEE Diverted:'
                    : 'Total Net Diverted:'}
                </span>
                <span className="font-bold text-emerald-800 font-mono">
                  {totalNetTons > 0 && totalNetTons < 1
                    ? `${Math.round(totalNetTons * 1000).toLocaleString()} kg (${formatLedgerTons(totalNetTons)} t)`
                    : `${formatLedgerTons(totalNetTons)} tonnes`}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>
                  {isHazDoc
                    ? 'Modeled CO2e Avoided (Est.):'
                    : isWeeeDoc
                    ? 'Modeled Component CO2e Avoided:'
                    : 'Indicative Scope 3 Avoided:'}
                </span>
                <span className="font-bold text-slate-900 font-mono whitespace-nowrap">
                  {emissionsAvoided > 0 && emissionsAvoided < 1
                    ? `${Math.round(emissionsAvoided * 1000).toLocaleString()} kg CO2e`
                    : `${formatLedgerTons(emissionsAvoided)} tCO2e`}
                </span>
              </div>
            </div>
          )}

          {/* Action Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            {/* Action 1: Re-Download File */}
            <button
              type="button"
              onClick={handleDownloadAgain}
              className="p-3.5 rounded-xl border border-slate-300 hover:border-emerald-600 bg-white hover:bg-emerald-50/40 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
            >
              <Download className="w-4 h-4 text-emerald-700" />
              <span>Download PDF File Again</span>
            </button>

            {/* Action 2: Share / Copy */}
            <button
              type="button"
              onClick={handleShare}
              className="p-3.5 rounded-xl border border-slate-300 hover:border-emerald-600 bg-white hover:bg-emerald-50/40 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
            >
              {copied || shareSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" />
                  <span>{shareSuccess ? 'Shared!' : 'Summary Copied!'}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-emerald-700" />
                  <span>Share via Email / App</span>
                </>
              )}
            </button>

            {/* Action 3: Open in Browser Tab */}
            {pdfUrl && (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl border border-slate-300 hover:border-emerald-600 bg-white hover:bg-emerald-50/40 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
              >
                <ExternalLink className="w-4 h-4 text-emerald-700" />
                <span>Open PDF in New Window</span>
              </a>
            )}

            {/* Action 4: System Print */}
            <button
              type="button"
              onClick={() => window.print()}
              className="p-3.5 rounded-xl border border-slate-300 hover:border-emerald-600 bg-white hover:bg-emerald-50/40 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
            >
              <Printer className="w-4 h-4 text-slate-700" />
              <span>System Print Dialog</span>
            </button>

          </div>

          <p className="text-[11px] text-slate-400 text-center font-mono">
            Calibrated for South African DFFE, NEM:WA &amp; IPCC Compliance Reporting
          </p>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
