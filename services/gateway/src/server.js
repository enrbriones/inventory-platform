import express from 'express';
import logger from './logger.js';
import db from '../common/db.js';

export function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/orders', async (req, res) => {
    try {
      const { rows } = await db.query('SELECT * FROM orders ORDER BY id DESC LIMIT 50');
      res.json(rows);
    } catch (err) {
      logger.error({ err }, 'error fetching orders');
      res.status(500).json({ error: 'db_error' });
    }
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'gateway', timestamp: new Date().toISOString() });
  });

  app.get('/', (req, res) => res.json({ service: 'gateway' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    logger.error({ err }, 'unhandled error');
    res.status(500).json({ error: 'internal_error' });
  });
  return app;
}