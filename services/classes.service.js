import * as classesRepository from '../models/classes.repository.js';

export const CLASS_TYPES = ['yoga', 'crossfit', 'boxing', 'pilates', 'cardio', 'strength'];
export const CLASS_LEVELS = ['beginner', 'intermediate', 'advanced'];
export const SORT_FIELDS = ['startsAt', 'title', 'durationMin', 'capacity', 'createdAt'];
export const SORT_ORDERS = ['asc', 'desc'];

export const CLASS_SCHEMA = {
  title: { type: 'string', required: true, min: 2, max: 120, label: 'Title' },
  type: { type: 'enum', required: true, values: CLASS_TYPES, label: 'Class type' },
  startsAt: { type: 'date', required: true, label: 'Start date & time' },
  durationMin: { type: 'integer', required: true, min: 15, max: 180, label: 'Duration (minutes)' },
  capacity: { type: 'integer', required: true, min: 1, max: 100, label: 'Capacity' },
  level: { type: 'enum', required: true, values: CLASS_LEVELS, label: 'Level' },
};

const DEFAULT_SORT = 'startsAt';
const DEFAULT_ORDER = 'asc';
const DEFAULT_PAGE_LIMIT = 6;
const MAX_PAGE_LIMIT = 50;

function createDomainError(code, message, details) {
  const err = new Error(message);
  err.code = code;
  if (details) {
    err.details = details;
  }
  return err;
}

function parsePositiveInt(raw, fieldLabel, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const text = String(raw).trim();
  if (!/^\d+$/.test(text)) {
    return { error: `${fieldLabel} must be a positive whole number.` };
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    return { error: `${fieldLabel} must be between ${min} and ${max}.` };
  }
  return { value };
}

function parseListQuery(query = {}, { paginate = false, defaultLimit = DEFAULT_PAGE_LIMIT } = {}) {
  const errors = {};

  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const type = typeof query.type === 'string' ? query.type.trim() : '';
  const sort = typeof query.sort === 'string' && query.sort.trim() !== '' ? query.sort.trim() : DEFAULT_SORT;
  const order = typeof query.order === 'string' && query.order.trim() !== '' ? query.order.trim() : DEFAULT_ORDER;

  if (type !== '' && !CLASS_TYPES.includes(type)) {
    errors.type = `Class type filter must be one of: ${CLASS_TYPES.join(', ')}.`;
  }

  if (!SORT_FIELDS.includes(sort)) {
    errors.sort = `Sort field must be one of: ${SORT_FIELDS.join(', ')}.`;
  }

  if (!SORT_ORDERS.includes(order)) {
    errors.order = `Sort order must be one of: ${SORT_ORDERS.join(', ')}.`;
  }

  const hasPage = query.page !== undefined && String(query.page).trim() !== '';
  const hasLimit = query.limit !== undefined && String(query.limit).trim() !== '';
  const shouldPaginate = paginate || hasPage || hasLimit;

  let page = 1;
  let limit = defaultLimit;

  if (hasPage) {
    const parsedPage = parsePositiveInt(query.page, 'Page', { min: 1 });
    if (parsedPage.error) {
      errors.page = parsedPage.error;
    } else {
      page = parsedPage.value;
    }
  }

  if (hasLimit) {
    const parsedLimit = parsePositiveInt(query.limit, 'Limit', { min: 1, max: MAX_PAGE_LIMIT });
    if (parsedLimit.error) {
      errors.limit = parsedLimit.error;
    } else {
      limit = parsedLimit.value;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw createDomainError('VALIDATION_ERROR', 'Invalid query parameters.', errors);
  }

  return {
    q,
    type,
    sort,
    order,
    shouldPaginate,
    page,
    limit,
  };
}

function compareClasses(a, b, sort, order) {
  const direction = order === 'desc' ? -1 : 1;
  let cmp = 0;

  if (sort === 'durationMin' || sort === 'capacity') {
    cmp = a[sort] - b[sort];
  } else if (sort === 'startsAt' || sort === 'createdAt') {
    cmp = Date.parse(a[sort]) - Date.parse(b[sort]);
  } else {
    cmp = String(a[sort]).localeCompare(String(b[sort]), undefined, { sensitivity: 'base' });
  }

  if (cmp === 0) {
    return a.id.localeCompare(b.id) * direction;
  }
  return cmp * direction;
}

function getTimeWindow(item) {
  const startMs = Date.parse(item.startsAt);
  const endMs = startMs + Number(item.durationMin) * 60_000;
  return { startMs, endMs };
}

function assertFutureStartTime(startsAt, nowMs = Date.now()) {
  const startMs = Date.parse(startsAt);
  if (Number.isNaN(startMs) || startMs <= nowMs) {
    throw createDomainError(
      'VALIDATION_ERROR',
      'Start date and time must be in the future.',
      { startsAt: 'Start date and time must be in the future.' }
    );
  }
}

function assertNoStudioScheduleConflict(existingItems, candidate, ignoreId = null) {
  const candidateWindow = getTimeWindow(candidate);

  const conflict = existingItems.find((item) => {
    if (ignoreId && item.id === ignoreId) {
      return false;
    }
    if (item.type !== candidate.type) {
      return false;
    }
    const existingWindow = getTimeWindow(item);
    return candidateWindow.startMs < existingWindow.endMs && existingWindow.startMs < candidateWindow.endMs;
  });

  if (conflict) {
    const message = `Schedule conflict: another ${candidate.type} class ("${conflict.title}" at ${conflict.startsAt}) overlaps this time slot.`;
    throw createDomainError('CONFLICT', message, { startsAt: message });
  }
}

export async function listClasses(query = {}, options = {}) {
  const { filePath, paginate = false, defaultLimit = DEFAULT_PAGE_LIMIT } = options;
  const parsed = parseListQuery(query, { paginate, defaultLimit });

  let items = await classesRepository.findAll(filePath);

  if (parsed.q) {
    const needle = parsed.q.toLowerCase();
    items = items.filter((item) =>
      [item.title, item.type, item.level].some((val) => String(val).toLowerCase().includes(needle))
    );
  }

  if (parsed.type) {
    items = items.filter((item) => item.type === parsed.type);
  }

  items.sort((a, b) => compareClasses(a, b, parsed.sort, parsed.order));

  const total = items.length;
  let pagination = null;

  if (parsed.shouldPaginate) {
    const totalPages = Math.max(1, Math.ceil(total / parsed.limit));
    const currentPage = Math.min(parsed.page, totalPages);
    const startIndex = (currentPage - 1) * parsed.limit;
    items = items.slice(startIndex, startIndex + parsed.limit);
    pagination = {
      page: currentPage,
      limit: parsed.limit,
      total,
      totalPages,
      hasPrev: currentPage > 1,
      hasNext: currentPage < totalPages,
    };
  }

  return {
    items,
    total,
    filters: {
      q: parsed.q,
      type: parsed.type,
      sort: parsed.sort,
      order: parsed.order,
    },
    pagination,
  };
}

export async function getClassById(id, options = {}) {
  const item = await classesRepository.findById(id, options.filePath);
  if (!item) {
    throw createDomainError('NOT_FOUND', `Fitness class "${id}" was not found.`);
  }
  return item;
}

export async function createClass(data, options = {}) {
  const { filePath, nowMs = Date.now() } = options;
  assertFutureStartTime(data.startsAt, nowMs);

  const existingItems = await classesRepository.findAll(filePath);
  assertNoStudioScheduleConflict(existingItems, data);

  return classesRepository.create(
    {
      title: data.title,
      type: data.type,
      startsAt: data.startsAt,
      durationMin: data.durationMin,
      capacity: data.capacity,
      level: data.level,
    },
    filePath
  );
}

export async function updateClass(id, data, options = {}) {
  const { filePath, nowMs = Date.now() } = options;
  const existing = await classesRepository.findById(id, filePath);
  if (!existing) {
    throw createDomainError('NOT_FOUND', `Fitness class "${id}" was not found.`);
  }

  assertFutureStartTime(data.startsAt, nowMs);

  const existingItems = await classesRepository.findAll(filePath);
  assertNoStudioScheduleConflict(existingItems, data, id);

  return classesRepository.update(
    id,
    {
      title: data.title,
      type: data.type,
      startsAt: data.startsAt,
      durationMin: data.durationMin,
      capacity: data.capacity,
      level: data.level,
    },
    filePath
  );
}

export async function deleteClass(id, options = {}) {
  const removed = await classesRepository.remove(id, options.filePath);
  if (!removed) {
    throw createDomainError('NOT_FOUND', `Fitness class "${id}" was not found.`);
  }
  return true;
}
