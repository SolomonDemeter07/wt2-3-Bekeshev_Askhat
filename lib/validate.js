export const LIMITS = {
  age: { min: 10, max: 100 },
  restingHr: { min: 30, max: 120 },
  historyLimit: { min: 1, max: 100, default: 20 },
};

export function validateInput(raw = {}) {
  const errors = {};
  let age = null;
  let restingHr = null;

  const rawAge = raw.age === undefined || raw.age === null ? '' : String(raw.age).trim();
  if (rawAge === '') {
    errors.age = 'Age is required.';
  } else {
    const parsedAge = Number(rawAge);
    if (!/^[+-]?\d+$/.test(rawAge) || !Number.isInteger(parsedAge) || parsedAge < LIMITS.age.min || parsedAge > LIMITS.age.max) {
      errors.age = `Age must be a whole number between ${LIMITS.age.min} and ${LIMITS.age.max} years.`;
    } else {
      age = parsedAge;
    }
  }

  const rawRest = raw.restingHr === undefined || raw.restingHr === null ? '' : String(raw.restingHr).trim();
  if (rawRest === '') {
    errors.restingHr = 'Resting heart rate is required.';
  } else {
    const parsedRest = Number(rawRest);
    if (!/^[+-]?\d+$/.test(rawRest) || !Number.isInteger(parsedRest) || parsedRest < LIMITS.restingHr.min || parsedRest > LIMITS.restingHr.max) {
      errors.restingHr = `Resting heart rate must be a whole number between ${LIMITS.restingHr.min} and ${LIMITS.restingHr.max} bpm.`;
    } else {
      restingHr = parsedRest;
    }
  }

  if (age !== null && restingHr !== null) {
    const maxHr = 220 - age;
    if (restingHr >= maxHr) {
      errors.restingHr = `Resting heart rate must be lower than maximum heart rate (${maxHr} bpm for age ${age}).`;
    }
  }

  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    values: ok ? { age, restingHr } : null,
    errors,
  };
}

export function validateHistoryLimit(rawLimit) {
  if (rawLimit === undefined) {
    return { ok: true, limit: LIMITS.historyLimit.default };
  }

  const trimmed = String(rawLimit).trim();
  if (trimmed === '' || !/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Limit must be an integer between ${LIMITS.historyLimit.min} and ${LIMITS.historyLimit.max}.`,
    };
  }

  const limit = Number(trimmed);
  if (!Number.isInteger(limit) || limit < LIMITS.historyLimit.min || limit > LIMITS.historyLimit.max) {
    return {
      ok: false,
      error: `Limit must be an integer between ${LIMITS.historyLimit.min} and ${LIMITS.historyLimit.max}.`,
    };
  }

  return { ok: true, limit };
}
