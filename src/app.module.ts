import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER } from '@nestjs/core';
import { AuthModule } from './api/modules/AuthModule';
import { RoomsModule } from './api/modules/RoomsModule';
import { PackagesModule } from './api/modules/PackageModule';
import { FacilitiesModule } from './api/modules/FacilityModule';
import { BookingsModule } from './api/modules/BookingsModule';
import { ProfileModule } from './api/modules/ProfileModule';
import { CartModule } from './api/modules/CartModule';
import { BuildingsModule } from './api/modules/BuildingsModule';
import { AppDataSource } from './data-source';
import { LogMiddleware } from './api/middlewares/LogMiddleware';
import { CompressionMiddleware } from './api/middlewares/CompressionMiddleware';
import { SecurityMiddleware } from './api/middlewares/SecurityMiddleware';
import { SecurityHstsMiddleware } from './api/middlewares/SecurityHstsMiddleware';
import { SecurityNoCacheMiddleware } from './api/middlewares/SecurityNoCacheMiddleware';
import { ErrorHandlerMiddleware } from './api/middlewares/ErrorHandlerMiddleware';
import { env } from './env';
import { NotificationsModule } from './api/modules/NotificationsModule';

@Module({
  imports: [
    TypeOrmModule.forRoot(AppDataSource.options),
    ThrottlerModule.forRoot([
      {
        ttl: env.rateLimit.ttl * 1000,
        limit: env.rateLimit.limit,
      },
    ]),
    //AuthModule,
    RoomsModule,
    PackagesModule,
    BuildingsModule,
    FacilitiesModule,
    BookingsModule,
    ProfileModule,
    CartModule,
    NotificationsModule,
    //UploadModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: ErrorHandlerMiddleware,
    },

  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(
        LogMiddleware,
        CompressionMiddleware,
        SecurityMiddleware,
        SecurityHstsMiddleware,
        SecurityNoCacheMiddleware,
      )
      .forRoutes('*');
  }
}