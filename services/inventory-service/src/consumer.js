import { Kafka } from 'kafkajs';
import db from '../common/db.js';
import logger from './logger.js';

const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const ORDER_TOPIC = process.env.ORDER_TOPIC || 'order.created';

const kafka = new Kafka({ brokers: [KAFKA_BROKER] });
const consumer = kafka.consumer({ groupId: 'inventory-service' });

async function handleOrderCreated(message) {
  const event = JSON.parse(message.value.toString());
  const { product, quantity } = event;
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    // Actualizar o crear inventario
    const { rows } = await client.query('SELECT * FROM inventory WHERE product = $1 FOR UPDATE', [product]);
    let newStock;
    if (rows.length > 0) {
      newStock = rows[0].stock - quantity;
      await client.query('UPDATE inventory SET stock = $1, updated_at = NOW() WHERE id = $2', [newStock, rows[0].id]);
    } else {
      newStock = -quantity;
      await client.query('INSERT INTO inventory (product, stock) VALUES ($1, $2)', [product, newStock]);
    }
    // Insertar evento inventory.updated en outbox
    const payload = { product, newStock, order: event };
    await client.query('INSERT INTO outbox (event_type, payload) VALUES ($1, $2)', ['inventory.updated', payload]);
    await client.query('COMMIT');
    logger.info({ product, newStock }, 'inventory updated and event enqueued');
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error({ err, product }, 'error updating inventory');
  } finally {
    client.release();
  }
}

export async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: ORDER_TOPIC, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ message }) => {
      await handleOrderCreated(message);
    }
  });
  logger.info('inventory-service consumer started');
}
