export function calculateChargeableWeight(weightKg, dimensionsCm, divisor = 5000) {
  const numericWeight = Number(weightKg) || 0;
  if (!dimensionsCm) return numericWeight;

  const parts = dimensionsCm
    .toLowerCase()
    .split('x')
    .map((n) => Number(n.trim()))
    .filter((n) => !Number.isNaN(n) && n > 0);

  if (parts.length !== 3) return numericWeight;

  const [length, width, height] = parts;
  const volumetricWeight = (length * width * height) / (Number(divisor) || 5000);
  return Number(Math.max(numericWeight, volumetricWeight).toFixed(2));
}

export function calculateShipmentQuote(rate, weightKg, dimensionsCm) {
  if (!rate) return { chargeableWeight: 0, total: 0 };
  const chargeableWeight = calculateChargeableWeight(
    weightKg,
    dimensionsCm,
    rate.volumetric_divisor
  );
  const total = Number(rate.base_price) + chargeableWeight * Number(rate.price_per_kg);
  return {
    chargeableWeight,
    total: Number(total.toFixed(2)),
  };
}

export function generateTrackingNumber(prefix = 'RVX') {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2);
  return `${prefix}-${randomDigits}${suffix}`;
}
