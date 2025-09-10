import db from './db.js';
import logger from './logger.js';

export async function ensureProjectionTable() {
  await db.query(`CREATE TABLE IF NOT EXISTS analytics_orders_count (
    id SERIAL PRIMARY KEY,
    total_orders INTEGER NOT NULL DEFAULT 0
  )`);
  // Asegura que haya al menos una fila
  const { rows } = await db.query('SELECT * FROM analytics_orders_count');
  if (rows.length === 0) {
    await db.query('INSERT INTO analytics_orders_count (total_orders) VALUES (0)');
  }
}

export async function incrementOrderCount() {
  await db.query('UPDATE analytics_orders_count SET total_orders = total_orders + 1');
  logger.info('analytics_orders_count incremented');
}

export async function getResumen() {
  const { rows } = await db.query('SELECT * FROM analytics_orders_count');
  return rows[0] || { total_orders: 0 };
}
