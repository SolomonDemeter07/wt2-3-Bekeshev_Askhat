import { findById } from '../models/classes.repository.js';

export function createLoadClass(findByIdFn = findById) {
  return async function loadClassMiddleware(req, res, next) {
    const { id } = req.params;
    const item = await findByIdFn(id);

    if (!item) {
      const err = new Error(`Fitness class "${id}" was not found.`);
      err.status = 404;
      err.error = 'NotFound';
      return next(err);
    }

    req.item = item;
    res.locals.item = item;
    return next();
  };
}

export const loadClass = createLoadClass();
