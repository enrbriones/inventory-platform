// ...eliminado: definición huérfana de app.post fuera de createServer...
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

  app.post('/orders', async (req, res) => {
    const { customer_name, product, quantity } = req.body;
    if (!customer_name || !product || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'invalid_payload' });
    }
    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const insertOrder = await client.query(
        'INSERT INTO orders (customer_name, product, quantity, status) VALUES ($1, $2, $3, $4) RETURNING *',
        [customer_name, product, quantity, 'pending']
      );
      const order = insertOrder.rows[0];
      const event = {
        event_type: 'order.created',
        payload: {
          id: order.id,
          customer_name: order.customer_name,
          product: order.product,
          quantity: order.quantity,
          status: order.status,
          created_at: order.created_at
        }
      };
      await client.query(
        'INSERT INTO outbox (event_type, payload) VALUES ($1, $2)',
        [event.event_type, event.payload]
      );
      await client.query('COMMIT');
      res.status(201).json(order);
    } catch (err) {
      await client.query('ROLLBACK');
      logger.error({ err }, 'error creating order');
      res.status(500).json({ error: 'db_error' });
    } finally {
      client.release();
    }
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'api-orders', timestamp: new Date().toISOString() });
  });

  // placeholder routes
  app.get('/', (req, res) => res.json({ service: 'api-orders' }));

  // basic error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    logger.error({ err }, 'unhandled error');
    res.status(500).json({ error: 'internal_error' });
  });
  return app;
}