import { Request, Response } from 'express';
import { auditAs } from '../middleware/audit';
import {
  scheduleInputSchema,
  sectionExportSchema,
  sectionInputSchema,
  sectionListSchema,
} from '../schemas/section.schema';
import { scheduleService, sectionService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { currentUser, idParam } from '../utils/request';
import { sendFile, sendSuccess } from '../utils/response';
import { parse } from '../utils/validation';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, sort, ...filter } = parse(sectionListSchema, req.query);
  sendSuccess(
    res,
    await sectionService.list(filter, sort, { page, limit }),
    'Sections fetched successfully.',
  );
});

export const exportCsv = asyncHandler(async (req: Request, res: Response) => {
  const { sort, lang, ...filter } = parse(sectionExportSchema, req.query);
  const body = await sectionService.exportCsv(filter, sort, lang);
  sendFile(res, { body, contentType: 'text/csv; charset=utf-8', fileName: 'mula-sections.csv' });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, await sectionService.get(idParam(req)), 'Section fetched successfully.');
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = parse(sectionInputSchema, req.body);
  const section = await sectionService.create(currentUser(req), input);
  auditAs(res, { action: 'CREATE', event: 'section.created', details: { sectionId: section.id } });
  sendSuccess(res, section, 'Section created successfully.', 201);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const input = parse(sectionInputSchema, req.body);
  const section = await sectionService.update(currentUser(req), id, input);
  auditAs(res, { action: 'UPDATE', event: 'section.updated', details: { sectionId: id } });
  sendSuccess(res, section, 'Section updated successfully.');
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  await sectionService.remove(currentUser(req), id);
  auditAs(res, { action: 'DELETE', event: 'section.deleted', details: { sectionId: id } });
  sendSuccess(res, null, 'Section deleted successfully.');
});

export const assignSchedule = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const input = parse(scheduleInputSchema, req.body);
  const section = await scheduleService.assign(currentUser(req), id, input);
  auditAs(res, {
    action: 'UPDATE',
    event: 'section.scheduled',
    details: { sectionId: id, dayOfWeek: input.dayOfWeek },
  });
  sendSuccess(res, section, 'Timetable updated successfully.');
});

export const clearSchedule = asyncHandler(async (req: Request, res: Response) => {
  const id = idParam(req);
  const section = await scheduleService.clear(currentUser(req), id);
  auditAs(res, { action: 'UPDATE', event: 'section.unscheduled', details: { sectionId: id } });
  sendSuccess(res, section, 'Section removed from the timetable.');
});
