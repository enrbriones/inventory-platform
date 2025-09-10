import { Kafka } from 'kafkajs';
import db from './db.js';
import logger from './logger.js';

const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const OUTBOX_TOPIC = process.env.OUTBOX_TOPIC || 'order.created';
const POLL_INTERVAL_MS = 2000;

const kafka = new Kafka({ brokers: [KAFKA_BROKER] });
const producer = kafka.producer();

async function processOutbox() {
	logger.info('processOutbox: start');
	const client = await db.getClient();
	try {
		await client.query('BEGIN');
		const { rows } = await client.query(
			`SELECT * FROM outbox WHERE processed = false FOR UPDATE SKIP LOCKED LIMIT 10`
		);
		logger.info({ count: rows.length }, 'processOutbox: events fetched');
		if (rows.length === 0) {
			await client.query('COMMIT');
			logger.info('processOutbox: no events, commit and exit');
			return;
		}
		for (const event of rows) {
			try {
				await producer.send({
					topic: OUTBOX_TOPIC,
					messages: [{ key: String(event.id), value: JSON.stringify(event.payload) }]
				});
				await client.query(
					'UPDATE outbox SET processed = true, processed_at = NOW() WHERE id = $1',
					[event.id]
				);
				logger.info({ id: event.id }, 'event published and marked as processed');
			} catch (err) {
				logger.error({ err, id: event.id }, 'failed to publish event');
			}
		}
		await client.query('COMMIT');
		logger.info('processOutbox: commit done');
	} catch (err) {
		await client.query('ROLLBACK');
		logger.error({ err }, 'error processing outbox');
	} finally {
		client.release();
		logger.info('processOutbox: end');
	}
}

async function main() {
	await producer.connect();
	logger.info('outbox-dispatcher started');
	setInterval(processOutbox, POLL_INTERVAL_MS);
}

main().catch(err => {
	logger.error({ err }, 'fatal error');
	process.exit(1);
});
