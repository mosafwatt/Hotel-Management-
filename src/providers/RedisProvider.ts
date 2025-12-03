import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { Logger } from '../lib/logger';
import { env } from '../env';

export interface TempUserData {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  otpCode: string;
  otpExpiry: Date;
  createdAt: Date;
}

@Injectable()
export class RedisProvider implements OnModuleDestroy {
  private readonly redis: Redis;
  private readonly PREFIX = 'temp:user:';
  private logger: Logger;

  constructor() {
    this.logger = new Logger('RedisProvider');

    const redisUrl = process.env.REDIS_URL;

    if (redisUrl) {
      // Use Redis URL format: redis://default:password@host:port
      this.redis = new Redis(redisUrl, {
        retryStrategy: (times) => Math.min(times * 100, 3000),
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        connectTimeout: 10000,
      });
    } else {
      // Use individual config
      const redisConfig: any = {
        host: env.redis.host,
        port: env.redis.port,
        password: env.redis.password,
        username: env.redis.username,
        retryStrategy: (times) => Math.min(times * 100, 3000),
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        connectTimeout: 10000,
      };

      if (env.redis.tls) {
        redisConfig.tls = { rejectUnauthorized: false };
      }

      this.redis = new Redis(redisConfig);
    }

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.redis.on('connect', () => {
      this.logger.info('Redis connected successfully');
    });

    this.redis.on('ready', () => {
      this.logger.info('Redis is ready');
    });

    this.redis.on('error', (error) => {
      this.logger.error('Redis connection error', { error: error.message });
    });

    this.redis.on('close', () => {
      this.logger.warn('Redis connection closed');
    });

    this.redis.on('reconnecting', (delay) => {
      this.logger.warn(`Redis reconnecting in ${delay}ms`);
    });
  }

  async storeTempUser(
    mobileNumber: string,
    data: Omit<TempUserData, 'createdAt'>,
    ttl: number = +env.redis.ttl
  ): Promise<string> {
    const key = `${this.PREFIX}${mobileNumber}`;
    const tempUser: TempUserData = {
      ...data,
      createdAt: new Date(),
    };

    await this.redis.setex(key, ttl, JSON.stringify(tempUser));
    return key;
  }

  async getTempUser(mobileNumber: string): Promise<TempUserData | null> {
    const key = `${this.PREFIX}${mobileNumber}`;
    const data = await this.redis.get(key);
    if (!data) return null;
    return JSON.parse(data);
  }

  async updateTempUser(
    mobileNumber: string,
    updates: Partial<TempUserData>
  ): Promise<void> {
    const existing = await this.getTempUser(mobileNumber);
    if (!existing) throw new Error('Temp user not found');

    const updated = { ...existing, ...updates };
    const key = `${this.PREFIX}${mobileNumber}`;
    const ttl = await this.redis.ttl(key);

    if (ttl > 0) {
      await this.redis.setex(key, ttl, JSON.stringify(updated));
    }
  }

  async removeTempUser(mobileNumber: string): Promise<void> {
    const key = `${this.PREFIX}${mobileNumber}`;
    await this.redis.del(key);
  }

  async existsTempUser(mobileNumber: string): Promise<boolean> {
    const key = `${this.PREFIX}${mobileNumber}`;
    const result = await this.redis.exists(key);
    return result === 1;
  }

  async getRemainingTTL(mobileNumber: string): Promise<number> {
    const key = `${this.PREFIX}${mobileNumber}`;
    return await this.redis.ttl(key);
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }
}