import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { PostgresError } from '../types/database.types';
import { ErrorCode, HandledError } from '../types/error.types';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

// The field lets a form mark the input that clashed instead of showing a general error
const UNIQUE_MESSAGES: Array<[prefix: string, message: string, field?: string]> = [
  ['users_username', 'Username already exists', 'username'],
  ['users_teacher_id', 'That instructor already has an account'],
  ['sections_term_subject_class_group', 'This class group already exists for the subject in this term'],
  ['subjects_code_th', 'Another subject already uses this Thai code', 'codeTh'],
  ['subjects_code_en', 'Another subject already uses this English code', 'codeEn'],
  ['subject_groups_code', 'Another subject group already uses this code', 'code'],
  ['curricula_code', 'Another curriculum already uses this code', 'code'],
  ['branches_code', 'Another branch already uses this code', 'code'],
  ['classrooms_code', 'Another classroom already uses this code', 'code'],
  ['teachers_code', 'Another instructor already uses this code', 'code'],
  ['terms_year_semester', 'This semester of the academic year already exists', 'semester'],
  ['terms_single_current', 'Another term was made the current one at the same time, please try again'],
];

export function fromPostgres(err: PostgresError): HandledError | null {
  switch (err.code) {
    case '23505': {
      const [, message, field] = UNIQUE_MESSAGES.find(([prefix]) => err.constraint?.startsWith(prefix)) ?? [];
      return {
        statusCode: 409,
        code: 'conflict',
        message: message ?? 'A record with that value already exists',
        ...(field ? { details: { field } } : {}),
      };
    }
    case '23P01':
      return {
        statusCode: 409,
        code: 'schedule_conflict',
        message: err.constraint?.includes('classroom')
          ? 'The classroom is already booked at that time'
          : 'The instructor already teaches at that time',
      };
    case '23503':
      return err.detail?.includes('is still referenced')
        ? {
            statusCode: 409,
            code: 'conflict',
            message: 'This record is used elsewhere and cannot be deleted',
          }
        : { statusCode: 400, code: 'invalid_request', message: 'A referenced record does not exist' };
    case '23514':
      return { statusCode: 400, code: 'invalid_request', message: 'A value is not allowed here' };
    case '22001':
      return { statusCode: 400, code: 'invalid_request', message: 'A value is too long' };
    case '22003':
      return { statusCode: 400, code: 'invalid_request', message: 'A number is out of range' };
    case '22P02':
    case '22007':
    case '22008':
      return { statusCode: 400, code: 'invalid_request', message: 'A value has an invalid format' };
    case '40001':
    case '40P01':
      return {
        statusCode: 409,
        code: 'conflict',
        message: 'The request collided with another one, please try again',
      };
    default:
      return null;
  }
}

function fromMulter(err: unknown): HandledError | null {
  if (!(err instanceof MulterError)) return null;
  if (err.code === 'LIMIT_FILE_SIZE') {
    return { statusCode: 413, code: 'payload_too_large', message: 'The file is too large' };
  }
  return { statusCode: 400, code: 'invalid_request', message: 'Send exactly one file in the "file" field' };
}

export const notFoundMiddleware = (req: Request, res: Response): void => {
  sendError(res, 404, `Route ${req.method} ${req.path} not found`, 'not_found');
};

// Unexpected errors (database failures, bugs) are logged server-side and never echoed to the client,
// so stack traces, SQL and internal paths don't leak
export const errorMiddleware = (err: Error, req: Request, res: Response, _next: NextFunction): void => {
  const known = err as AppError & { status?: number; type?: string };
  const handled = fromPostgres(err as PostgresError) ?? fromMulter(err);
  const statusCode = handled?.statusCode ?? known.statusCode ?? known.status ?? 500;

  if (res.headersSent) {
    req.log.error({ err }, 'request failed after the response had started');
    res.end();
    return;
  }

  if (statusCode >= 500) {
    req.log.error({ err }, 'request failed');
    sendError(res, statusCode, 'Internal Server Error', 'internal_error');
    return;
  }

  if (handled) {
    sendError(res, handled.statusCode, handled.message, handled.code, handled.details);
    return;
  }

  const bodyParserMessage =
    known.type === 'entity.parse.failed'
      ? 'Request body must be valid JSON'
      : known.type === 'entity.too.large'
        ? 'Request body is too large'
        : null;

  sendError(
    res,
    statusCode,
    bodyParserMessage ?? (err.message || 'Request failed'),
    bodyParserMessage ? 'invalid_request' : ((known.code as ErrorCode | undefined) ?? 'bad_request'),
    err instanceof AppError ? err.details : undefined,
  );
};
