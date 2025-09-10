import { ensureProjectionTable } from './projection.js';
import { startConsumer } from './consumer.js';
import logger from './logger.js';
import { createServer } from './server.js';

const port = process.env.PORT || 3003;

async function main() {
	await ensureProjectionTable();
	startConsumer().catch(err => {
		logger.error({ err }, 'kafka consumer error');
		process.exit(1);
	});

	const app = createServer();
	const server = app.listen(port, '0.0.0.0', () => {
		logger.info({ port }, 'analytics-projection listening on 0.0.0.0');
	});

	const shutdown = (signal) => {
		logger.info({ signal }, 'shutting down');
		server.close(() => {
			logger.info('server closed');
			process.exit(0);
		});
		setTimeout(() => process.exit(1), 10000).unref();
	};
	['SIGINT', 'SIGTERM'].forEach(s => process.on(s, () => shutdown(s)));
}

main().catch(err => {
	logger.error({ err }, 'fatal error');
	process.exit(1);
});
