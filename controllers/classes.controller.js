import * as classesService from '../services/classes.service.js';
import {
  CLASS_LEVELS,
  CLASS_TYPES,
  SORT_FIELDS,
  SORT_ORDERS,
} from '../services/classes.service.js';

const FLASH_MESSAGES = {
  created: 'Fitness class created successfully.',
  updated: 'Fitness class updated successfully.',
  deleted: 'Fitness class deleted successfully.',
};

function getFlashMessage(query) {
  if (!query || typeof query.msg !== 'string') {
    return null;
  }
  return FLASH_MESSAGES[query.msg] || null;
}

export function setCreateFormContext(req, res, next) {
  res.locals.formContext = {
    view: 'classes/form',
    title: 'New Fitness Class',
    mode: 'create',
    action: '/classes',
    submitLabel: 'Create Class',
    cancelUrl: '/classes',
    types: CLASS_TYPES,
    levels: CLASS_LEVELS,
    item: null,
  };
  next();
}

export function setEditFormContext(req, res, next) {
  const item = req.item;
  res.locals.formContext = {
    view: 'classes/form',
    title: `Edit ${item.title}`,
    mode: 'edit',
    action: `/classes/${item.id}`,
    submitLabel: 'Save Changes',
    cancelUrl: `/classes/${item.id}`,
    types: CLASS_TYPES,
    levels: CLASS_LEVELS,
    item,
  };
  next();
}

export async function renderHome(req, res) {
  const summary = await classesService.listClasses(
    { sort: 'startsAt', order: 'asc' },
    { paginate: true, defaultLimit: 3 }
  );

  res.status(200).render('home', {
    title: 'Home',
    totalClasses: summary.total,
    upcomingClasses: summary.items,
    types: CLASS_TYPES,
  });
}

export function renderAbout(req, res) {
  res.status(200).render('about', {
    title: 'About',
    student: {
      name: 'Askhat Bekeshev',
      id: '250187',
      variant: 'Variant 3',
      domain: 'Gym and Fitness Class Booking',
      resource: 'FitnessClass',
    },
  });
}

export async function list(req, res) {
  const isApi = req.baseUrl === '/api';
  const result = await classesService.listClasses(req.query, { paginate: !isApi });

  if (isApi) {
    return res.status(200).json(result.items);
  }

  return res.status(200).render('classes/list', {
    title: 'Fitness Classes',
    items: result.items,
    total: result.total,
    filters: result.filters,
    pagination: result.pagination,
    types: CLASS_TYPES,
    sortFields: SORT_FIELDS,
    sortOrders: SORT_ORDERS,
    flashMessage: getFlashMessage(req.query),
  });
}

export function renderNewForm(req, res) {
  res.status(200).render('classes/form', {
    title: 'New Fitness Class',
    mode: 'create',
    action: '/classes',
    submitLabel: 'Create Class',
    cancelUrl: '/classes',
    types: CLASS_TYPES,
    levels: CLASS_LEVELS,
    item: null,
    values: {},
    errors: {},
    formError: null,
  });
}

export async function create(req, res) {
  const created = await classesService.createClass(req.validated);
  res.redirect(303, `/classes/${created.id}?msg=created`);
}

export function show(req, res) {
  const item = req.item;

  if (req.baseUrl === '/api') {
    return res.status(200).json(item);
  }

  return res.status(200).render('classes/show', {
    title: item.title,
    item,
    flashMessage: getFlashMessage(req.query),
  });
}

export function renderEditForm(req, res) {
  const item = req.item;

  res.status(200).render('classes/form', {
    title: `Edit ${item.title}`,
    mode: 'edit',
    action: `/classes/${item.id}`,
    submitLabel: 'Save Changes',
    cancelUrl: `/classes/${item.id}`,
    types: CLASS_TYPES,
    levels: CLASS_LEVELS,
    item,
    values: item,
    errors: {},
    formError: null,
  });
}

export async function update(req, res) {
  const updated = await classesService.updateClass(req.item.id, req.validated);
  res.redirect(303, `/classes/${updated.id}?msg=updated`);
}

export async function remove(req, res) {
  await classesService.deleteClass(req.item.id);
  res.redirect(303, '/classes?msg=deleted');
}
