import * as winston from 'winston';
import DailyRotateFile = require('winston-daily-rotate-file');
import { LoggerInterface } from './LoggerInterface';
import { env } from '../../env';

export class Logger implements LoggerInterface {
  private logger: winston.Logger;
  private scope: string;

  constructor(scope: string) {
    this.scope = scope;
    this.logger = this.createLogger();
  }

  // ✅ Safe stringify function to handle circular references
  private safeStringify(obj: any): string {
    const seen = new WeakSet();
    return JSON.stringify(obj, (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) {
          return '[Circular]';
        }
        seen.add(value);
      }
      return value;
    });
  }

  private createLogger(): winston.Logger {
    const transports: winston.transport[] = [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.printf(({ timestamp, level, message, ...meta }) => {
            // ✅ Use safe stringify for meta data
            const safeMeta = Object.keys(meta).length
              ? this.safeStringify(meta)
              : '';
            return `${timestamp} [${level}] [${this.scope}]: ${message} ${safeMeta}`;
          }),
        ),
      }),
    ];

    if (env.isProduction) {
      const fileRotateTransport = new DailyRotateFile({
        filename: `${env.log.dir}/%DATE%-combined.log`,
        datePattern: 'YYYY-MM-DD',
        maxFiles: '14d',
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json(),
        ),
      });

      const errorFileRotateTransport = new DailyRotateFile({
        filename: `${env.log.dir}/%DATE%-error.log`,
        datePattern: 'YYYY-MM-DD',
        maxFiles: '14d',
        level: 'error',
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json(),
        ),
      });

      transports.push(fileRotateTransport, errorFileRotateTransport);
    }

    return winston.createLogger({
      level: env.log.level,
      transports,
    });
  }

  debug(message: string, ...args: any[]): void {
    this.logger.debug(message, ...args);
  }

  info(message: string, ...args: any[]): void {
    this.logger.info(message, ...args);
  }

  warn(message: string, ...args: any[]): void {
    this.logger.warn(message, ...args);
  }

  error(message: string, ...args: any[]): void {
    this.logger.error(message, ...args);
  }
}