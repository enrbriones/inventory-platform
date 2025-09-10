import express from 'express';
import logger from './logger.js';
import db from '../common/db.js';

export function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/inventory', async (req, res) => {
    try {
      const { rows } = await db.query('SELECT * FROM inventory ORDER BY id DESC LIMIT 50');
      res.json(rows);
    } catch (err) {
      logger.error({ err }, 'error fetching inventory');
      res.status(500).json({ error: 'db_error' });
    }
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'inventory-service', timestamp: new Date().toISOString() });
  });

  app.get('/', (req, res) => res.json({ service: 'inventory-service' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    logger.error({ err }, 'unhandled error');
    res.status(500).json({ error: 'internal_error' });
  });
  return app;
}