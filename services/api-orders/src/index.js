import { createServer } from './server.js';
import logger from './logger.js';

const port = process.env.PORT || 3001;

async function main() {
	const app = createServer();
		const server = app.listen(port, '0.0.0.0', () => {
			logger.info({ port }, 'api-orders listening on 0.0.0.0');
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
