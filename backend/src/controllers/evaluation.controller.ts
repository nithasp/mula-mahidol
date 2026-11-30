import { Request, Response } from 'express';
import { auditAs } from '../middleware/audit';
import { uploadedFile } from '../middleware/upload';
import { langSchema } from '../schemas/common.schema';
import {
  evaluationFilterSchema,
  evaluationListSchema,
  reviewSchema,
  scoreSaveSchema,
} from '../schemas/evaluation.schema';
import { evaluationService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { currentUser, idParam } from '../utils/request';
import { sendFile, sendSuccess } from '../utils/response';
import { parse } from '../utils/validation';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, ...filter } = parse(evaluationListSchema, req.query);
  sendSuccess(
    res,
    await evaluationService.list(currentUser(req), filter, { page, limit }),
    'Evaluations fetched successfully.',
  );
});

export const summary = asyncHandler(async (req: Request, res: Response) => {
  const filter = parse(evaluationFilterSchema, req.query);
  sendSuccess(
    res,
    await evaluationService.summary(currentUser(req), filter),
    'Summary fetched successfully.',
  );
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(
    res,
    await evaluationService.detail(currentUser(req), idParam(req)),
    'Evaluation fetched successfully.',
  );
});

export const saveScores = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const input = parse(scoreSaveSchema, req.body);
  const detail = await evaluationService.saveScores(currentUser(req), id, input);
  auditAs(res, {
    action: 'UPDATE',
    event: 'evaluation.scores_saved',
    details: { evaluationId: id, rows: input.scores.length },
  });
  sendSuccess(res, detail, 'Scores saved.');
});

export const submit = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const detail = await evaluationService.submit(currentUser(req), id);
  auditAs(res, { action: 'UPDATE', event: 'evaluation.submitted', details: { evaluationId: id } });
  sendSuccess(res, detail, 'Grades submitted for approval.');
});

export const approve = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const { comment } = parse(reviewSchema, req.body ?? {});
  const detail = await evaluationService.review(currentUser(req), id, 'approved', comment ?? null);
  auditAs(res, { action: 'UPDATE', event: 'evaluation.approved', details: { evaluationId: id } });
  sendSuccess(res, detail, 'Grades approved.');
});

export const returnForRevision = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const { comment } = parse(reviewSchema, req.body ?? {});
  const detail = await evaluationService.review(currentUser(req), id, 'returned', comment ?? null);
  auditAs(res, { action: 'UPDATE', event: 'evaluation.returned', details: { evaluationId: id } });
  sendSuccess(res, detail, 'Grades returned for revision.');
});

export const exportCsv = asyncHandler(async (req: Request, res: Response) => {
  const { lang } = parse(langSchema, req.query);
  const file = await evaluationService.exportCsv(currentUser(req), idParam(req), lang);
  sendFile(res, { body: file.body, contentType: 'text/csv; charset=utf-8', fileName: file.fileName });
});

export const addAttachment = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const attachment = await evaluationService.addAttachment(currentUser(req), id, uploadedFile(req));
  auditAs(res, {
    action: 'CREATE',
    event: 'evaluation.file_added',
    details: { evaluationId: id, fileId: attachment.id },
  });
  sendSuccess(res, attachment, 'File attached.', 201);
});

export const downloadAttachment = asyncHandler(async (req: Request, res: Response) => {
  const file = await evaluationService.attachmentFile(
    currentUser(req),
    idParam(req),
    idParam(req, 'attachmentId'),
  );
  sendFile(res, file);
});

export const removeAttachment = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const attachmentId = idParam(req, 'attachmentId');
  await evaluationService.removeAttachment(currentUser(req), id, attachmentId);
  auditAs(res, {
    action: 'DELETE',
    event: 'evaluation.file_removed',
    details: { evaluationId: id, fileId: attachmentId },
  });
  sendSuccess(res, null, 'File removed.');
});
