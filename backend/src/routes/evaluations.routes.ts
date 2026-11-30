import { Router } from 'express';
import * as evaluations from '../controllers/evaluation.controller';
import { authenticate } from '../middleware/auth';
import { attachmentUpload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.get('/', evaluations.list);
router.get('/summary', evaluations.summary);
router.get('/:id', evaluations.get);
router.put('/:id/scores', evaluations.saveScores);
router.post('/:id/submit', evaluations.submit);
router.post('/:id/approve', evaluations.approve);
router.post('/:id/return', evaluations.returnForRevision);
router.get('/:id/export', evaluations.exportCsv);
router.post('/:id/attachments', attachmentUpload, evaluations.addAttachment);
router.get('/:id/attachments/:attachmentId', evaluations.downloadAttachment);
router.delete('/:id/attachments/:attachmentId', evaluations.removeAttachment);

export default router;
