import { calculateHeartRateZones } from '../lib/calculator.js';
import { LIMITS, validateInput } from '../lib/validate.js';

export function calculate(req, res) {
  const isApi = req.baseUrl === '/api';
  const hasInput =
    Object.prototype.hasOwnProperty.call(req.query, 'age') ||
    Object.prototype.hasOwnProperty.call(req.query, 'restingHr');

  if (!isApi && !hasInput) {
    return res.status(200).render('calculator', {
      title: 'Heart-Rate Zones Calculator',
      values: {},
      result: null,
      errors: {},
      limits: LIMITS,
    });
  }

  const validation = validateInput(req.query);

  if (!validation.ok) {
    if (isApi) {
      const err = new Error('Invalid calculator input.');
      err.status = 400;
      err.error = 'ValidationError';
      err.details = validation.errors;
      throw err;
    }

    return res.status(400).render('calculator', {
      title: 'Heart-Rate Zones Calculator',
      values: req.query,
      result: null,
      errors: validation.errors,
      limits: LIMITS,
    });
  }

  const result = calculateHeartRateZones(validation.values);

  if (isApi) {
    return res.status(200).json({
      input: validation.values,
      result,
      calculatedAt: new Date().toISOString(),
    });
  }

  return res.status(200).render('calculator', {
    title: 'Heart-Rate Zones Calculator',
    values: validation.values,
    result,
    errors: {},
    limits: LIMITS,
  });
}
