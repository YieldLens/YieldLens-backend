import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { openApiSpec } from '../src/routes/docs';
import { cache } from '../src/services/cache';

// Check the schema vocabulary used by our pool docs without adding a validation dependency.
function matches(value: any, schema: any): void {
  if (schema.$ref) {
    const name = schema.$ref.split('/').pop() as keyof typeof openApiSpec.components.schemas;
    expect(openApiSpec.components.schemas[name]).toBeDefined();
    return matches(value, openApiSpec.components.schemas[name]);
  }
  if (schema.allOf) schema.allOf.forEach((part: any) => matches(value, part));
  if (schema.const !== undefined) expect(value).toBe(schema.const);
  if (schema.type === 'object') {
    expect(value).toBeTypeOf('object');
    for (const key of schema.required) expect(value).toHaveProperty(key);
    for (const [key, child] of Object.entries(schema.properties)) matches(value[key], child);
  } else if (schema.type === 'array') {
    expect(Array.isArray(value)).toBe(true);
    value.forEach((item: any) => matches(item, schema.items));
  } else if (schema.type === 'integer') {
    expect(Number.isInteger(value)).toBe(true);
  } else if (schema.type) expect(typeof value).toBe(schema.type);
  if (schema.format === 'date-time') expect(new Date(value).toISOString()).toBe(value);
}

describe('Pool OpenAPI documentation', () => {
  afterEach(() => vi.useRealTimers());

  it('serves the specification and existing Swagger UI', async () => {
    const spec = await request(app).get('/api/docs/openapi.json');
    expect(spec.status).toBe(200);
    expect(spec.body).toEqual(JSON.parse(JSON.stringify(openApiSpec)));
    expect(spec.body.openapi).toBe('3.1.0');
    const ui = await request(app).get('/api/docs/');
    expect(ui.status).toBe(200);
    expect(ui.text).toContain("url: '/api/docs/openapi.json'");
  });

  it('documents exactly the three pool GET routes and supported parameters', () => {
    const paths = Object.entries(openApiSpec.paths).filter(([path]) => path.startsWith('/api/pools'));
    expect(paths.map(([path]) => path)).toEqual(['/api/pools', '/api/pools/{id}', '/api/pools/{id}/history']);
    for (const [path, definition] of paths) {
      expect(Object.keys(definition)).toEqual(['get']);
      const operation = definition.get as any;
      const parameters = operation.parameters || [];
      expect(parameters.map((p: any) => `${p.in}:${p.name}`)).toEqual(
        path.endsWith('/history') ? ['path:id', 'query:interval'] : path.includes('{id}') ? ['path:id'] : [],
      );
      parameters.forEach((p: any) => expect(p.schema.type).toBe('string'));
      if (path.includes('{id}')) expect(parameters[0].required).toBe(true);
      if (path.endsWith('/history')) {
        expect(parameters[1].schema.default).toBe('24h');
        expect(parameters[1].schema.enum).toBeUndefined();
      }
    }
  });

  it('validates documented examples and real success/error envelopes against schemas', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-04T12:00:00.000Z'));
    await cache.clear();
    for (const [path, definition] of Object.entries(openApiSpec.paths)) {
      if (!path.startsWith('/api/pools')) continue;
      const responses = definition.get.responses as any;
      for (const [status, response] of Object.entries(responses) as [string, any][]) {
        const { schema, example } = response.content['application/json'];
        matches(example, schema);
        const url = path.replace('{id}', status === '404' ? 'unknown' : 'xlm-usdc');
        const result = await request(app).get(url + (path.endsWith('/history') ? '?interval=7d' : ''));
        expect(result.status).toBe(Number(status));
        matches(result.body, schema);
        expect(result.body).toEqual(example);
      }
    }
  });

  it.each([
    ['', '24h', 30, 86400000], ['1h', '1h', 24, 3600000],
    ['24h', '24h', 30, 86400000], ['7d', '7d', 12, 604800000],
    ['other', 'other', 30, 86400000],
  ])('matches documented interval behavior for %s', async (input, interval, count, spacing) => {
    const { body } = await request(app).get(`/api/pools/xlm-usdc/history?interval=${input}`);
    expect(body.interval).toBe(interval);
    expect(body.count).toBe(count);
    expect(body.data).toHaveLength(count as number);
    expect(Date.parse(body.data[1].timestamp) - Date.parse(body.data[0].timestamp)).toBe(spacing);
  });
});
