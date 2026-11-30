import { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { sendError } from '../utils/response';

const WINDOW_MS = 15 * 60 * 1000;

const passThrough: RequestHandler = (_req, _res, next) => next();

const limiter = (limit: number, message: string, skipSuccessfulRequests = false): RequestHandler =>
  config.isTest
    ? passThrough
    : rateLimit({
        windowMs: WINDOW_MS,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests,
        handler: (_req, res) => sendError(res, 429, message, 'rate_limited'),
      });

// Only failed attempts count, so a visitor who opens many tabs (each one a demo sign-in) is never
// locked out while password guessing still is
export const authLimiter = limiter(
  config.authRateLimit,
  'Too many attempts. Please wait a moment and try again.',
  true,
);

export const apiLimiter = limiter(
  config.apiRateLimit,
  'Too many requests. Please wait a moment and try again.',
);
