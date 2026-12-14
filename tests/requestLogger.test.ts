import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { requestLogger } from '../src/middleware/requestLogger';
import { AppError, errorHandler, notFoundHandler } from '../src/middleware/errorHandler';

function setup(environment = 'production') {
  const write = vi.fn();
  const app = express();
  app.use(requestLogger(environment, { write }));
  app.use(express.json());
  const pools = express.Router();
  pools.get('/:id', (_req, res) => res.json({ data: { id: 'xlm-usdc' } }));
  app.use('/api/pools', pools);
  app.post('/api/pools', (_req, res) => res.status(201).json({ created: true }));
  app.get(['/health', '/api/health'], (_req, res) => res.json({ status: 'ok' }));
  app.get('/error', (_req, _res, next) => next(new AppError('Unavailable', 503)));
  app.get('/api/health/details', (_req, res) => res.json({ details: true }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return { app, write };
}

afterEach(() => vi.restoreAllMocks());

describe('HTTP request logging', () => {
  it('logs one completed GET with method, original mounted path, status and milliseconds', async () => {
    const { app, write } = setup();
    const res = await request(app).get('/api/pools/xlm-usdc');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { id: 'xlm-usdc' } });
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(expect.stringMatching(/^\[INFO\] GET \/api\/pools\/xlm-usdc 200 - \d+\.\dms\n$/));
  });

  it('logs POST and its final status without headers, cookies, body or query secrets', async () => {
    const { app, write } = setup();
    const res = await request(app).post('/api/pools?token=query-secret')
      .set('Authorization', 'Bearer header-secret').set('Cookie', 'session=cookie-secret')
      .send({ privateKey: 'body-secret' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ created: true });
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(expect.stringMatching(/^\[INFO\] POST \/api\/pools 201 - \d+\.\dms\n$/));
  });

  it('logs 404 responses and preserves the error response', async () => {
    const { app, write } = setup();
    const res = await request(app).get('/missing');
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ message: 'Route not found', status: 404, timestamp: expect.any(String) });
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0][0]).toMatch(/^\[INFO\] GET \/missing 404 - \d+\.\dms\n$/);
  });

  it('logs errors after the error handler sets the response status', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app, write } = setup();
    const res = await request(app).get('/error');
    expect(res.status).toBe(503);
    expect(res.body.error).toEqual({ message: 'Unavailable', status: 503, timestamp: expect.any(String) });
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0][0]).toMatch(/^\[INFO\] GET \/error 503 - \d+\.\dms\n$/);
  });

  it('captures JSON parser errors because logging precedes body parsing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app, write } = setup();
    const res = await request(app).post('/api/pools').set('Content-Type', 'application/json').send('{');
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0][0]).toContain(`POST /api/pools ${res.status} - `);
  });

  it.each(['/api/health', '/api/health/?token=secret', '/health', '/health/?token=secret', '/API/HEALTH'])
    ('suppresses successful production health polling at %s', async (path) => {
      const { app, write } = setup();
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok' });
      expect(write).not.toHaveBeenCalled();
    });

  it('suppresses HEAD health polling', async () => {
    const { app, write } = setup();
    expect((await request(app).head('/health')).status).toBe(200);
    expect(write).not.toHaveBeenCalled();
  });

  it.each(['/api/health/details', '/api/healthcheck', '/healthiness'])
    ('keeps non-health endpoint %s visible', async (path) => {
      const { app, write } = setup();
      await request(app).get(path);
      expect(write).toHaveBeenCalledTimes(1);
    });

  it('keeps failed health requests visible', async () => {
    const write = vi.fn();
    const app = express();
    app.use(requestLogger('production', { write }));
    app.get('/api/health', (_req, res) => res.status(503).json({ status: 'unavailable' }));
    expect((await request(app).get('/api/health')).status).toBe(503);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('logs unsupported methods on health endpoints', async () => {
    const { app, write } = setup();
    expect((await request(app).post('/api/health')).status).toBe(404);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('logs health requests in development', async () => {
    const { app, write } = setup('development');
    await request(app).get('/health');
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('writes to stdout by default for container collectors', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const app = express();
    app.use(requestLogger('production'));
    app.get('/', (_req, res) => res.json({ ok: true }));
    await request(app).get('/');
    expect(write).toHaveBeenCalledWith(expect.stringMatching(/^\[INFO\] GET \/ 200 - \d+\.\dms\n$/));
  });
});
