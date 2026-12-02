import { MaterialEntry, OrganicTreatmentMethod } from '../types/report';
import { calculateItemMetrics } from './reportCalculator';

export type EsgEquivalencyBucketKey =
  | 'organic'
  | 'paper'
  | 'plastics'
  | 'metals'
  | 'glass';

export interface EsgEquivalencyBucketResult {
  key: EsgEquivalencyBucketKey;
  label: string;
  sawicLabel: string;
  netDivertedKg: number;
  netDivertedTons: number;
  co2eAvoidedKg: number;
  waterSavedLitres: number;
  specificMetricValue: number;
  specificMetricUnit: string;
  specificMetricLabel: string;
  perTonFactorSummary: string;
}

export interface EsgEquivalenciesSummary {
  buckets: EsgEquivalencyBucketResult[];
  totalNetDivertedKg: number;
  totalNetDivertedTons: number;
  excludedSecondaryTons: number;
  totalCo2eAvoidedKg: number;
  totalWaterSavedLitres: number;
  totalCompostProducedKg: number;
  totalTreesPreserved: number;
  totalEnergySavedKwh: number;
  totalVehicleKmAvoided: number;
  totalVirginRawMaterialKg: number;
  organicCompostEligibleTons: number;
  organicTreatmentMethodsUsed: OrganicTreatmentMethod[];
  organicSubTypesUsed: string[];
}

const COMPOST_ELIGIBLE_METHODS: OrganicTreatmentMethod[] = [
  'Composting',
  'Black Soldier Fly (BSF) Beneficiation',
];

export const calculateEsgEquivalencies = (
  entries: MaterialEntry[]
): EsgEquivalenciesSummary => {
  let organicNetKg = 0;
  let organicCompostEligibleKg = 0;
  let organicCo2eKg = 0;
  let organicWaterL = 0;

  let paperNetKg = 0;
  let paperCo2eKg = 0;
  let paperWaterL = 0;
  let paperTrees = 0;

  let plasticsNetKg = 0;
  let plasticsCo2eKg = 0;
  let plasticsWaterL = 0;
  let plasticsEnergyKwh = 0;

  let metalsNetKg = 0;
  let metalsCo2eKg = 0;
  let metalsWaterL = 0;

  let glassNetKg = 0;
  let glassCo2eKg = 0;
  let glassWaterL = 0;

  let excludedSecondaryTons = 0;

  const treatmentMethodsSet = new Set<OrganicTreatmentMethod>();
  const organicSubTypesSet = new Set<string>();

  for (const entry of entries) {
    // Derive every mass and environmental contribution from the single canonical calculator
    const m = calculateItemMetrics(entry);

    switch (entry.materialStream) {
      case 'Organic Waste (SAWIC GW 20)': {
        organicNetKg += m.netRecycledKg;
        organicCo2eKg += m.emissionsAvoided * 1000;
        organicWaterL += m.waterSavedLitres;
        const method: OrganicTreatmentMethod =
          entry.organicTreatmentMethod || 'Composting';
        treatmentMethodsSet.add(method);
        if (entry.organicSubType) {
          organicSubTypesSet.add(entry.organicSubType);
        }
        if (COMPOST_ELIGIBLE_METHODS.includes(method)) {
          organicCompostEligibleKg += m.netRecycledKg;
        }
        break;
      }
      case 'Paper & Cardboard':
        paperNetKg += m.netRecycledKg;
        paperCo2eKg += m.emissionsAvoided * 1000;
        paperWaterL += m.waterSavedLitres;
        paperTrees += m.treesSpared;
        break;
      case 'PET Plastic':
      case 'HDPE / LDPE / PP Plastics':
        plasticsNetKg += m.netRecycledKg;
        plasticsCo2eKg += m.emissionsAvoided * 1000;
        plasticsWaterL += m.waterSavedLitres;
        plasticsEnergyKwh += m.energySavedKwh;
        break;
      case 'Aluminium & Non-Ferrous Metals':
      case 'Ferrous Metals (Steel/Tin)':
        metalsNetKg += m.netRecycledKg;
        metalsCo2eKg += m.emissionsAvoided * 1000;
        metalsWaterL += m.waterSavedLitres;
        break;
      case 'Glass':
        glassNetKg += m.netRecycledKg;
        glassCo2eKg += m.emissionsAvoided * 1000;
        glassWaterL += m.waterSavedLitres;
        break;
      default:
        // E-Waste (GW 18) & Textiles (GW 10 / GW 99) are included in Sections 1–6 primary ledger totals
        excludedSecondaryTons += m.netRecycledTons;
        break;
    }
  }

  const organicTons = organicNetKg / 1000;
  const organicCompostEligibleTons = organicCompostEligibleKg / 1000;
  const paperTons = paperNetKg / 1000;
  const plasticsTons = plasticsNetKg / 1000;
  const metalsTons = metalsNetKg / 1000;
  const glassTons = glassNetKg / 1000;

  const totalCompostProducedKg = organicCompostEligibleTons * 350;
  const totalTreesPreserved = paperTrees;
  const totalEnergySavedKwh = plasticsEnergyKwh;
  // Derived from metals CO2e savings at 0.20 kg CO2e/km (46,000 km/t Aluminium; 9,000 km/t Ferrous)
  const totalVehicleKmAvoided = metalsCo2eKg / 0.2;
  const totalVirginRawMaterialKg = glassTons * 1200;

  const buckets: EsgEquivalencyBucketResult[] = [
    {
      key: 'organic',
      label: 'Organic Waste',
      sawicLabel: 'SAWIC GW 20',
      netDivertedKg: organicNetKg,
      netDivertedTons: organicTons,
      co2eAvoidedKg: organicCo2eKg,
      waterSavedLitres: organicWaterL,
      specificMetricValue: totalCompostProducedKg,
      specificMetricUnit: 'kg',
      specificMetricLabel: 'Nutrient-rich compost (Composting/BSF)',
      perTonFactorSummary: '600 kg CO2e | 18,000 L | 350 kg compost (Composting/BSF)',
    },
    {
      key: 'paper',
      label: 'Paper & Cardboard',
      sawicLabel: 'GW 50',
      netDivertedKg: paperNetKg,
      netDivertedTons: paperTons,
      co2eAvoidedKg: paperCo2eKg,
      waterSavedLitres: paperWaterL,
      specificMetricValue: totalTreesPreserved,
      specificMetricUnit: 'trees',
      specificMetricLabel: 'Mature trees preserved',
      perTonFactorSummary: '1,150 kg CO2e | 26,500 L | 17 trees',
    },
    {
      key: 'plastics',
      label: 'Plastics (PET & Polyolefins)',
      sawicLabel: 'GW 51',
      netDivertedKg: plasticsNetKg,
      netDivertedTons: plasticsTons,
      co2eAvoidedKg: plasticsCo2eKg,
      waterSavedLitres: plasticsWaterL,
      specificMetricValue: totalEnergySavedKwh,
      specificMetricUnit: 'kWh',
      specificMetricLabel: 'Energy saved',
      perTonFactorSummary: '1,850 / 1,550 kg CO2e | 5,000 / 4,500 L | 5,800 / 5,100 kWh',
    },
    {
      key: 'metals',
      label: 'Metals (Non-Ferrous & Ferrous)',
      sawicLabel: 'GW 53',
      netDivertedKg: metalsNetKg,
      netDivertedTons: metalsTons,
      co2eAvoidedKg: metalsCo2eKg,
      waterSavedLitres: metalsWaterL,
      specificMetricValue: totalVehicleKmAvoided,
      specificMetricUnit: 'km',
      specificMetricLabel: 'Passenger vehicle travel avoided',
      perTonFactorSummary: '9,200 / 1,800 kg CO2e | 8,500 / 3,200 L | 46,000 / 9,000 km',
    },
    {
      key: 'glass',
      label: 'Glass Cullet',
      sawicLabel: 'GW 52',
      netDivertedKg: glassNetKg,
      netDivertedTons: glassTons,
      co2eAvoidedKg: glassCo2eKg,
      waterSavedLitres: glassWaterL,
      specificMetricValue: totalVirginRawMaterialKg,
      specificMetricUnit: 'kg',
      specificMetricLabel: 'Virgin raw material preserved',
      perTonFactorSummary: '350 kg CO2e | 1,200 L | 1,200 kg raw material',
    },
  ];

  const totalNetDivertedKg =
    organicNetKg + paperNetKg + plasticsNetKg + metalsNetKg + glassNetKg;
  const totalNetDivertedTons = totalNetDivertedKg / 1000;
  const totalCo2eAvoidedKg = buckets.reduce((acc, b) => acc + b.co2eAvoidedKg, 0);
  const totalWaterSavedLitres = buckets.reduce(
    (acc, b) => acc + b.waterSavedLitres,
    0
  );

  return {
    buckets,
    totalNetDivertedKg,
    totalNetDivertedTons,
    excludedSecondaryTons,
    totalCo2eAvoidedKg,
    totalWaterSavedLitres,
    totalCompostProducedKg,
    totalTreesPreserved,
    totalEnergySavedKwh,
    totalVehicleKmAvoided,
    totalVirginRawMaterialKg,
    organicCompostEligibleTons,
    organicTreatmentMethodsUsed: Array.from(treatmentMethodsSet),
    organicSubTypesUsed: Array.from(organicSubTypesSet),
  };
};
