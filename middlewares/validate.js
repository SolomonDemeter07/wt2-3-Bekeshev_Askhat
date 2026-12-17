const ISO_DATE_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function formatLabel(field, rules) {
  if (rules.label) {
    return rules.label;
  }
  return field
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (ch) => ch.toUpperCase());
}

function isEmpty(value) {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return true;
  }
  return false;
}

function parseValidDate(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day
  ) {
    return null;
  }

  const timestamp = Date.parse(trimmed);
  if (Number.isNaN(timestamp)) {
    return null;
  }

  return { trimmed, timestamp };
}

function validateField(field, rawValue, rules) {
  const label = formatLabel(field, rules);

  if (isEmpty(rawValue)) {
    if (rules.required) {
      return { error: `${label} is required.` };
    }
    return { value: undefined };
  }

  switch (rules.type) {
    case 'string': {
      if (typeof rawValue !== 'string') {
        return { error: `${label} must be text.` };
      }
      const trimmed = rawValue.trim();
      if (rules.min !== undefined && trimmed.length < rules.min) {
        return { error: `${label} must be at least ${rules.min} characters.` };
      }
      if (rules.max !== undefined && trimmed.length > rules.max) {
        return { error: `${label} must be at most ${rules.max} characters.` };
      }
      return { value: trimmed };
    }

    case 'number':
    case 'integer': {
      if (typeof rawValue === 'boolean' || typeof rawValue === 'object') {
        return { error: `${label} must be a valid number.` };
      }
      const text = typeof rawValue === 'string' ? rawValue.trim() : String(rawValue);
      const num = Number(text);
      if (!Number.isFinite(num)) {
        return { error: `${label} must be a valid number.` };
      }
      if (rules.type === 'integer' && !Number.isInteger(num)) {
        return { error: `${label} must be a whole number.` };
      }
      if (rules.min !== undefined && num < rules.min) {
        return { error: `${label} must be at least ${rules.min}.` };
      }
      if (rules.max !== undefined && num > rules.max) {
        return { error: `${label} must be at most ${rules.max}.` };
      }
      return { value: num };
    }

    case 'date': {
      const parsed = parseValidDate(rawValue);
      if (!parsed) {
        return { error: `${label} must be a valid date/time.` };
      }
      if (rules.min !== undefined) {
        const minMs = rules.min === 'now' ? Date.now() : Date.parse(rules.min);
        if (Number.isFinite(minMs) && parsed.timestamp < minMs) {
          return {
            error:
              rules.min === 'now'
                ? `${label} must be in the future.`
                : `${label} must be on or after ${rules.min}.`,
          };
        }
      }
      if (rules.max !== undefined) {
        const maxMs = rules.max === 'now' ? Date.now() : Date.parse(rules.max);
        if (Number.isFinite(maxMs) && parsed.timestamp > maxMs) {
          return { error: `${label} must be on or before ${rules.max}.` };
        }
      }
      return { value: parsed.trimmed };
    }

    case 'enum': {
      const allowed = rules.values ?? rules.enum ?? [];
      const normalized = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
      if (!allowed.includes(normalized)) {
        return { error: `${label} must be one of: ${allowed.join(', ')}.` };
      }
      return { value: normalized };
    }

    default:
      throw new Error(`Unsupported validation type "${rules.type}" for field "${field}"`);
  }
}

export function validateData(input, schema) {
  const source = input && typeof input === 'object' ? input : {};
  const values = {};
  const errors = {};

  for (const [field, rules] of Object.entries(schema)) {
    const result = validateField(field, source[field], rules);
    if (result.error) {
      errors[field] = result.error;
    } else if (result.value !== undefined) {
      values[field] = result.value;
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    values,
    errors,
  };
}

export function validate(schema, options = {}) {
  const sourceKey = options.source || 'body';

  return function validateMiddleware(req, res, next) {
    const { ok, values, errors } = validateData(req[sourceKey], schema);

    if (!ok) {
      const err = new Error('Please fix the validation errors.');
      err.status = 400;
      err.error = 'ValidationError';
      err.details = errors;
      return next(err);
    }

    req.validated = values;
    res.locals.validated = values;
    return next();
  };
}
