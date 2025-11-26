import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { Logger } from '../../lib/logger';

@Injectable()
export class LogMiddleware implements NestMiddleware {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('HTTP');
  }

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const startTime = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const responseTime = Date.now() - startTime;

      this.logger.info(
        `${method} ${originalUrl} ${statusCode} ${responseTime}ms - ${ip} - ${userAgent}`,
      );
    });

    next();
  }
}