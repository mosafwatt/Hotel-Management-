import {DataSource} from 'typeorm';
import {User} from './api/models/User.entity';
import {Rooms} from './api/models/Room.entity';
import {RefreshToken} from './api/models/RefreshToken.entity';
import {env} from './env';
import { Package } from './api/models/Package.entity';
import * as dotenv from 'dotenv';
dotenv.config();


export const AppDataSource = new DataSource({
  type: 'postgres',
  host: env.db.host,
  port: env.db.port,
  username: env.db.username,
  password: env.db.password,
  database: env.db.database,
  synchronize: env.db.synchronize,
  logging: env.db.logging,
  entities: [User, RefreshToken, Rooms, Package],
  migrations: ['dist/database/migrations/**/*.js'],
  subscribers: [],
  //ssl: env.db.sslMode === 'require' ? { rejectUnauthorized: false } : false,
});
