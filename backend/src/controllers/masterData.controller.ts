import { Request, Response } from 'express';
import { auditAs } from '../middleware/audit';
import {
  MASTER_DATA_INPUT_SCHEMAS,
  masterDataKindSchema,
  masterDataListSchema,
} from '../schemas/masterData.schema';
import { masterDataService } from '../services';
import { MasterDataKind } from '../types/masterData.types';
import { asyncHandler } from '../utils/asyncHandler';
import { notFound } from '../utils/errors';
import { currentUser, idParam } from '../utils/request';
import { sendSuccess } from '../utils/response';
import { parse } from '../utils/validation';

// An unknown kind is a path that does not exist, so it answers 404 like any other unknown route
function kindParam(req: Request): MasterDataKind {
  const result = masterDataKindSchema.safeParse((req.params as Record<string, string | undefined>)['kind']);
  if (!result.success) throw notFound('Master data type');
  return result.data;
}

export const list = asyncHandler(async (req: Request, res: Response) => {
  const kind = kindParam(req);
  const query = parse(masterDataListSchema, req.query);
  sendSuccess(res, await masterDataService.list(kind, query), 'Master data fetched successfully.');
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const kind = kindParam(req);
  sendSuccess(res, await masterDataService.get(kind, idParam(req)), 'Master data fetched successfully.');
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const kind = kindParam(req);
  const input = parse(MASTER_DATA_INPUT_SCHEMAS[kind], req.body);
  const record = await masterDataService.create(currentUser(req), kind, input);
  auditAs(res, { action: 'CREATE', event: 'masterData.created', details: { kind, id: record.id } });
  sendSuccess(res, record, 'Record created successfully.', 201);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const kind = kindParam(req);
  const id = idParam(req);
  const input = parse(MASTER_DATA_INPUT_SCHEMAS[kind], req.body);
  const record = await masterDataService.update(currentUser(req), kind, id, input);
  auditAs(res, { action: 'UPDATE', event: 'masterData.updated', details: { kind, id } });
  sendSuccess(res, record, 'Record updated successfully.');
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const kind = kindParam(req);
  const id = idParam(req);
  await masterDataService.remove(currentUser(req), kind, id);
  auditAs(res, { action: 'DELETE', event: 'masterData.deleted', details: { kind, id } });
  sendSuccess(res, null, 'Record deleted successfully.');
});
