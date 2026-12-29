import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

export const authenticate: RequestHandler = (request, response, next) => {
  const authorization = request.header('authorization');
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : undefined;
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) {
    return response.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return response.status(401).json({
        success: false,
        message: 'Invalid authentication token',
      });
    }

    request.authUserId = payload.sub;
    return next();
  } catch {
    return response.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }
};
