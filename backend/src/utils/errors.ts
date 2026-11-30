import { ErrorCode, ErrorDetails } from '../types/error.types';

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400,
    public code: ErrorCode = 'bad_request',
    public details?: ErrorDetails,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new AppError(`${what} not found`, 404, 'not_found');

export const forbidden = (message = 'You do not have permission to do this') =>
  new AppError(message, 403, 'forbidden');
