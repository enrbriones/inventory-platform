import express from 'express';
import logger from './logger.js';
import { getResumen } from './projection.js';

export function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/analytics/resumen', async (req, res) => {
    try {
      const resumen = await getResumen();
      res.json(resumen);
    } catch (err) {
      logger.error({ err }, 'error fetching analytics resumen');
      res.status(500).json({ error: 'db_error' });
    }
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'analytics-projection', timestamp: new Date().toISOString() });
  });

  app.get('/', (req, res) => res.json({ service: 'analytics-projection' }));

  app.use((err, req, res, next) => {
    logger.error({ err }, 'unhandled error');
    res.status(500).json({ error: 'internal_error' });
  });
  return app;
}
