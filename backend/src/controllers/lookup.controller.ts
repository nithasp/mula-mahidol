import { Request, Response } from 'express';
import { lookupService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const all = asyncHandler(async (_req: Request, res: Response) => {
  sendSuccess(res, await lookupService.all(), 'Lookups fetched successfully.');
});
