import { Router, Request, Response } from 'express';
import { cache } from '../services/cache';
import { emaCalculator } from '../services/emaCalculator';

export interface PoolSummary {
  id: string;
  name: string;
  protocol: string;
  token0: string;
  token1: string;
  feeTierBps: number;
  reserve0: number;
  reserve1: number;
  tvl: number;
  volume24h: number;
  currentApy: number;
  ema7dApy: number;
  ema30dApy: number;
}

const mockPools: PoolSummary[] = [
  {
    id: 'xlm-usdc',
    name: 'XLM / USDC',
    protocol: 'Soroswap',
    token0: 'XLM',
    token1: 'USDC',
    feeTierBps: 30,
    reserve0: 1540000,
    reserve1: 154000,
    tvl: 308000,
    volume24h: 84500,
    currentApy: 18.5,
    ema7dApy: 18.1,
    ema30dApy: 17.8,
  },
  {
    id: 'xlm-aqua',
    name: 'XLM / AQUA',
    protocol: 'Aquarius',
    token0: 'XLM',
    token1: 'AQUA',
    feeTierBps: 30,
    reserve0: 2100000,
    reserve1: 42000000,
    tvl: 420000,
    volume24h: 125000,
    currentApy: 26.4,
    ema7dApy: 25.8,
    ema30dApy: 24.9,
  },
  {
    id: 'usdc-eurc',
    name: 'USDC / EURC',
    protocol: 'Phoenix Hub',
    token0: 'USDC',
    token1: 'EURC',
    feeTierBps: 5,
    reserve0: 890000,
    reserve1: 820000,
    tvl: 1780000,
    volume24h: 310000,
    currentApy: 12.2,
    ema7dApy: 12.0,
    ema30dApy: 11.7,
  },
];

const router = Router();

// GET /api/pools - cached with 15-second TTL per YL-B06
router.get('/', async (_req: Request, res: Response) => {
  const cacheKey = 'pools_all';
  const cached = await cache.get<PoolSummary[]>(cacheKey);
  if (cached) {
    res.json({ data: cached, cached: true, count: cached.length });
    return;
  }

  await cache.set(cacheKey, mockPools, 15);
  res.json({ data: mockPools, cached: false, count: mockPools.length });
});

// GET /api/pools/:id - detailed pool info with reserves and EMA
router.get('/:id', async (req: Request, res: Response) => {
  const pool = mockPools.find((p) => p.id === req.params.id);
  if (!pool) {
    res.status(404).json({ error: { message: 'Pool not found', status: 404 } });
    return;
  }

  const simulatedHistory = [16.2, 17.0, 18.1, 18.5, 17.9, 18.8, pool.currentApy];
  const ema = emaCalculator.computePoolEma(simulatedHistory);

  res.json({
    data: {
      ...pool,
      emaMetrics: ema,
    },
  });
});

// GET /api/pools/:id/history?interval=1h|24h|7d per YL-B05
router.get('/:id/history', (req: Request, res: Response) => {
  const pool = mockPools.find((p) => p.id === req.params.id);
  if (!pool) {
    res.status(404).json({ error: { message: 'Pool not found', status: 404 } });
    return;
  }

  const interval = (req.query.interval as string) || '24h';
  const now = Date.now();
  const stepMs = interval === '1h' ? 3600000 : interval === '7d' ? 604800000 : 86400000;
  const count = interval === '1h' ? 24 : interval === '7d' ? 12 : 30;

  const points = [];
  let baseApy = pool.currentApy;
  for (let i = count - 1; i >= 0; i--) {
    const timestamp = new Date(now - i * stepMs).toISOString();
    const variance = (Math.sin(i) * 1.5);
    const apy = Number(Math.max(1, baseApy + variance).toFixed(2));
    const volume = Math.round(pool.volume24h * (0.8 + Math.cos(i) * 0.3));

    points.push({
      timestamp,
      apy,
      volume,
      tvl: pool.tvl,
    });
  }

  res.json({
    poolId: pool.id,
    interval,
    data: points,
    count: points.length,
  });
});

export default router;
