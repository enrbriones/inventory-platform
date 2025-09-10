import pino from 'pino';

function getLogger() {
  const isDev = process.env.NODE_ENV !== 'production';
  if (isDev) {
    try {
      // Only use pino-pretty if available
      return pino({
        level: process.env.LOG_LEVEL || 'info',
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard' }
        }
      });
    } catch (err) {
      // fallback to normal logger if pino-pretty is not installed
      return pino({ level: process.env.LOG_LEVEL || 'info' });
    }
  }
  return pino({ level: process.env.LOG_LEVEL || 'info' });
}

const logger = getLogger();
export default logger;