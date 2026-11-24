export const formatKgValue = (kg: number): string => {
  if (!Number.isFinite(kg) || kg <= 0) return '0';
  if (Number.isInteger(kg)) return kg.toLocaleString();
  return kg.toLocaleString(undefined, {
    minimumFractionDigits: kg < 10 ? 1 : 0,
    maximumFractionDigits: 2,
  });
};

export const formatZarCurrency = (amount: number): string => {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0;
  return `R ${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatAirspaceM3 = (m3: number): string => {
  const safe = Number.isFinite(m3) && m3 > 0 ? m3 : 0;
  if (safe > 0 && safe < 0.01) {
    return safe.toFixed(3);
  }
  return safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const formatTonnageKPI = (
  tons: number
): { primary: string; unit: string; subtext?: string } => {
  if (tons > 0 && tons < 1) {
    const kg = tons * 1000;
    return {
      primary: formatKgValue(kg),
      unit: 'kg',
      subtext: `${tons.toFixed(3)} metric tons`,
    };
  }
  return {
    primary: tons.toFixed(2),
    unit: 'tons',
  };
};

export const formatCo2eKPI = (
  tCo2e: number
): { primary: string; unit: string; subtext?: string } => {
  if (tCo2e > 0 && tCo2e < 1) {
    const kg = tCo2e * 1000;
    return {
      primary: kg < 10 ? kg.toFixed(1) : Math.round(kg).toLocaleString(),
      unit: 'kg CO2e',
      subtext: `${tCo2e.toFixed(3)} tCO2e`,
    };
  }
  return {
    primary: tCo2e.toFixed(2),
    unit: 'tCO2e',
  };
};

export const formatLedgerTons = (tons: number): string => {
  if (tons > 0 && tons < 1) {
    return tons.toFixed(3);
  }
  return tons.toFixed(2);
};

export const formatProportionalCount = (
  value: number,
  smallDecimals = 1
): string => {
  if (value > 0 && value < 10) {
    return value.toFixed(smallDecimals);
  }
  return Math.round(value).toLocaleString();
};
