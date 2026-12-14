import React from 'react';
import { MaterialEntry } from '../types/report';
import { HazardousWasteEntry } from '../types/hazardous';
import { AuditEvidenceRecord } from '../types/scanner';
import {
  buildAuditTrailCsv,
  calculateAuditRecordCo2eTonnes,
} from '../utils/documentScannerMapper';
import { formatFixedWithCommas } from '../utils/formatters';
import { Download, FileCheck2, Trash2 } from 'lucide-react';

interface AuditEvidenceLedgerProps {
  records: AuditEvidenceRecord[];
  recyclableEntries: MaterialEntry[];
  hazardousEntries: HazardousWasteEntry[];
  onDeleteRecord: (recordId: string) => void;
}

export const AuditEvidenceLedger: React.FC<AuditEvidenceLedgerProps> = ({
  records,
  recyclableEntries,
  hazardousEntries,
  onDeleteRecord,
}) => {
  const handleExportCsv = () => {
    const csv = buildAuditTrailCsv(
      records,
      recyclableEntries,
      hazardousEntries
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit_evidence_ledger_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalTonnes = records.reduce((sum, r) => sum + r.verifiedTonnes, 0);
  const totalCo2e = records.reduce(
    (sum, r) =>
      sum +
      calculateAuditRecordCo2eTonnes(r, recyclableEntries, hazardousEntries),
    0
  );

  return (
    <div
      className={`space-y-3 border-t-2 border-slate-900 pt-6 avoid-break ${
        records.length === 0 ? 'no-print' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-bold block">
            Document Substantiation &amp; Chain-of-Custody Log
          </span>
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 mt-0.5 flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Audit Evidence Ledger</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={records.length === 0}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Trail (CSV)</span>
        </button>
      </div>

      {records.length === 0 ? (
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-500">
          No scanned slips confirmed yet. Upload a weighbridge ticket or hazardous manifest in the Smart Document Scanner and click <strong>Confirm &amp; Add to Report</strong> to populate the Audit Evidence Ledger.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full min-w-[840px] text-left text-[11px] border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Document #</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Stream</th>
                <th className="py-2.5 px-3">Facility / Transporter</th>
                <th className="py-2.5 px-3">Material Category</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Verified Tonnes</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">Compliance Status</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Calculated CO2e Impact</th>
                <th className="py-2.5 px-3 text-center no-print whitespace-nowrap">Undo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {records.map((rec) => {
                const co2e = calculateAuditRecordCo2eTonnes(
                  rec,
                  recyclableEntries,
                  hazardousEntries
                );
                return (
                  <tr key={rec.id} className="align-top hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      {rec.date}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {rec.documentNumber}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                      <span
                        className={
                          rec.streamType === 'HAZARDOUS'
                            ? 'text-amber-800'
                            : 'text-emerald-800'
                        }
                      >
                        {rec.streamType === 'HAZARDOUS'
                          ? 'Hazardous'
                          : 'Recyclable'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 max-w-[180px] break-words">
                      <span className="font-medium text-slate-900 block">
                        {rec.transporterOrFacility || 'Pending Verification'}
                      </span>
                      {rec.generatorOrSite && (
                        <span className="text-[10px] text-slate-500 block">
                          Site: {rec.generatorOrSite}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 max-w-[200px] break-words">
                      {rec.materialCategories.join(' · ')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                      {formatFixedWithCommas(rec.verifiedTonnes, 3)} t
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                          rec.complianceStatus === 'Verified'
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border-amber-300'
                        }`}
                      >
                        {rec.complianceStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-900 whitespace-nowrap">
                      {formatFixedWithCommas(co2e, 3)} tCO2e
                    </td>
                    <td className="py-2.5 px-3 text-center no-print">
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 cursor-pointer whitespace-nowrap"
                        title="Delete record and recalculate report totals"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Undo</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 font-mono text-[10px] font-bold text-slate-900 border-t border-slate-200">
              <tr>
                <td colSpan={5} className="py-2.5 px-3 font-sans uppercase text-slate-700">
                  Audit Ledger Totals ({records.length} Document{records.length === 1 ? '' : 's'})
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                  {formatFixedWithCommas(totalTonnes, 3)} t
                </td>
                <td className="py-2.5 px-3 text-center font-sans text-slate-600">
                  {records.filter((r) => r.complianceStatus === 'Verified').length}/
                  {records.length} Verified
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums text-emerald-900 whitespace-nowrap">
                  {formatFixedWithCommas(totalCo2e, 3)} tCO2e
                </td>
                <td className="py-2.5 px-3 no-print" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};
