// Documentation for the existing mock-backed pool routes; no live indexer data is implied.
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const number = (description: string) => ({ type: 'number', description });
const object = (properties: Record<string, unknown>) => ({
  type: 'object', required: Object.keys(properties), properties,
});
const poolExample = {
  id: 'xlm-usdc', name: 'XLM / USDC', protocol: 'Soroswap',
  token0: 'XLM', token1: 'USDC', feeTierBps: 30,
  reserve0: 1540000, reserve1: 154000, tvl: 308000, volume24h: 84500,
  currentApy: 18.5, ema7dApy: 18.1, ema30dApy: 17.8,
};
const timestamp = '2026-12-04T12:00:00.000Z';
const listExample = { data: [poolExample, {
  id: 'xlm-aqua', name: 'XLM / AQUA', protocol: 'Aquarius',
  token0: 'XLM', token1: 'AQUA', feeTierBps: 30,
  reserve0: 2100000, reserve1: 42000000, tvl: 420000, volume24h: 125000,
  currentApy: 26.4, ema7dApy: 25.8, ema30dApy: 24.9,
}, {
  id: 'usdc-eurc', name: 'USDC / EURC', protocol: 'Phoenix Hub',
  token0: 'USDC', token1: 'EURC', feeTierBps: 5,
  reserve0: 890000, reserve1: 820000, tvl: 1780000, volume24h: 310000,
  currentApy: 12.2, ema7dApy: 12.0, ema30dApy: 11.7,
}], cached: false, count: 3 };
const detailExample = { data: { ...poolExample, emaMetrics: {
  currentApy: 18.5, ema24h: 16.98, ema7d: 17.94, ema30d: 16.85,
  calculatedAt: timestamp,
} } };
const historyExample = {
  poolId: 'xlm-usdc', interval: '7d',
  data: Array.from({ length: 12 }, (_, index) => {
    const i = 11 - index;
    return {
      timestamp: new Date(Date.parse(timestamp) - i * 604800000).toISOString(),
      apy: Number(Math.max(1, 18.5 + Math.sin(i) * 1.5).toFixed(2)),
      volume: Math.round(84500 * (0.8 + Math.cos(i) * 0.3)), tvl: 308000,
    };
  }),
  count: 12,
};
const json = (schema: unknown, example: unknown) => ({
  'application/json': { schema, example },
});
const notFound = {
  description: 'No mock pool matches the supplied id.',
  content: json(ref('PoolNotFound'), { error: { message: 'Pool not found', status: 404 } }),
};
const idParameter = {
  name: 'id', in: 'path', required: true,
  description: 'Pool identifier returned by GET /api/pools (not a contract address). Matching is case-sensitive.',
  schema: { type: 'string' }, example: 'xlm-usdc',
};

export const poolSchemas = {
  PoolSummary: object({
    id: { type: 'string', description: 'Pool identifier used in detail and history URLs.' },
    name: { type: 'string', description: 'Display name of the token pair.' },
    protocol: { type: 'string', description: 'Protocol providing the pool.' },
    token0: { type: 'string', description: 'First token symbol.' },
    token1: { type: 'string', description: 'Second token symbol.' },
    feeTierBps: { type: 'integer', description: 'Swap fee in basis points; 30 means 0.30%.' },
    reserve0: number('Reserve quantity in token0 units.'),
    reserve1: number('Reserve quantity in token1 units.'),
    tvl: number('Total value locked, as supplied by the mock dataset; no currency metadata is returned.'),
    volume24h: number('24-hour trading volume from the mock dataset; no currency metadata is returned.'),
    currentApy: number('Current annual percentage yield in percentage points; 18.5 means 18.5%.'),
    ema7dApy: number('Mock 7-day EMA APY in percentage points.'),
    ema30dApy: number('Mock 30-day EMA APY in percentage points.'),
  }),
  PoolList: object({
    data: { type: 'array', items: ref('PoolSummary') },
    cached: { type: 'boolean', description: 'True when served from the 15-second in-memory cache.' },
    count: { type: 'integer', description: 'Number of pools in data.' },
  }),
  PoolDetail: object({ data: {
    allOf: [ref('PoolSummary'), object({ emaMetrics: ref('PoolEmaMetrics') })],
  } }),
  PoolEmaMetrics: object({
    currentApy: number('Last APY in the simulated seven-value series, in percentage points.'),
    ema24h: number('EMA using smoothing period 24 on the simulated series, in percentage points.'),
    ema7d: number('EMA using smoothing period 7 on the simulated series, in percentage points.'),
    ema30d: number('EMA using smoothing period 30 on the simulated series, in percentage points.'),
    calculatedAt: { type: 'string', format: 'date-time', description: 'UTC time of this calculation.' },
  }),
  PoolHistory: object({
    poolId: { type: 'string' },
    interval: { type: 'string', description: 'Requested interval, echoed even for unrecognized strings.' },
    data: { type: 'array', items: ref('PoolHistoryPoint'), description: 'Simulated points ordered oldest to newest, ending at request time.' },
    count: { type: 'integer', description: 'Number of points in data.' },
  }),
  PoolHistoryPoint: object({
    timestamp: { type: 'string', format: 'date-time', description: 'UTC timestamp of the simulated point.' },
    apy: number('Simulated annual percentage yield in percentage points.'),
    volume: { type: 'integer', description: 'Synthetic volume derived from volume24h; not an interval aggregate.' },
    tvl: number('Pool mock TVL repeated unchanged at every point.'),
  }),
  PoolNotFound: object({ error: object({
    message: { type: 'string', const: 'Pool not found' },
    status: { type: 'integer', const: 404 },
  }) }),
};

export const poolPaths = {
  '/api/pools': { get: {
    summary: 'List pools with reserves, TVL, volume, and APY',
    description: 'Returns the complete mock pool dataset in a data envelope, cached in memory for 15 seconds. No filtering or pagination query parameters are supported.',
    responses: { '200': {
      description: 'All mock pool summaries and cache status.',
      content: json(ref('PoolList'), listExample),
    } },
  } },
  '/api/pools/{id}': { get: {
    summary: 'Get pool reserves and calculated EMA metrics',
    description: 'Returns a mock pool summary plus EMA metrics computed from a simulated seven-value APY series. Calculated metrics are separate from the fixed summary EMA values.',
    parameters: [idParameter],
    responses: {
      '200': { description: 'Pool summary with calculated EMA metrics.', content: json(ref('PoolDetail'), detailExample) },
      '404': notFound,
    },
  } },
  '/api/pools/{id}/history': { get: {
    summary: 'Get simulated pool APY, volume, and TVL history',
    description: 'Generates synthetic chart data, not recorded historical observations. 1h returns 24 hourly points; 24h (default) returns 30 daily points; 7d returns 12 weekly points. Unrecognized interval strings are echoed and use the daily fallback. No timeframe, limit, or offset parameters are supported.',
    parameters: [idParameter, {
      name: 'interval', in: 'query', required: false,
      description: 'Point spacing: 1h, 24h, or 7d. Omitted or empty values default to 24h. Other strings use 30 daily points and are echoed unchanged; the route does not reject them.',
      schema: { type: 'string', default: '24h' }, example: '7d',
    }],
    responses: {
      '200': { description: 'Simulated time series and point count.', content: json(ref('PoolHistory'), historyExample) },
      '404': notFound,
    },
  } },
};
