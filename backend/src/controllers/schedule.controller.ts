import { Request, Response } from 'express';
import { timetableFilterSchema } from '../schemas/section.schema';
import { scheduleService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';
import { parse } from '../utils/validation';

export const timetable = asyncHandler(async (req: Request, res: Response) => {
  const filter = parse(timetableFilterSchema, req.query);
  sendSuccess(res, await scheduleService.timetable(filter), 'Timetable fetched successfully.');
});
