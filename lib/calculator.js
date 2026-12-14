const ZONE_DEFINITIONS = [
  { zone: 1, key: 'warm-up', name: 'Warm-up', minIntensity: 0.5, maxIntensity: 0.6 },
  { zone: 2, key: 'fat-burn', name: 'Fat Burn', minIntensity: 0.6, maxIntensity: 0.7 },
  { zone: 3, key: 'aerobic', name: 'Aerobic', minIntensity: 0.7, maxIntensity: 0.8 },
  { zone: 4, key: 'anaerobic', name: 'Anaerobic', minIntensity: 0.8, maxIntensity: 0.9 },
  { zone: 5, key: 'maximum', name: 'Maximum', minIntensity: 0.9, maxIntensity: 1.0 },
];

function classifyRestingHr(restingHr) {
  if (restingHr < 60) {
    return { category: 'athlete', categoryLabel: 'Athletic (Excellent Resting HR)' };
  }
  if (restingHr <= 80) {
    return { category: 'normal', categoryLabel: 'Normal Resting HR' };
  }
  if (restingHr <= 100) {
    return { category: 'elevated', categoryLabel: 'Elevated Resting HR' };
  }
  return { category: 'high', categoryLabel: 'High Resting HR' };
}

export function calculateHeartRateZones({ age, restingHr }) {
  const maxHr = 220 - age;
  const reserveHr = maxHr - restingHr;
  const { category, categoryLabel } = classifyRestingHr(restingHr);

  const zones = ZONE_DEFINITIONS.map((def) => ({
    zone: def.zone,
    key: def.key,
    name: def.name,
    intensity: `${Math.round(def.minIntensity * 100)}-${Math.round(def.maxIntensity * 100)}%`,
    minBpm: Math.round(reserveHr * def.minIntensity + restingHr),
    maxBpm: Math.round(reserveHr * def.maxIntensity + restingHr),
  }));

  return {
    maxHr,
    reserveHr,
    category,
    categoryLabel,
    zones,
  };
}
