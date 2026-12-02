export type MaterialCategory =
  | 'Paper & Cardboard'
  | 'PET Plastic'
  | 'HDPE / LDPE / PP Plastics'
  | 'Glass'
  | 'Aluminium & Non-Ferrous Metals'
  | 'Ferrous Metals (Steel/Tin)'
  | 'E-Waste (WEEE)'
  | 'Textiles & Cotton'
  | 'Organic Waste (SAWIC GW 20)';

export type OrganicSubType =
  | 'GW 20.01 Garden/Green Waste'
  | 'GW 20.02 Food Waste';

export type OrganicTreatmentMethod =
  | 'Composting'
  | 'Anaerobic Digestion (Biogas)'
  | 'Black Soldier Fly (BSF) Beneficiation'
  | 'Food Redistribution';

export interface ConversionFactor {
  carbonFactor: number; // tCO2e / metric tonne (1,000 kg) avoided
  energyFactor: number; // kWh / metric tonne (1,000 kg) saved
  landfillFactor: number; // m3 / metric tonne landfill airspace saved
  waterFactor: number; // Litres of water / metric tonne conserved
  treesFactor: number; // mature trees / metric tonne spared (paper only)
  sawicCode: string;
  dffeBaselineRef: string;
}

export const SA_CONVERSION_FACTORS: Record<MaterialCategory, ConversionFactor> = {
  'Paper & Cardboard': {
    carbonFactor: 1.15,
    energyFactor: 4000,
    landfillFactor: 3.3,
    waterFactor: 26500,
    treesFactor: 17,
    sawicCode: 'GW 50 (Paper & Cardboard)',
    dffeBaselineRef: 'Fibre Circle / PRASA SA · IPCC 2006 / US EPA WARM v16 (metric-tonne adjusted) & UK DESNZ/DEFRA',
  },
  'PET Plastic': {
    carbonFactor: 1.85,
    energyFactor: 5800,
    landfillFactor: 1.5,
    waterFactor: 5000,
    treesFactor: 0,
    sawicCode: 'GW 51 (Plastics - PET)',
    dffeBaselineRef: 'PETCO / DFFE Sec. 18 EPR · US EPA WARM v16 (metric-adjusted) & UK DESNZ/DEFRA rPET Baselines',
  },
  'HDPE / LDPE / PP Plastics': {
    carbonFactor: 1.55,
    energyFactor: 5100,
    landfillFactor: 1.5,
    waterFactor: 4500,
    treesFactor: 0,
    sawicCode: 'GW 51 (Plastics - Polyolefins)',
    dffeBaselineRef: 'Polyco / Plastics SA · UK DESNZ/DEFRA & US EPA WARM v16 (metric-tonne adjusted)',
  },
  'Glass': {
    carbonFactor: 0.35,
    energyFactor: 420,
    landfillFactor: 0.5,
    waterFactor: 1200,
    treesFactor: 0,
    sawicCode: 'GW 52 (Glass Cullet)',
    dffeBaselineRef: 'TGRC (The Glass Recycling Company SA) · US EPA WARM v16 (metric-adjusted) & IPCC 2006',
  },
  'Aluminium & Non-Ferrous Metals': {
    carbonFactor: 9.20,
    energyFactor: 14000,
    landfillFactor: 1.2,
    waterFactor: 8500,
    treesFactor: 0,
    sawicCode: 'GW 53 (Metals - Non-Ferrous)',
    dffeBaselineRef: 'MetPac-SA / IAI · US EPA WARM v16 (metric-adjusted) & DFFE NGGEF (0.960 / 0.931 tCO2e/MWh)',
  },
  'Ferrous Metals (Steel/Tin)': {
    carbonFactor: 1.80,
    energyFactor: 2100,
    landfillFactor: 0.8,
    waterFactor: 3200,
    treesFactor: 0,
    sawicCode: 'GW 53 (Metals - Ferrous)',
    dffeBaselineRef: 'MetPac-SA / WorldSteel LCI · US EPA WARM v16 (metric-adjusted) & UK DESNZ/DEFRA',
  },
  'E-Waste (WEEE)': {
    carbonFactor: 2.40,
    energyFactor: 3600,
    landfillFactor: 1.0,
    waterFactor: 6000,
    treesFactor: 0,
    sawicCode: 'GW 18 (Decontaminated WEEE)',
    dffeBaselineRef: 'eWASA / ERA South Africa · SAWIS GW 18 (decontaminated non-hazardous WEEE) · UNEP LCA & UK DESNZ/DEFRA',
  },
  'Textiles & Cotton': {
    carbonFactor: 2.10,
    energyFactor: 2800,
    landfillFactor: 1.4,
    waterFactor: 10000,
    treesFactor: 0,
    sawicCode: 'GW 10 / GW 99 (Clean Textiles & Cotton)',
    dffeBaselineRef: 'No active SA Sec. 18 PRO · Clean industrial rag/insulation downcycling & reuse (WRAP / Water Footprint Network modeled benchmark)',
  },
  'Organic Waste (SAWIC GW 20)': {
    carbonFactor: 0.60,
    energyFactor: 0,
    landfillFactor: 1.1,
    waterFactor: 18000,
    treesFactor: 0,
    sawicCode: 'GW 20 (Organic Waste)',
    dffeBaselineRef: 'DFFE National Norms & Standards for Organic Waste / IPCC 2006 / US EPA WARM v16 (metric-adjusted)',
  },
};

export type SourcingChannel =
  | 'Formal Commercial Collection'
  | 'Informal Waste Reclaimers'
  | 'SMME Buy-Back Centre';

export type DocumentaryProofType =
  | 'Weighbridge Ticket'
  | 'Safe Disposal Certificate [SDC]'
  | 'Recycler Manifest'
  | 'None / Self-Reported';

export interface MaterialEntry {
  id: string;
  materialStream: MaterialCategory;
  grossKg: number;
  contaminationPercent: number; // e.g. 5 for 5%
  sourcingChannel: SourcingChannel;
  buyBackValueZar?: number;
  documentProofType: DocumentaryProofType;
  documentRef: string; // e.g., WB-2026-4410
  fileName?: string; // Uploaded proof file name, e.g. WB-4410_slip.pdf
  fileSize?: string; // e.g. 284 KB
  fileDataUrl?: string; // Preview data URL or simulated asset
  uploadTimestamp?: string;
  organicSubType?: OrganicSubType;
  organicTreatmentMethod?: OrganicTreatmentMethod;
}

export interface ReportParties {
  recyclerName: string;
  corporateClient: string;
  siteProvince: string;
  reportingPeriod: string;
  opsManager: string;
  reportDate: string;
  reportReference: string;
}

export interface CalculatedReportSummary {
  totalGrossTons: number;
  totalNetTons: number;
  totalRejectedTons: number;
  totalEmissionsAvoided: number; // Indicative tCO2e
  totalEnergySavedKwh: number; // kWh
  totalEnergySavedMwh: number; // MWh
  totalLandfillSpaceSavedM3: number; // m3
  totalWaterSavedLitres: number; // Litres water conserved
  householdElectricityDays: number; // 30 kWh/day benchmark
  carDaysRemoved: number; // 0.0126 tCO2e/day benchmark
  treesSpared: number; // 17 trees/ton paper
  paperCardboardNetTons: number;
  tier1Tons: number;
  tier2Tons: number;
  tier1Percentage: number;
  informalTons: number;
  informalPercentage: number;
  totalBuyBackZar: number;
}
