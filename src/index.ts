import express from 'express';
import cors from 'cors';
import { requestLogger } from './middleware/requestLogger';
import { config } from './config';
import healthRouter from './routes/health';
import positionsRouter from './routes/positions';
import apyRouter from './routes/apy';
import poolsRouter from './routes/pools';
import docsRouter from './routes/docs';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { eventIngester } from './services/eventIngester';

export const app = express();
const PORT = config.port;

// Middleware
if (config.nodeEnv !== 'test') {
  app.use(requestLogger(config.nodeEnv));
}
app.use(cors({ origin: config.cors.origin }));
app.use(express.json());

// Routes
app.use('/health', healthRouter);
app.use('/api/health', healthRouter);
app.use('/api/positions', positionsRouter);
app.use('/api/apy', apyRouter);
app.use('/api/pools', poolsRouter);
app.use('/api/docs', docsRouter);

// Root route
app.get('/', (_req, res) => {
  res.json({
    message: 'YieldLens Backend API',
    version: config.version,
    documentation: '/api/docs',
  });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

if (config.nodeEnv !== 'test') {
  app.listen(PORT, () => {
    eventIngester.start();
    console.log(`YieldLens backend running on port ${PORT} in ${config.nodeEnv} mode`);
  });
}

export default app;
