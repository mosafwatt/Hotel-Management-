import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { env } from './env';
import { Logger } from './lib/logger';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule);

  // Global prefix
  app.setGlobalPrefix(env.app.apiPrefix);

  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger documentation
const config = new DocumentBuilder()
  .setTitle('Hotel Management API')
  .setDescription('Hotel Management System REST API Documentation')
  .setVersion('1.0')
  .addTag('Authentication', 'Authentication endpoints')
  .addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      in: 'header',
    },
    'JWT-auth',
  )
  .build();

const document = SwaggerModule.createDocument(app, config);

SwaggerModule.setup('api/docs', app, document, {
  swaggerOptions: {
    persistAuthorization: true,
    withCredentials: true,
    authAction: {
      'JWT-auth': {
        name: 'JWT-auth',
        schema: {
          type: 'http',
          in: 'header',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        value: '',
      },
    },
  },
});

  await app.listen(env.app.port);

  logger.info(` Application is running on: http://localhost:${env.app.port}/${env.app.apiPrefix}`);
  logger.info(` Swagger documentation: http://localhost:${env.app.port}/api/docs`);
}

bootstrap();