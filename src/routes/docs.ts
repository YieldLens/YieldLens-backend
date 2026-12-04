import { Router, Request, Response } from 'express';
import { poolPaths, poolSchemas } from './poolDocs';

const router = Router();

export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'YieldLens API',
    version: '0.1.0',
    description: 'DeFi yield analytics, liquidity pool metrics, and portfolio tracking on Stellar / Soroban',
  },
  servers: [
    {
      url: 'http://localhost:3001',
      description: 'Local development server',
    },
  ],
  components: { schemas: poolSchemas },
  paths: {
    '/api/health': {
      get: {
        summary: 'System health, RPC node status, and indexer worker metrics',
        responses: {
          '200': {
            description: 'Health status payload',
          },
        },
      },
    },
    ...poolPaths,
    '/api/positions': {
      get: {
        summary: 'Get active liquidity positions',
        parameters: [
          {
            name: 'protocol',
            in: 'query',
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': { description: 'Positions list' },
        },
      },
    },
    '/api/apy/historical': {
      get: {
        summary: 'Get multi-protocol historical APY averages',
        responses: {
          '200': { description: 'Historical APY averages' },
        },
      },
    },
  },
};

router.get('/openapi.json', (_req: Request, res: Response) => {
  res.json(openApiSpec);
});

router.get('/', (_req: Request, res: Response) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>YieldLens API Documentation</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  <style>
    body { margin: 0; background: #fafafa; font-family: sans-serif; }
    .topbar { display: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      SwaggerUIBundle({
        url: '/api/docs/openapi.json',
        dom_id: '#swagger-ui',
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIBundle.SwaggerUIStandalonePreset
        ],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

export default router;
