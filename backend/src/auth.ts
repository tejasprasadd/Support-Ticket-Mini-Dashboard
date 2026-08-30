import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import type { AuthRequest } from './types.js';

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication is required.' } });
  try {
    req.user = jwt.verify(token, config.jwtSecret) as { id: string; username: string };
    next();
  } catch {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Your session is invalid or expired.' } });
  }
}
