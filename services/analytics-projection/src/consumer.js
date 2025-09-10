import { Kafka } from 'kafkajs';
import logger from './logger.js';
import { incrementOrderCount } from './projection.js';

const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const ORDER_TOPIC = process.env.ORDER_TOPIC || 'order.created';

const kafka = new Kafka({ brokers: [KAFKA_BROKER] });
const consumer = kafka.consumer({ groupId: 'analytics-projection' });

export async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: ORDER_TOPIC, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        await incrementOrderCount();
        logger.info('order.created event processed for analytics');
      } catch (err) {
        logger.error({ err }, 'error updating analytics projection');
      }
    }
  });
  logger.info('analytics-projection consumer started');
}
