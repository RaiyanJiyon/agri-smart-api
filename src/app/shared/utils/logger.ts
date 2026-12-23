import winston from 'winston';
import { config } from '../config/index.js';

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      config.NODE_ENV === 'production'
        ? winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
        : winston.format.colorize({ all: true }),
      winston.format.simple()
    ),
  }),
];

const winstonLogger = winston.createLogger({
  level: config.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports,
});

function normalizeMeta(meta: unknown): unknown {
  if (meta instanceof Error) {
    return {
      name: meta.name,
      message: meta.message,
      stack: meta.stack,
    };
  }

  return meta;
}

class Logger {
  public info(message: string, meta?: unknown): void {
    winstonLogger.info(message, { meta: normalizeMeta(meta) });
  }

  public warn(message: string, meta?: unknown): void {
    winstonLogger.warn(message, { meta: normalizeMeta(meta) });
  }

  public error(message: string, meta?: unknown): void {
    winstonLogger.error(message, { meta: normalizeMeta(meta) });
  }

  public debug(message: string, meta?: unknown): void {
    winstonLogger.debug(message, { meta: normalizeMeta(meta) });
  }
}

export const logger = new Logger();
