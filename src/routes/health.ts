import { Router, Request, Response } from 'express';
import { config } from '../config';
import { rpcManager } from '../services/rpcManager';
import { eventIngester } from '../services/eventIngester';
import { cache } from '../services/cache';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const rpcHealth = await rpcManager.checkHealth();
  const ingesterStatus = eventIngester.getStatus();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: config.version,
    environment: config.nodeEnv,
    uptime: process.uptime(),
    rpc: {
      activeUrl: rpcHealth.activeUrl,
      nodes: rpcHealth.nodes,
    },
    eventIngester: ingesterStatus,
    cache: {
      cachedEntriesCount: cache.size(),
    },
  });
});

export default router;
