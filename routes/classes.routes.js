import { Router } from 'express';
import * as classesController from '../controllers/classes.controller.js';
import { validate } from '../middlewares/validate.js';
import { loadClass } from '../middlewares/load-class.js';
import { CLASS_SCHEMA } from '../services/classes.service.js';

const router = Router();

router.get('/', classesController.list);
router.get('/new', classesController.renderNewForm);
router.post('/', classesController.setCreateFormContext, validate(CLASS_SCHEMA), classesController.create);

router.get('/:id', loadClass, classesController.show);
router.get('/:id/edit', loadClass, classesController.renderEditForm);
router.post(
  '/:id',
  loadClass,
  classesController.setEditFormContext,
  validate(CLASS_SCHEMA),
  classesController.update
);
router.post('/:id/delete', loadClass, classesController.remove);

export default router;
