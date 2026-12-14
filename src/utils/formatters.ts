export const formatFixedWithCommas = (
  value: number,
  decimals: number
): string => {
  if (!Number.isFinite(value)) {
    return (0).toFixed(decimals);
  }
  const fixed = value.toFixed(decimals);
  const normalized = Number(fixed) === 0 ? (0).toFixed(decimals) : fixed;
  const [intPart, decPart] = normalized.split('.');
  const isNeg = intPart.startsWith('-');
  const unsignedInt = isNeg ? intPart.slice(1) : intPart;
  const withCommas = unsignedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = isNeg ? '-' : '';
  return decPart !== undefined
    ? `${prefix}${withCommas}.${decPart}`
    : `${prefix}${withCommas}`;
};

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
  return formatFixedWithCommas(safe, 2);
};

export const formatTonnageKPI = (
  tons: number
): { primary: string; unit: string; subtext?: string } => {
  const safe = Number.isFinite(tons) && tons > 0 ? tons : 0;
  if (safe > 0 && safe < 1) {
    const kg = safe * 1000;
    return {
      primary: formatKgValue(kg),
      unit: 'kg',
      subtext: `${safe.toFixed(3)} metric tonnes`,
    };
  }
  return {
    primary: formatFixedWithCommas(safe, 2),
    unit: 'tonnes',
  };
};

export const formatCo2eKPI = (
  tCo2e: number
): { primary: string; unit: string; subtext?: string } => {
  const safe = Number.isFinite(tCo2e) && tCo2e > 0 ? tCo2e : 0;
  if (safe > 0 && safe < 1) {
    const kg = safe * 1000;
    return {
      primary: kg < 10 ? kg.toFixed(1) : Math.round(kg).toLocaleString(),
      unit: 'kg CO2e',
      subtext: `${safe.toFixed(3)} tCO2e`,
    };
  }
  return {
    primary: formatFixedWithCommas(safe, 2),
    unit: 'tCO2e',
  };
};

export const formatLedgerTons = (tons: number): string => {
  if (!Number.isFinite(tons)) return '0.00';
  const abs = Math.abs(tons);
  if (abs > 0 && abs < 1) {
    return formatFixedWithCommas(tons, 3);
  }
  return formatFixedWithCommas(tons, 2);
};

export const formatProportionalCount = (
  value: number,
  smallDecimals = 1
): string => {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value > 0 && value < 10) {
    return value.toFixed(smallDecimals);
  }
  return Math.round(value).toLocaleString();
};
