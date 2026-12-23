import { Router } from 'express';
import * as calculatorController from '../controllers/calculator.controller.js';

const router = Router();

router.get('/', calculatorController.calculate);

export default router;
