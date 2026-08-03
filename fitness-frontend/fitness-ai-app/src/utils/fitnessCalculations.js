const BASE_MET_BY_TYPE = {
  RUNNING: 8.8,
  WALKING: 3.5,
  CYCLING: 7.5,
  SWIMMING: 8,
  YOGA: 3,
  CARDIO: 6.5,
  WEIGHT_TRAINING: 5,
};

export function calculateBmr(heightCm, weightKg) {
  const height = Number(heightCm);
  const weight = Number(weightKg);
  if (!height || !weight) return null;

  const neutralEstimate = (10 * weight) + (6.25 * height) - 228;
  return Math.max(900, Math.round(neutralEstimate));
}

export function calculateBmi(heightCm, weightKg) {
  const height = Number(heightCm);
  const weight = Number(weightKg);
  if (!height || !weight) return null;

  const heightMeters = height / 100;
  return Number((weight / (heightMeters * heightMeters)).toFixed(1));
}

export function hasFitnessProfile(profile) {
  return Boolean(
    Number(profile?.heightCm) > 0 &&
    Number(profile?.weightKg) > 0 &&
    Number(profile?.bmr) > 0
  );
}

export function estimateCaloriesBurned({ type, duration, bmr, additionalMetrics = [] }) {
  const minutes = Number(duration);
  const restingCaloriesPerMinute = Number(bmr) / 1440;
  if (!type || !minutes || minutes <= 0 || !restingCaloriesPerMinute) return null;

  const metrics = normalizeMetrics(additionalMetrics);
  let met = BASE_MET_BY_TYPE[type] || 5;

  const distance = readMetricNumber(metrics, ['distance']);
  const speed = readMetricNumber(metrics, ['speed']);
  const heartRate = readMetricNumber(metrics, ['heartRate', 'maxHeartRate']);
  const sets = readMetricNumber(metrics, ['sets']);

  const computedSpeed = distance && minutes ? distance / (minutes / 60) : null;
  const speedKmh = speed || computedSpeed;

  if (speedKmh) {
    if (type === 'RUNNING') {
      if (speedKmh < 8) met = 7;
      else if (speedKmh < 10) met = 9;
      else if (speedKmh < 12) met = 11;
      else met = 12.5;
    }

    if (type === 'WALKING') {
      if (speedKmh < 4) met = 2.8;
      else if (speedKmh < 5.6) met = 3.8;
      else met = 5;
    }

    if (type === 'CYCLING') {
      if (speedKmh < 16) met = 4;
      else if (speedKmh < 22) met = 8;
      else met = 10;
    }
  }

  if (heartRate >= 150) met *= 1.18;
  else if (heartRate >= 120) met *= 1.08;

  if (type === 'WEIGHT_TRAINING' && sets >= 5) met *= 1.12;

  return Math.max(1, Math.round(restingCaloriesPerMinute * met * minutes));
}

function normalizeMetrics(additionalMetrics) {
  if (Array.isArray(additionalMetrics)) {
    return additionalMetrics.reduce((acc, metric) => {
      if (metric.key) acc[normalizeKey(metric.key)] = metric.value;
      return acc;
    }, {});
  }

  return Object.entries(additionalMetrics || {}).reduce((acc, [key, value]) => {
    acc[normalizeKey(key)] = value;
    return acc;
  }, {});
}

function normalizeKey(key) {
  return String(key).replace(/[^a-z0-9]/gi, '').toLowerCase();
}

function readMetricNumber(metrics, keys) {
  for (const key of keys) {
    const value = metrics[normalizeKey(key)];
    const parsed = parseNumber(value);
    if (parsed) return parsed;
  }
  return null;
}

function parseNumber(value) {
  if (value === null || value === undefined) return null;
  const match = String(value).match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
