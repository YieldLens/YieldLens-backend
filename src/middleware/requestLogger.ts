import { Request, Response } from 'express';
import morgan from 'morgan';

function pathname(req: Request): string {
  // Keep query parameters and URL credentials out of access logs.
  try {
    return new URL(req.originalUrl, 'http://localhost').pathname;
  } catch {
    return '[invalid-path]';
  }
}

export function requestLogger(nodeEnv: string, stream?: morgan.StreamOptions) {
  return morgan<Request, Response>((tokens, req, res) =>
    `[INFO] ${tokens.method(req, res)} ${pathname(req)} ${tokens.status(req, res)} - ${tokens['response-time'](req, res, '1')}ms`,
  {
    stream,
    skip: (req, res) => nodeEnv === 'production'
      && /^(\/api)?\/health\/?$/i.test(pathname(req))
      && (req.method === 'GET' || req.method === 'HEAD')
      && res.statusCode < 400,
  });
}
