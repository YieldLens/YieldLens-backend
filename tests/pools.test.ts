import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { cache } from '../src/services/cache';

describe('Pools and Historical APY API', () => {
  beforeEach(async () => {
    await cache.clear();
  });

  it('GET /api/pools should return pools and populate cache', async () => {
    const res1 = await request(app).get('/api/pools');
    expect(res1.status).toBe(200);
    expect(res1.body.cached).toBe(false);
    expect(res1.body.data.length).toBeGreaterThan(0);

    // Second call should hit the cache per YL-B06
    const res2 = await request(app).get('/api/pools');
    expect(res2.status).toBe(200);
    expect(res2.body.cached).toBe(true);
  });

  it('GET /api/pools/:id should return pool details with EMA metrics', async () => {
    const res = await request(app).get('/api/pools/xlm-usdc');
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('XLM / USDC');
    expect(res.body.data.emaMetrics).toBeDefined();
    expect(res.body.data.emaMetrics.currentApy).toBeDefined();
  });

  it('GET /api/pools/:id should return 404 for unknown pool', async () => {
    const res = await request(app).get('/api/pools/unknown-pool');
    expect(res.status).toBe(404);
  });

  it('GET /api/pools/:id/history should return time-series datapoints', async () => {
    const res = await request(app).get('/api/pools/xlm-usdc/history?interval=24h');
    expect(res.status).toBe(200);
    expect(res.body.poolId).toBe('xlm-usdc');
    expect(res.body.interval).toBe('24h');
    expect(res.body.data.length).toBe(30);
    expect(res.body.data[0].timestamp).toBeDefined();
    expect(res.body.data[0].apy).toBeDefined();
  });
});
