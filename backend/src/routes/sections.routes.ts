import { Router } from 'express';
import * as sections from '../controllers/section.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', sections.list);
router.get('/export', sections.exportCsv);
router.post('/', sections.create);
router.get('/:id', sections.get);
router.put('/:id', sections.update);
router.delete('/:id', sections.remove);
router.put('/:id/schedule', sections.assignSchedule);
router.delete('/:id/schedule', sections.clearSchedule);

export default router;
