import React, { useState, useEffect } from 'react';
import {
  HazardousWasteEntry,
  HazardousStreamPreset,
  SawicHazardousCode,
  HazardRating,
  LandfillWasteType,
  HazardousUnit,
  HazardousTreatmentRoute,
  HazardousCertificateStatus,
  HAZARDOUS_STREAM_PRESETS,
} from '../types/hazardous';
import {
  calculateHazardousItemMetrics,
  createBlankHazardousEntry,
  SAMPLE_HAZARDOUS_WORKED_ENTRIES,
  isValidHazText,
} from '../utils/hazardousCalculator';
import { formatKgValue, formatFixedWithCommas } from '../utils/formatters';
import { normalizeDocNumber } from '../utils/documentScannerMapper';
import {
  AlertTriangle,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Upload,
  Paperclip,
  FileText,
  CheckCircle2,
  ShieldAlert,
  BookOpen,
  Sparkles,
  Scale,
  HelpCircle,
} from 'lucide-react';

interface ExternalDocRef {
  normalizedDoc: string;
  linkedEntryIds?: string[];
  label: string;
}

interface HazardousInputSectionProps {
  includeHazardous: boolean;
  onToggleInclude: (enabled: boolean) => void;
  entries: HazardousWasteEntry[];
  onEntriesChange: (updated: HazardousWasteEntry[]) => void;
  standaloneMode?: boolean;
  onNavigateToWeee?: () => void;
  externalDocRefs?: ExternalDocRef[];
}

const PRESET_CATEGORIES: HazardousStreamPreset[] = Object.keys(
  HAZARDOUS_STREAM_PRESETS
) as HazardousStreamPreset[];

const SAWIC_HAZARDOUS_CODES: SawicHazardousCode[] = [
  'HW 01 (Waste Oils & Hydrocarbons)',
  'HW 02 (Solvents & Organic Chemicals)',
  'HW 03 (Contaminated Packaging & Absorbents)',
  'HW 04 (Hazardous Dismantled Residues & Mercury Lamps — Non-WEEE)',
  'HW 05 (Industrial Sludges & Residues)',
  'HW 06 (Acids, Alkalis & Inorganic Chemicals)',
  'HW 07 (Healthcare / Infectious Risk Waste)',
  'HW 99 (Other Controlled / Hazardous Waste)',
];

const HAZARD_RATINGS: HazardRating[] = [
  'Unverified / Pending Lab SDS & TCLP',
  'Hazard Rating 1 (Extreme Hazard)',
  'Hazard Rating 2 (High Hazard)',
  'Hazard Rating 3 (Moderate Hazard)',
  'Hazard Rating 4 (Low Hazard)',
];

const LANDFILL_TYPES: LandfillWasteType[] = [
  'Not Assessed / Pending TCLP',
  'Type 0 (Very High Hazard — Landfill Prohibited Without Treatment)',
  'Type 1 (High Hazard — Class A Containment)',
  'Type 2 (Moderate Hazard — Class B Containment)',
  'Type 3 (Low Hazard — Class C Containment)',
  'Type 4 (Inert — Class D Containment)',
];

const TREATMENT_ROUTES: HazardousTreatmentRoute[] = [
  'Licensed Hazardous Treatment / Pre-Treatment',
  'Solvent Recovery / Re-Refining',
  'Co-Processing / Alternative Fuel',
  'Authorized Recycler / Collector',
  'Licensed Hazardous Landfill Disposal',
];

const CERTIFICATE_STATUSES: HazardousCertificateStatus[] = [
  'Pending Verification / Not Provided',
  'Safe Disposal Certificate Issued',
  'Hazardous Waste Manifest Logged',
];

const HAZARD_GUIDANCE_BY_PRESET: Record<
  HazardousStreamPreset,
  { typicalNote: string; preclassifiedNote: string }
> = {
  'Waste Oil & Hydrocarbons': {
    typicalNote:
      'Typically Hazard Rating 2 (High Hazard) & Type 1 (Class A) if landfilled.',
    preclassifiedNote:
      'Pre-classified under GN R.633 when collected by a licensed ROSE / re-refining operator.',
  },
  'Solvent & Chemical Containers': {
    typicalNote:
      'Typically Hazard Rating 2 (High) and often Type 0 (banned untreated) or Type 1.',
    preclassifiedNote:
      'Check supplier SDS Section 2 & 13 for flashpoint and toxicity before dispatch.',
  },
  'Contaminated Packaging': {
    typicalNote:
      'Depends on residual chemical (usually Rating 2–3; Type 1 or Type 2).',
    preclassifiedNote:
      'Empty uncleaned containers carry the hazard rating of what was inside them.',
  },
  'Oily Rags & Absorbents': {
    typicalNote:
      'Typically Hazard Rating 3 (Moderate) & Type 2 (Class B) or cement-kiln fuel.',
    preclassifiedNote:
      'Check your receiving facility manifest / SDC for the exact GN R.635 Type.',
  },
  'Industrial Sludge': {
    typicalNote:
      'Varies widely by process (Rating 1–3; Type 0–2) — usually requires TC/LC (TCLP) lab test.',
    preclassifiedNote:
      'Attach your lab TCLP / GN R.635 waste assessment report for formal landfilling.',
  },
  'Fluorescent Lamps / Mercury-Bearing': {
    typicalNote:
      'Typically Hazard Rating 2–3 (mercury vapour risk) & Type 1 (Class A).',
    preclassifiedNote:
      'Pre-classified under GN R.633; crush-and-capture / mercury distillation avoids landfill.',
  },
  'Healthcare / Infectious Risk Waste': {
    typicalNote:
      'Typically Hazard Rating 1–2 & Type 0 (cannot be landfilled without treatment).',
    preclassifiedNote:
      'Must be treated (e.g. autoclaved/incinerated) at a licensed HCRW facility first.',
  },
  'Other Controlled / Hazardous Stream': {
    typicalNote:
      'Check supplier SDS Section 2 or your previous Safe Disposal Certificate (SDC).',
    preclassifiedNote:
      'Leave as Unverified / Pending Lab SDS & TCLP until verified paperwork is received.',
  },
};

const ROUTE_OPTION_LABELS: Record<HazardousTreatmentRoute, string> = {
  'Solvent Recovery / Re-Refining':
    'Solvent Recovery / Re-Refining (Oil / Solvent Reuse)',
  'Co-Processing / Alternative Fuel':
    'Co-Processing / Alternative Fuel (Cement Kiln)',
  'Authorized Recycler / Collector':
    'Authorized Recycler / Collector (Drums / Lamps / Residues)',
  'Licensed Hazardous Treatment / Pre-Treatment':
    'Licensed Hazardous Treatment / Pre-Treatment (Neutralize / Stabilize)',
  'Licensed Hazardous Landfill Disposal':
    'Licensed Hazardous Landfill Disposal (Class A/B Cell · 0% Diverted)',
};

const ROUTE_PLAIN_HINTS: Record<
  HazardousTreatmentRoute,
  { creditLabel: string; explanation: string; isDisposal: boolean }
> = {
  'Solvent Recovery / Re-Refining': {
    creditLabel: 'Counts as Hazardous Recovery',
    explanation:
      'Cleans used oil or solvents into base oil or reusable product — full modeled recovery credit.',
    isDisposal: false,
  },
  'Co-Processing / Alternative Fuel': {
    creditLabel: 'Counts as Hazardous Recovery',
    explanation:
      'Uses high-calorific hazardous waste (oily absorbents, waste fuels) in licensed cement kilns.',
    isDisposal: false,
  },
  'Authorized Recycler / Collector': {
    creditLabel: 'Counts as Hazardous Recovery',
    explanation:
      'Licensed downstream material recovery (e.g. batteries, fluorescent lamps, steel/HDPE drums).',
    isDisposal: false,
  },
  'Licensed Hazardous Treatment / Pre-Treatment': {
    creditLabel: 'Counts as Treated (Conservative 50% Factor)',
    explanation:
      'Chemical neutralization, autoclaving, or stabilization — applies a conservative 50% modeled factor.',
    isDisposal: false,
  },
  'Licensed Hazardous Landfill Disposal': {
    creditLabel: 'Disposal Only (0% Diverted · 0 Recovery Credit)',
    explanation:
      'Direct disposal into a lined hazardous landfill cell — counts strictly as landfilled.',
    isDisposal: true,
  },
};

interface DecimalNumericInputProps {
  value: number;
  max: number;
  min?: number;
  step?: string;
  placeholder?: string;
  className?: string;
  onCommit: (val: number) => void;
}

const DecimalNumericInput: React.FC<DecimalNumericInputProps> = ({
  value,
  max,
  min = 0,
  step = 'any',
  placeholder = '0',
  className = '',
  onCommit,
}) => {
  const [draft, setDraft] = useState<string>(value === 0 ? '' : String(value));
  const [focused, setFocused] = useState<boolean>(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value === 0 ? '' : String(value));
    }
  }, [value, focused]);

  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={focused ? draft : value === 0 ? '' : String(value)}
      placeholder={placeholder}
      className={className}
      onFocus={() => {
        setFocused(true);
        setDraft(value === 0 ? '' : String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw.trim() === '') {
          onCommit(0);
          return;
        }
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed)) {
          onCommit(Math.min(Math.max(parsed, 0), max));
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseFloat(draft);
        const finalVal = Number.isFinite(parsed)
          ? Math.min(Math.max(parsed, min), max)
          : 0;
        onCommit(finalVal);
        setDraft(finalVal === 0 ? '' : String(finalVal));
      }}
    />
  );
};

export const HazardousInputSection: React.FC<HazardousInputSectionProps> = ({
  includeHazardous,
  onToggleInclude,
  entries,
  onEntriesChange,
  standaloneMode = false,
  onNavigateToWeee,
  externalDocRefs = [],
}) => {
  const [showAuditDrawer, setShowAuditDrawer] = useState<boolean>(false);
  const [dragOverHazId, setDragOverHazId] = useState<string | null>(null);
  const [openHelpIds, setOpenHelpIds] = useState<Record<string, boolean>>({});
  const [openResidueIds, setOpenResidueIds] = useState<Record<string, boolean>>({});
  const [focusedFieldKey, setFocusedFieldKey] = useState<string | null>(null);
  const [docDrafts, setDocDrafts] = useState<Record<string, string>>({});
  const [duplicateDocErrors, setDuplicateDocErrors] = useState<Record<string, string>>({});

  const findDuplicateHazDocMatch = (
    entryId: string,
    candidateRaw: string
  ): string | null => {
    if (!isValidHazText(candidateRaw)) return null;
    const norm = normalizeDocNumber(candidateRaw);
    if (!norm) return null;

    // Note: on the same row, weighbridgeTicketNo and certificateRef can match (e.g. single scanned slip),
    // so only check other hazardous rows (other.id !== entryId) and external doc refs not linked to this row.
    const siblingIdx = entries.findIndex((other) => {
      if (other.id === entryId) return false;
      const ticketMatch =
        isValidHazText(other.weighbridgeTicketNo) &&
        normalizeDocNumber(other.weighbridgeTicketNo) === norm;
      const certMatch =
        other.certificateStatus !== 'Pending Verification / Not Provided' &&
        isValidHazText(other.certificateRef) &&
        normalizeDocNumber(other.certificateRef) === norm;
      return ticketMatch || certMatch;
    });

    if (siblingIdx >= 0) {
      return `Duplicate Document # (${norm}) is already logged on HW #${siblingIdx + 1}. Duplicate submissions are blocked.`;
    }

    const extMatch = externalDocRefs.find(
      (ext) =>
        ext.normalizedDoc === norm &&
        !(ext.linkedEntryIds && ext.linkedEntryIds.includes(entryId))
    );
    if (extMatch) {
      return `Duplicate Document # (${norm}) is already logged in ${extMatch.label}. Duplicate submissions are blocked.`;
    }

    return null;
  };

  const toggleHelpForRow = (id: string) => {
    setOpenHelpIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleResidueForRow = (id: string) => {
    setOpenResidueIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggle = (checked: boolean) => {
    onToggleInclude(checked);
    if (checked && entries.length === 0) {
      onEntriesChange([createBlankHazardousEntry()]);
    }
  };

  const handleAddEntry = () => {
    onEntriesChange([...entries, createBlankHazardousEntry()]);
  };

  const handleQuickAddHazardousPreset = (preset: HazardousStreamPreset) => {
    const meta = HAZARDOUS_STREAM_PRESETS[preset];
    const blank = createBlankHazardousEntry();
    const newEntry: HazardousWasteEntry = {
      ...blank,
      presetCategory: preset,
      sawicCode: meta.defaultSawicCode,
      densityKgPerLitre: meta.defaultDensityKgPerLitre,
      unit: preset === 'Waste Oil & Hydrocarbons' ? 'litres' : 'kg',
    };

    const isSingleUntouched =
      entries.length === 1 &&
      (Number(entries[0].quantity) || 0) === 0 &&
      !entries[0].streamDescription.trim() &&
      !entries[0].weighbridgeTicketNo.trim() &&
      !entries[0].receivingFacility.trim() &&
      !entries[0].fileName;

    if (isSingleUntouched) {
      onEntriesChange([newEntry]);
    } else {
      onEntriesChange([...entries, newEntry]);
    }
  };

  const handleLoadSampleHazardous = () => {
    const stamp = Date.now();
    onEntriesChange(
      SAMPLE_HAZARDOUS_WORKED_ENTRIES.map((item, idx) => ({
        ...item,
        id: `haz-worked-${stamp}-${idx}`,
      }))
    );
  };

  const handleUpdateEntry = (
    id: string,
    updates: Partial<HazardousWasteEntry>
  ) => {
    onEntriesChange(
      entries.map((entry) =>
        entry.id === id ? { ...entry, ...updates } : entry
      )
    );
  };

  const handleRemoveEntry = (id: string) => {
    onEntriesChange(entries.filter((entry) => entry.id !== id));
  };

  const attachHazardousFile = (id: string, file: File) => {
    const fileSizeFormatted =
      file.size < 1024 * 1024
        ? `${Math.max(1, Math.round(file.size / 1024))} KB`
        : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

    const now = new Date();
    const timestamp = `${now.toISOString().split('T')[0]} ${now
      .toTimeString()
      .slice(0, 5)}`;

    const reader = new FileReader();
    reader.onload = () => {
      // Strictly preserve certificateRef as user-entered (never auto-invent)
      handleUpdateEntry(id, {
        fileName: file.name,
        fileSize: fileSizeFormatted,
        fileDataUrl:
          typeof reader.result === 'string' ? reader.result : undefined,
        uploadTimestamp: timestamp,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (
    id: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    attachHazardousFile(id, file);
    e.target.value = '';
  };

  const handleHazDrop = (id: string, e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverHazId(null);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      attachHazardousFile(id, file);
    }
  };

  const handleRemoveFile = (id: string) => {
    handleUpdateEntry(id, {
      fileName: undefined,
      fileSize: undefined,
      fileDataUrl: undefined,
      uploadTimestamp: undefined,
    });
  };

  const isActive = standaloneMode || includeHazardous;

  return (
    <section className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
      {/* Section Header */}
      {standaloneMode ? (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold flex items-center justify-center text-sm shrink-0">
              2
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 2 — Hazardous Waste &amp; Chain-of-Custody Logs
              </h3>
              <p className="text-xs text-slate-500">
                SAWIC (HW 01–HW 99), GN R.635 ratings, direct scale or modeled density weights &amp; proof scans
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold whitespace-nowrap shrink-0">
            NEM:WA · GN R.633–R.635
          </span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900">
                  Hazardous Waste &amp; Special / Controlled Stream Add-On
                </h3>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                  NEM:WA · GN R.633 / R.634 / R.635
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Optional modular tracker reported separately from non-hazardous recycling diversion. Leave off when not applicable.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer shrink-0 select-none transition-colors">
            <input
              type="checkbox"
              checked={includeHazardous}
              onChange={(e) => handleToggle(e.target.checked)}
              className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-900 whitespace-nowrap">
              Include Hazardous Waste Stream(s)
            </span>
          </label>
        </div>
      )}

      {isActive && (
        <div className={standaloneMode ? 'space-y-5' : 'space-y-5 pt-4 border-t border-slate-100'}>
          {/* Prominent Compliance & Calculation Disclaimer / Reference Basis Panel */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0" />
                <span>Compliance &amp; Calculation Disclaimer / Reference Basis</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditDrawer((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-950 hover:bg-amber-100/60 text-[11px] font-semibold cursor-pointer self-start sm:self-auto"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Audit &amp; Methodology Drawer</span>
                {showAuditDrawer ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-700 leading-relaxed">
              Hazardous waste tonnages and % diversion/recovery are calculated <strong>separately</strong> from general/packaging recycling rates per{' '}
              <strong>NEM:WA (Act 59 of 2008)</strong>, <strong>GN R.633</strong>, <strong>GN R.634</strong>, <strong>GN R.635</strong>, and <strong>GRI 306</strong>. Missing weights, certificates, facility names, or hazard assessments are never auto-filled—they are flagged as{' '}
              <span className="font-semibold text-amber-950">Compliance Check Needed</span> and marked{' '}
              <span className="font-mono font-semibold">Pending Verification / Not Provided</span>.
            </p>

            {/* Expandable Audit & Methodology Drawer */}
            {showAuditDrawer && (
              <div className="bg-white rounded-xl p-3.5 border border-amber-200/90 space-y-2 text-[11px] text-slate-700">
                <strong className="text-slate-900 block">
                  Explicit Unit Conversion (1,000 kg Metric Tonnes) &amp; Modeled Equivalency Basis:
                </strong>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    <strong>Direct Scale Mass (kg / metric tonnes):</strong>{' '}
                    <span className="font-mono">Mass (kg) = Quantity (kg)</span> or{' '}
                    <span className="font-mono">Quantity (t) × 1,000</span>. Sourced directly from verified weighbridge tickets, manifests, and SDCs; labeled as Direct Scale Weight.
                  </li>
                  <li>
                    <strong>Volume-to-Mass Conversion (litres):</strong>{' '}
                    <span className="font-mono">Mass (kg) = Volume (L) × Density (kg/L)</span> (e.g., 0.85–0.88 kg/L oils, 1.00 kg/L aqueous, 1.15 kg/L sludge). Flagged as a <strong>Modeled Density Conversion</strong> rather than direct weighbridge scale mass.
                  </li>
                  <li>
                    <strong>Hazardous Diversion Rate (%):</strong>{' '}
                    <span className="font-mono">(Diverted / Recovered / Treated Mass ÷ Total Hazardous Mass) × 100</span>. Licensed Hazardous Landfill Disposal counts as 0% diverted.
                  </li>
                  <li>
                    <strong>Indicative Modeled Resource / CO2e Equivalents:</strong> Applied only to recovery/co-processing/treatment routes (never landfill disposal) per <strong>1,000 kg metric tonne</strong> using <strong>US EPA WARM v16 (metric-adjusted)</strong>, <strong>UK DESNZ/DEFRA</strong>, <strong>IPCC 2006</strong>, and <strong>DFFE SA Grid Factors</strong> (2024 NGGEF 0.960 / 2022 NGGEF 0.931 tCO2e/MWh), with SA sector context from <strong>ROSE Foundation</strong> and <strong>eWASA</strong>. Labeled as <strong>Modeled Estimates (not measured meter data)</strong>. Independent reporting aid—not affiliated with DFFE, SAWIC, DEFRA, US EPA, or any PRO.
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-500">
              {entries.length} Hazardous Stream{entries.length === 1 ? '' : 's'} Logged
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleLoadSampleHazardous}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                title="Loads a 3-row hazardous audit sample (modeled oil volume + residue, direct scale + landfill split, and incomplete SDC verification)"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Load Sample Hazardous (3-Row Audit)</span>
              </button>
              <button
                type="button"
                onClick={handleAddEntry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Hazardous Stream</span>
              </button>
            </div>
          </div>

          {/* WEEE Separation & Cross-Module Handover Notice */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong className="text-slate-900">E-Waste (GW18 / HW19) Separated:</strong>{' '}
              Whole WEEE and de-pollution batches are logged exclusively in the standalone{' '}
              <strong>E-Waste (WEEE)</strong> tab to prevent double-counting. Any hazardous dismantled fractions (e.g. leaking batteries, CRT glass, mercury lamps) auto-route here into Class A disposal (0% diversion credit).
            </span>
            {onNavigateToWeee && (
              <button
                type="button"
                onClick={onNavigateToWeee}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold text-[11px] shrink-0 cursor-pointer whitespace-nowrap"
              >
                Open E-Waste (WEEE) Tab
              </button>
            )}
          </div>

          {/* Quick-Add Hazardous Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Quick Presets:
            </span>
            {(
              [
                ['Waste Oil & Hydrocarbons', 'Waste Oil (HW 01)'],
                ['Contaminated Packaging', 'Contam. Packaging (HW 03)'],
                ['Solvent & Chemical Containers', 'Solvents (HW 02)'],
                ['Fluorescent Lamps / Mercury-Bearing', 'Mercury Lamps (HW 04)'],
                ['Industrial Sludge', 'Industrial Sludge (HW 05)'],
              ] as [HazardousStreamPreset, string][]
            ).map(([preset, shortLabel]) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickAddHazardousPreset(preset)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-slate-700 hover:text-amber-950 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3 text-amber-700" />
                <span>{shortLabel}</span>
              </button>
            ))}
          </div>

          {/* Hazardous Stream Cards */}
          <div className="space-y-4">
            {entries.length === 0 && (
              <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-600 text-center">
                No hazardous waste streams logged. Click <strong>Add Hazardous Stream</strong> or a quick preset above to begin.
              </div>
            )}
            {entries.map((entry, idx) => {
              const metrics = calculateHazardousItemMetrics(entry);
              const hasCertOrManifest =
                entry.certificateStatus !==
                'Pending Verification / Not Provided';

              return (
                <div
                  key={entry.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-4"
                >
                  {/* Entry Header & Compliance Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 text-xs">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="font-mono font-bold text-slate-500">
                        HW #{idx + 1}
                      </span>
                      <span className="font-bold text-slate-900 break-words">
                        {entry.streamDescription.trim() || entry.presetCategory}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        ({entry.sawicCode.split(' ')[0]} {entry.sawicCode.split(' ')[1]})
                      </span>
                      {entry.sourceWeeeBatchId && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-950 border border-amber-300">
                          Auto-Routed from WEEE{entry.sourceWeeeBatchRef ? ` (${entry.sourceWeeeBatchRef})` : ''} · Class A Disposal (0% Credit)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      {metrics.complianceCheckNeeded ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-950 bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-300">
                          <AlertTriangle className="w-3 h-3 text-amber-800" />
                          <span>Compliance Check Needed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          <span>Chain-of-Custody Complete (Client-Supplied)</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveEntry(entry.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                        title="Remove hazardous stream"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Missing Compliance Checklist Banner */}
                  {metrics.complianceCheckNeeded && (
                    <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                      <strong>Compliance Check Needed — Missing / Unverified:</strong>{' '}
                      {metrics.missingComplianceFields.join(' · ')}
                    </div>
                  )}

                  {/* Row 1: Stream Preset & Description */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        Hazardous Stream Category (Dropdown)
                      </label>
                      <select
                        value={entry.presetCategory}
                        onChange={(e) => {
                          const preset = e.target.value as HazardousStreamPreset;
                          const meta = HAZARDOUS_STREAM_PRESETS[preset];
                          handleUpdateEntry(entry.id, {
                            presetCategory: preset,
                            sawicCode: meta.defaultSawicCode,
                            densityKgPerLitre: meta.defaultDensityKgPerLitre,
                          });
                        }}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                      >
                        {PRESET_CATEGORIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        Specific Waste Stream Name / Description
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={entry.streamDescription}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            streamDescription: e.target.value,
                          })
                        }
                        placeholder="e.g. 200L contaminated solvent drums / oily absorbents"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                      />
                    </div>
                  </div>

                  {/* Plain-English Hazard Classification Finder Header + Drawer */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700">
                        Hazard Classification &amp; Landfill Rules
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleHelpForRow(entry.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-[11px] font-semibold cursor-pointer transition-colors"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                        <span>
                          {openHelpIds[entry.id]
                            ? 'Hide Hazard Finder Guide'
                            : 'Not sure? How to find your hazard level'}
                        </span>
                      </button>
                    </div>

                    {openHelpIds[entry.id] && (
                      <div className="p-3.5 rounded-xl bg-white border border-amber-200 text-[11px] text-slate-700 space-y-2">
                        <strong className="text-slate-900 block">
                          Where a client finds their exact South African hazard level (no guessing):
                        </strong>
                        <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                          <li>
                            <strong>Safety Data Sheet (SDS) from supplier:</strong>{' '}
                            Check <strong>Section 2</strong> for the SANS 10234 / GHS danger level (Rating 1 Extreme → 4 Low) and <strong>Section 13</strong> for disposal rules.
                          </li>
                          <li>
                            <strong>Last Safe Disposal Certificate (SDC) or Manifest:</strong>{' '}
                            Your licensed collector prints the <strong>SAWIC HW code</strong> and <strong>Waste Type (Type 0–4)</strong> on prior paperwork.
                          </li>
                          <li>
                            <strong>Difference between the two boxes:</strong>{' '}
                            <em>Hazard Rating (1–4)</em> = handling &amp; spill danger right now; <em>Landfill Type (0–4)</em> = containment needed if buried (Type 0 means landfill is banned untreated).
                          </li>
                        </ol>
                        <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-amber-950 space-y-0.5">
                          <span className="font-bold block">
                            Typical Guide for {entry.presetCategory}:
                          </span>
                          <span className="block">
                            {HAZARD_GUIDANCE_BY_PRESET[entry.presetCategory].typicalNote}{' '}
                            {HAZARD_GUIDANCE_BY_PRESET[entry.presetCategory].preclassifiedNote}
                          </span>
                          <span className="block text-[10px] text-amber-900 pt-0.5">
                            If paperwork isn&apos;t on hand yet, leave as <strong>Unverified / Pending Lab SDS &amp; TCLP</strong> — never guess.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Row 2: SAWIC Classification, Hazard Rating & GN R.635 Landfill Type */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">
                          SAWIC Classification (GN R.633)
                        </label>
                        <select
                          value={entry.sawicCode}
                          onChange={(e) =>
                            handleUpdateEntry(entry.id, {
                              sawicCode: e.target.value as SawicHazardousCode,
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        >
                          {SAWIC_HAZARDOUS_CODES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <span className="block text-[10px] text-slate-500 mt-1 leading-tight">
                          Auto-suggested from category; match manifest HW code.
                        </span>
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">
                          Hazard Rating (SANS 10234 / SDS Sec. 2)
                        </label>
                        <select
                          value={entry.hazardRating}
                          onChange={(e) =>
                            handleUpdateEntry(entry.id, {
                              hazardRating: e.target.value as HazardRating,
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        >
                          {HAZARD_RATINGS.map((hr) => (
                            <option key={hr} value={hr}>
                              {hr}
                            </option>
                          ))}
                        </select>
                        <span className="block text-[10px] text-slate-500 mt-1 leading-tight">
                          Handling/spill danger (1 = Extreme, 4 = Low). Leave Pending if unknown.
                        </span>
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">
                          Landfill Waste Type (GN R.635 / SDC)
                        </label>
                        <select
                          value={entry.landfillType}
                          onChange={(e) =>
                            handleUpdateEntry(entry.id, {
                              landfillType: e.target.value as LandfillWasteType,
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        >
                          {LANDFILL_TYPES.map((lt) => (
                            <option key={lt} value={lt}>
                              {lt}
                            </option>
                          ))}
                        </select>
                        <span className="block text-[10px] text-slate-500 mt-1 leading-tight">
                          Ground rule: Type 0 = banned untreated; Type 1–4 = Class A–D lined cell.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Quantity, Unit Toggle (kg / tonnes / litres), Liquid-to-Weight Estimate & Route */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        Quantity &amp; Unit
                      </label>
                      <div className="flex gap-1.5">
                        <DecimalNumericInput
                          value={metrics.sanitizedQuantity}
                          max={entry.unit === 'tonnes' ? 1e8 : 1e11}
                          min={0}
                          placeholder="0"
                          onCommit={(val) =>
                            handleUpdateEntry(entry.id, { quantity: val })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shrink-0">
                          {(['kg', 'tonnes', 'litres'] as HazardousUnit[]).map(
                            (u) => (
                              <button
                                key={u}
                                type="button"
                                onClick={() =>
                                  handleUpdateEntry(entry.id, { unit: u })
                                }
                                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                  entry.unit === u
                                    ? 'bg-emerald-700 text-white'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                {u === 'tonnes' ? 't' : u === 'litres' ? 'L' : 'kg'}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                      <span className="block text-[10px] text-slate-500 mt-1 leading-tight">
                        Use <strong>kg</strong> or <strong>t</strong> for weighbridge slips; <strong>L</strong> for liquid drums/IBCs.
                      </span>
                    </div>

                    {entry.unit === 'litres' ? (
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">
                          Liquid-to-Weight Estimate (kg/L)
                        </label>
                        <DecimalNumericInput
                          value={entry.densityKgPerLitre}
                          max={25}
                          min={0}
                          step="0.01"
                          placeholder="e.g. 0.85"
                          onCommit={(val) =>
                            handleUpdateEntry(entry.id, {
                              densityKgPerLitre: val,
                            })
                          }
                          className={`w-full p-2 bg-white border rounded-lg text-slate-900 font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs ${
                            metrics.hasValidDensity
                              ? 'border-amber-300'
                              : 'border-rose-400 bg-rose-50/40'
                          }`}
                        />
                        <span className="block text-[10px] text-slate-600 mt-1 leading-tight">
                          {metrics.hasValidDensity ? (
                            <>
                              <strong className="font-mono text-slate-900">
                                = {formatKgValue(metrics.massKg)} kg ({formatFixedWithCommas(metrics.massTons, 3)} t)
                              </strong>{' '}
                              · Oil ≈ 0.85–0.88, Water = 1.00, Sludge ≈ 1.15.
                            </>
                          ) : (
                            'Enter kg/L (never silent 1.0) or switch to kg if weighed.'
                          )}
                        </span>
                      </div>
                    ) : (
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col justify-center">
                        <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                          <Scale className="w-3 h-3 text-emerald-700" />
                          <span>Direct Scale Mass</span>
                        </span>
                        <span className="font-mono font-bold text-slate-900 text-xs mt-0.5">
                          {formatKgValue(metrics.massKg)} kg ({formatFixedWithCommas(metrics.massTons, 3)} t)
                        </span>
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-slate-600 font-semibold mb-1">
                        What Happened to This Waste? (Treatment / Disposal Route)
                      </label>
                      <select
                        value={entry.treatmentRoute}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            treatmentRoute: e.target
                              .value as HazardousTreatmentRoute,
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                      >
                        {TREATMENT_ROUTES.map((r) => (
                          <option key={r} value={r}>
                            {ROUTE_OPTION_LABELS[r]}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] leading-tight">
                        <span
                          className={`font-bold ${
                            ROUTE_PLAIN_HINTS[entry.treatmentRoute].isDisposal
                              ? 'text-amber-900'
                              : 'text-emerald-800'
                          }`}
                        >
                          {ROUTE_PLAIN_HINTS[entry.treatmentRoute].creditLabel}:
                        </span>
                        <span className="text-slate-600">
                          {ROUTE_PLAIN_HINTS[entry.treatmentRoute].explanation}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Optional Non-Recovered Residue / Landfilled Portion (Collapsible unless > 0) */}
                  {entry.treatmentRoute !== 'Licensed Hazardous Landfill Disposal' && (
                    Number(entry.nonRecoveredResidueKg || 0) > 0 || openResidueIds[entry.id] ? (
                      <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-700">
                            Split Load: Non-Recovered Residue Sent to Landfill (Optional)
                          </span>
                          {Number(entry.nonRecoveredResidueKg || 0) === 0 && (
                            <button
                              type="button"
                              onClick={() => toggleResidueForRow(entry.id)}
                              className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                            >
                              Hide
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                          <div>
                            <label className="block text-slate-600 font-semibold mb-1">
                              Landfilled Residue (kg)
                            </label>
                            <DecimalNumericInput
                              value={Math.min(
                                Math.max(Number(entry.nonRecoveredResidueKg) || 0, 0),
                                metrics.massKg
                              )}
                              max={Math.max(metrics.massKg, 0)}
                              min={0}
                              placeholder="0 (100% recovered)"
                              onCommit={(val) =>
                                handleUpdateEntry(entry.id, {
                                  nonRecoveredResidueKg: val,
                                })
                              }
                              className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono bg-slate-50 p-2 rounded-lg border border-slate-200">
                            <span className="text-emerald-900 font-bold">
                              Recovered / Treated: {formatKgValue(metrics.divertedKg)} kg (
                              {formatFixedWithCommas(metrics.divertedTons, 3)} t)
                            </span>
                            <span className="text-slate-600">
                              Residue / Landfilled (0 credit):{' '}
                              {formatKgValue(metrics.landfilledKg)} kg (
                              {formatFixedWithCommas(metrics.landfilledTons, 3)} t)
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleResidueForRow(entry.id)}
                          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          + Did part of this load go to landfill residue? (Optional split)
                        </button>
                        <span className="text-[10px] font-mono text-slate-500">
                          Default: 100% {formatKgValue(metrics.massKg)} kg via selected route
                        </span>
                      </div>
                    )
                  )}

                  {/* Inline Conversion Formula Transparency Bar */}
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-700 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>Conversion Basis:</strong> {metrics.conversionFormulaText}
                    </span>
                    <span className="font-sans text-[10px] font-semibold text-slate-500">
                      {metrics.hasPartialLandfillSplit
                        ? `Split Route (${formatFixedWithCommas(metrics.divertedTons, 3)} t diverted · ${formatFixedWithCommas(metrics.landfilledTons, 3)} t landfilled @ 0 credit)`
                        : metrics.isLandfilled
                        ? 'Disposal Route (0% Diverted · 0 Recovery Credit)'
                        : 'Treatment / Recovery Route (Diverted from Landfill)'}
                    </span>
                  </div>

                  {/* Row 4: Chain-of-Custody & Compliance Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs pt-2 border-t border-slate-200/80">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        Weighbridge / Dispatch Ticket #
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={
                          focusedFieldKey === `${entry.id}:ticket`
                            ? docDrafts[`${entry.id}:ticket`] ?? entry.weighbridgeTicketNo
                            : entry.weighbridgeTicketNo
                        }
                        onFocus={() => {
                          const key = `${entry.id}:ticket`;
                          setFocusedFieldKey(key);
                          setDocDrafts((prev) => ({
                            ...prev,
                            [key]: entry.weighbridgeTicketNo,
                          }));
                        }}
                        onChange={(e) => {
                          const key = `${entry.id}:ticket`;
                          const nextVal = e.target.value;
                          setDocDrafts((prev) => ({ ...prev, [key]: nextVal }));
                          const dupErr = findDuplicateHazDocMatch(entry.id, nextVal);
                          if (dupErr) {
                            setDuplicateDocErrors((prev) => ({
                              ...prev,
                              [entry.id]: dupErr,
                            }));
                            return;
                          }
                          setDuplicateDocErrors((prev) => {
                            if (!prev[entry.id]) return prev;
                            const copy = { ...prev };
                            delete copy[entry.id];
                            return copy;
                          });
                          handleUpdateEntry(entry.id, {
                            weighbridgeTicketNo: nextVal,
                          });
                        }}
                        onBlur={() => {
                          const key = `${entry.id}:ticket`;
                          setFocusedFieldKey((prev) => (prev === key ? null : prev));
                          setDocDrafts((prev) => ({
                            ...prev,
                            [key]: entry.weighbridgeTicketNo,
                          }));
                        }}
                        placeholder="Pending Verification"
                        className={`w-full p-2 border rounded-lg font-mono text-xs focus:outline-none focus:ring-1 ${
                          duplicateDocErrors[entry.id]
                            ? 'bg-rose-50 border-rose-400 text-rose-900 focus:ring-rose-600'
                            : 'bg-white border-slate-300 text-slate-900 focus:ring-emerald-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        Transporter / Collector Ref
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={entry.transporterRef}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            transporterRef: e.target.value,
                          })
                        }
                        placeholder="Pending Verification"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        Receiving Facility / Partner
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={entry.receivingFacility}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            receivingFacility: e.target.value,
                          })
                        }
                        placeholder="Pending Verification"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        SDC / Manifest Status
                      </label>
                      <select
                        value={entry.certificateStatus}
                        onChange={(e) => {
                          const nextStatus = e.target.value as HazardousCertificateStatus;
                          if (nextStatus === 'Pending Verification / Not Provided') {
                            setDuplicateDocErrors((prev) => {
                              if (!prev[entry.id]) return prev;
                              const copy = { ...prev };
                              delete copy[entry.id];
                              return copy;
                            });
                          }
                          handleUpdateEntry(entry.id, {
                            certificateStatus: nextStatus,
                          });
                        }}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      >
                        {CERTIFICATE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">
                        SDC / Manifest Ref #
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={
                          focusedFieldKey === `${entry.id}:cert`
                            ? docDrafts[`${entry.id}:cert`] ?? entry.certificateRef
                            : entry.certificateRef
                        }
                        disabled={!hasCertOrManifest}
                        onFocus={() => {
                          const key = `${entry.id}:cert`;
                          setFocusedFieldKey(key);
                          setDocDrafts((prev) => ({
                            ...prev,
                            [key]: entry.certificateRef,
                          }));
                        }}
                        onChange={(e) => {
                          const key = `${entry.id}:cert`;
                          const nextVal = e.target.value;
                          setDocDrafts((prev) => ({ ...prev, [key]: nextVal }));
                          const dupErr = findDuplicateHazDocMatch(entry.id, nextVal);
                          if (dupErr) {
                            setDuplicateDocErrors((prev) => ({
                              ...prev,
                              [entry.id]: dupErr,
                            }));
                            return;
                          }
                          setDuplicateDocErrors((prev) => {
                            if (!prev[entry.id]) return prev;
                            const copy = { ...prev };
                            delete copy[entry.id];
                            return copy;
                          });
                          handleUpdateEntry(entry.id, {
                            certificateRef: nextVal,
                          });
                        }}
                        onBlur={() => {
                          const key = `${entry.id}:cert`;
                          setFocusedFieldKey((prev) => (prev === key ? null : prev));
                          setDocDrafts((prev) => ({
                            ...prev,
                            [key]: entry.certificateRef,
                          }));
                        }}
                        placeholder={
                          hasCertOrManifest
                            ? 'Enter SDC / Manifest Ref #'
                            : 'Select status first'
                        }
                        className={`w-full p-2 border rounded-lg font-mono text-xs ${
                          !hasCertOrManifest
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : duplicateDocErrors[entry.id]
                            ? 'bg-rose-50 border-rose-400 text-rose-900 focus:outline-none focus:ring-1 focus:ring-rose-600'
                            : 'bg-white border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600'
                        }`}
                      />
                    </div>
                  </div>

                  {duplicateDocErrors[entry.id] && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900 font-medium flex items-center justify-between gap-2">
                      <span>{duplicateDocErrors[entry.id]}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDuplicateDocErrors((prev) => {
                            const copy = { ...prev };
                            delete copy[entry.id];
                            return copy;
                          })
                        }
                        className="text-[10px] underline text-rose-700 hover:text-rose-900 cursor-pointer shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {/* File Upload Box for Hazardous Certificate / Weighbridge / Lab SDS & TCLP */}
                  <div className="pt-2 border-t border-slate-200/70">
                    {!entry.fileName ? (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverHazId(entry.id);
                        }}
                        onDragLeave={() => setDragOverHazId(null)}
                        onDrop={(e) => handleHazDrop(entry.id, e)}
                        className={`p-3 rounded-xl border border-dashed transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          dragOverHazId === entry.id
                            ? 'border-amber-600 bg-amber-50'
                            : 'border-slate-300 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                            <Upload className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              Drag &amp; Drop or Attach Hazardous Proof (SDC, Weighbridge Ticket, Manifest or Lab SDS/TCLP)
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Accepted formats: PDF, JPG, PNG, TIFF (kept strictly separate from dry-waste evidence)
                            </p>
                          </div>
                        </div>
                        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0">
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>Upload Certificate / Ticket</span>
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                            onChange={(e) => handleFileUpload(entry.id, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl border border-emerald-300 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {entry.fileName}
                              </span>
                              {entry.fileSize && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-950 font-bold">
                                  {entry.fileSize}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 font-mono">
                              {entry.uploadTimestamp
                                ? `Uploaded: ${entry.uploadTimestamp}`
                                : 'Attached hazardous compliance document'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-xs">
                          <label className="text-emerald-800 hover:text-emerald-950 font-semibold underline cursor-pointer text-[11px]">
                            Replace
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                              onChange={(e) => handleFileUpload(entry.id, e)}
                              className="hidden"
                            />
                          </label>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(entry.id)}
                            className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer text-[11px]"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
