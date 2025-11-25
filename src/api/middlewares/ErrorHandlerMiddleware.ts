import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { Logger } from '../../lib/logger';

@Catch()
export class ErrorHandlerMiddleware implements ExceptionFilter {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('ErrorHandlerMiddleware');
  }

  // ✅ Safe function to extract error information without circular references
  private getSafeErrorInfo(exception: unknown): any {
    if (exception instanceof Error) {
      return {
        name: exception.name,
        message: exception.message,
        stack: exception.stack,
      };
    }
    return {
      exception: String(exception),
    };
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: any = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object') {
        message = (exceptionResponse as any).message || exception.message;
        errors = (exceptionResponse as any).errors || null;
      } else {
        message = exceptionResponse as string;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    // ✅ Get safe error information
    const safeErrorInfo = this.getSafeErrorInfo(exception);

    // ✅ Log without passing the entire exception object
    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      safeErrorInfo,
    );

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      errors,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}