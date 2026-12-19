import { Router } from 'express';
import * as classesController from '../controllers/classes.controller.js';
import * as calculatorController from '../controllers/calculator.controller.js';
import { loadClass } from '../middlewares/load-class.js';

const router = Router();

router.get('/classes', classesController.list);
router.get('/classes/:id', loadClass, classesController.show);
router.get('/calculate', calculatorController.calculate);

export default router;
