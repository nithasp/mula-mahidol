import { Router } from 'express';
import * as masterData from '../controllers/masterData.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/:kind', masterData.list);
router.post('/:kind', masterData.create);
router.get('/:kind/:id', masterData.get);
router.put('/:kind/:id', masterData.update);
router.delete('/:kind/:id', masterData.remove);

export default router;
