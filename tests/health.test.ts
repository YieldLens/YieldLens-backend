import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';

describe('Health and RPC Failover Endpoints', () => {
  it('GET /api/health should return ok with RPC and event ingester status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.rpc).toBeDefined();
    expect(res.body.rpc.activeUrl).toBeDefined();
    expect(res.body.rpc.nodes.length).toBeGreaterThan(0);
    expect(res.body.eventIngester).toBeDefined();
    expect(res.body.cache).toBeDefined();
  });

  it('GET /health top-level endpoint should also resolve', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
