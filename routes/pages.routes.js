import { Router } from 'express';
import * as classesController from '../controllers/classes.controller.js';

const router = Router();

router.get('/', classesController.renderHome);
router.get('/about', classesController.renderAbout);

export default router;
