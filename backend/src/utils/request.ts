import { Request } from 'express';
import { AuditSource } from '../types/auditLog.types';
import { PublicUser } from '../types/user.types';
import { AppError } from './errors';

// Every protected route runs behind `authenticate`; the account it loaded is the only source of
// "who is asking", so a body or query value can never stand in for it
export function currentUser(req: Request): PublicUser {
  if (!req.currentUser) throw new AppError('Access denied. No token provided.', 401, 'no_token');
  return req.currentUser;
}

export function requestSource(req: Request): AuditSource {
  return {
    method: req.method,
    path: req.originalUrl.split('?')[0],
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}

export function idParam(req: Request, name = 'id'): number {
  const raw = (req.params as Record<string, string | undefined>)[name];
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    throw new AppError(`${name} must be a whole number greater than 0`, 400, 'invalid_request');
  }
  return id;
}
