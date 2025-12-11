import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export const env = {
  node: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV === 'development',
  isTest: process.env.NODE_ENV === 'test',

  app: {
    port: parseInt(process.env.PORT || '3000', 10),
    apiPrefix: process.env.API_PREFIX || 'api',
  },

db: {
  type: process.env.DB_TYPE as any,
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT!, 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  synchronize: process.env.DB_SYNCHRONIZE === 'true',
  logging: process.env.DB_LOGGING === 'true',
 // sslMode: process.env.DB_SSLMODE || 'required',
},

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'access-secret',
    accessExpiration: process.env.JWT_ACCESS_EXPIRATION || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
    refreshExpiration: process.env.JWT_REFRESH_EXPIRATION || '7d',
  },

  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    username: process.env.REDIS_USERNAME,
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS,
    ttl: process.env.REDIS_TEMP_USER_TTL,
    redisUrl: process.env.REDIS_URL,
  },
  otp: {
    expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '10'),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS || '3'),
  },
  whatsapp: {
    apiUrl: process.env.ULTRAMSG_URL || 'https://api.ultramsg.com/instance151753/',
    instanceId: process.env.ULTRAMSG_INSTANCE_ID || 'instance151753',
    apiToken: process.env.ULTRAMSG_TOKEN || '4d6yedevve1l4n0s',
  },

 digitalOcean: {
    key: process.env.DO_SPACES_KEY || 'DO00ZC4P9UU9YPDRYPZE',
    secret: process.env.DO_SPACES_SECRET || 'bpGmU3fyAx60bL8to09lzeCik0zsHAP0QG/g9fPJUco',
    region: process.env.DO_SPACES_REGION || 'fra1',
    bucket: process.env.DO_SPACES_BUCKET || 'swipebay-media',
    endpoint: process.env.DO_SPACES_ENDPOINT || 'https://fra1.digitaloceanspaces.com',
  },

  rateLimit: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
    limit: parseInt(process.env.RATE_LIMIT_LIMIT || '10', 10),
  },

  log: {
    level: process.env.LOG_LEVEL || 'debug',
    dir: process.env.LOG_DIR || 'logs',
  },
};