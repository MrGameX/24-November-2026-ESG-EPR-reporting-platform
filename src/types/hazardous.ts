export type HazardousStreamPreset =
  | 'Contaminated Packaging'
  | 'Oily Rags & Absorbents'
  | 'E-Waste / Hazardous Batteries'
  | 'Solvent & Chemical Containers'
  | 'Industrial Sludge'
  | 'Fluorescent Lamps / Mercury-Bearing'
  | 'Waste Oil & Hydrocarbons'
  | 'Healthcare / Infectious Risk Waste'
  | 'Other Controlled / Hazardous Stream';

export type SawicHazardousCode =
  | 'HW 01 (Waste Oils & Hydrocarbons)'
  | 'HW 02 (Solvents & Organic Chemicals)'
  | 'HW 03 (Contaminated Packaging & Absorbents)'
  | 'HW 04 (Batteries & Hazardous WEEE)'
  | 'HW 05 (Industrial Sludges & Residues)'
  | 'HW 06 (Acids, Alkalis & Inorganic Chemicals)'
  | 'HW 07 (Healthcare / Infectious Risk Waste)'
  | 'HW 99 (Other Controlled / Hazardous Waste)';

export type HazardRating =
  | 'Unverified / Pending Lab SDS & TCLP'
  | 'Hazard Rating 1 (Extreme Hazard)'
  | 'Hazard Rating 2 (High Hazard)'
  | 'Hazard Rating 3 (Moderate Hazard)'
  | 'Hazard Rating 4 (Low Hazard)';

export type LandfillWasteType =
  | 'Not Assessed / Pending TCLP'
  | 'Type 0 (Very High Hazard — Landfill Prohibited Without Treatment)'
  | 'Type 1 (High Hazard — Class A Containment)'
  | 'Type 2 (Moderate Hazard — Class B Containment)'
  | 'Type 3 (Low Hazard — Class C Containment)'
  | 'Type 4 (Inert — Class D Containment)';

export type HazardousUnit = 'kg' | 'tonnes' | 'litres';

export type HazardousTreatmentRoute =
  | 'Licensed Hazardous Treatment / Pre-Treatment'
  | 'Solvent Recovery / Re-Refining'
  | 'Co-Processing / Alternative Fuel'
  | 'Authorized Recycler / Collector'
  | 'Licensed Hazardous Landfill Disposal';

export type HazardousCertificateStatus =
  | 'Pending Verification / Not Provided'
  | 'Safe Disposal Certificate Issued'
  | 'Hazardous Waste Manifest Logged';

export interface HazardousWasteEntry {
  id: string;
  presetCategory: HazardousStreamPreset;
  streamDescription: string;
  sawicCode: SawicHazardousCode;
  hazardRating: HazardRating;
  landfillType: LandfillWasteType;
  quantity: number;
  unit: HazardousUnit;
  densityKgPerLitre: number; // Used only when unit === 'litres' (modeled conversion)
  nonRecoveredResidueKg?: number; // Optional residue / non-recovered portion sent to disposal (kg), 0 recovery credit
  treatmentRoute: HazardousTreatmentRoute;
  weighbridgeTicketNo: string;
  transporterRef: string;
  receivingFacility: string;
  certificateStatus: HazardousCertificateStatus;
  certificateRef: string;
  fileName?: string;
  fileSize?: string;
  fileDataUrl?: string;
  uploadTimestamp?: string;
}

export interface HazardousPresetMeta {
  defaultSawicCode: SawicHazardousCode;
  defaultDensityKgPerLitre: number;
  modeledRecoveryCo2eKgPerTon: number; // Applied only to recovery/co-processing/recycling routes, clearly labeled as modeled estimate
  modeledRecoveryEnergyKwhPerTon: number;
  modeledBasisNote: string;
}

export const HAZARDOUS_STREAM_PRESETS: Record<
  HazardousStreamPreset,
  HazardousPresetMeta
> = {
  'Contaminated Packaging': {
    defaultSawicCode: 'HW 03 (Contaminated Packaging & Absorbents)',
    defaultDensityKgPerLitre: 0.45,
    modeledRecoveryCo2eKgPerTon: 420,
    modeledRecoveryEnergyKwhPerTon: 1850,
    modeledBasisNote:
      'Modeled estimate per metric tonne (1,000 kg): residual-drum steel/HDPE recovery or RDF co-processing baseline (UK DESNZ/DEFRA, US EPA WARM v16 metric-adjusted & IPCC industrial waste factors).',
  },
  'Oily Rags & Absorbents': {
    defaultSawicCode: 'HW 03 (Contaminated Packaging & Absorbents)',
    defaultDensityKgPerLitre: 0.65,
    modeledRecoveryCo2eKgPerTon: 380,
    modeledRecoveryEnergyKwhPerTon: 2400,
    modeledBasisNote:
      'Modeled estimate per metric tonne (1,000 kg): cement-kiln co-processing thermal substitution vs. virgin coal baseline (DFFE NGGEF 2024: 0.960 / 2022: 0.931 tCO2e/MWh).',
  },
  'E-Waste / Hazardous Batteries': {
    defaultSawicCode: 'HW 04 (Batteries & Hazardous WEEE)',
    defaultDensityKgPerLitre: 1.85,
    modeledRecoveryCo2eKgPerTon: 2400,
    modeledRecoveryEnergyKwhPerTon: 3600,
    modeledBasisNote:
      'Modeled estimate per metric tonne (1,000 kg): eWASA / ERA SA / UNEP hazardous WEEE & lead-acid/lithium metal recovery lifecycle factor.',
  },
  'Solvent & Chemical Containers': {
    defaultSawicCode: 'HW 02 (Solvents & Organic Chemicals)',
    defaultDensityKgPerLitre: 0.85,
    modeledRecoveryCo2eKgPerTon: 1250,
    modeledRecoveryEnergyKwhPerTon: 3100,
    modeledBasisNote:
      'Modeled estimate: closed-loop solvent distillation & steel/HDPE container reconditioning vs. virgin solvent synthesis.',
  },
  'Industrial Sludge': {
    defaultSawicCode: 'HW 05 (Industrial Sludges & Residues)',
    defaultDensityKgPerLitre: 1.15,
    modeledRecoveryCo2eKgPerTon: 210,
    modeledRecoveryEnergyKwhPerTon: 950,
    modeledBasisNote:
      'Modeled estimate: dewatering/co-processing stabilization vs. untreated anaerobic methane generation.',
  },
  'Fluorescent Lamps / Mercury-Bearing': {
    defaultSawicCode: 'HW 04 (Batteries & Hazardous WEEE)',
    defaultDensityKgPerLitre: 0.55,
    modeledRecoveryCo2eKgPerTon: 650,
    modeledRecoveryEnergyKwhPerTon: 1200,
    modeledBasisNote:
      'Modeled estimate: phosphor/mercury distillation & glass/aluminium end-cap recovery.',
  },
  'Waste Oil & Hydrocarbons': {
    defaultSawicCode: 'HW 01 (Waste Oils & Hydrocarbons)',
    defaultDensityKgPerLitre: 0.88,
    modeledRecoveryCo2eKgPerTon: 1450,
    modeledRecoveryEnergyKwhPerTon: 4800,
    modeledBasisNote:
      'Modeled estimate: ROSE Foundation / re-refining base-oil recovery vs. virgin lubricating oil refining.',
  },
  'Healthcare / Infectious Risk Waste': {
    defaultSawicCode: 'HW 07 (Healthcare / Infectious Risk Waste)',
    defaultDensityKgPerLitre: 0.35,
    modeledRecoveryCo2eKgPerTon: 150,
    modeledRecoveryEnergyKwhPerTon: 0,
    modeledBasisNote:
      'Modeled estimate: autoclaving/non-burn treatment avoids untreated methane; no energy credit assumed.',
  },
  'Other Controlled / Hazardous Stream': {
    defaultSawicCode: 'HW 99 (Other Controlled / Hazardous Waste)',
    defaultDensityKgPerLitre: 1.0,
    modeledRecoveryCo2eKgPerTon: 0,
    modeledRecoveryEnergyKwhPerTon: 0,
    modeledBasisNote:
      'No default emission factor applied; attach site-specific lab SDS / facility factor for modeled equivalencies.',
  },
};
