import { DataSource } from 'typeorm';
import { User } from './api/models/User.entity';
import { Rooms } from './api/models/Room.entity';
import { RefreshToken } from './api/models/RefreshToken.entity';
import { Building } from './api/models/Building.entity';
import { Facility } from './api/models/Facilities.entity';
import { Booking } from './api/models/Booking.entity';
import { FacilityOption } from './api/models/FacilityOption.entity';
import { BookingPreferences } from './api/models/BookingPreferences.entity';
import { ServiceUsage } from './api/models/ServiceUsage.entity';
import { Payment } from './api/models/Payment.entity';
import { Package } from './api/models/Package.entity';
import { env } from './env';
import * as dotenv from 'dotenv';
import { Cart } from './api/models/Cart.entity';
import { RoomAvailabilityNotification } from './api/models/RoomAvailabilityNotification.entity';
import { StaySummary } from './api/models/StaySummary.entity';

dotenv.config();

const isSSLRequired = process.env.DB_SSLMODE === 'require';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: env.db.host,
  port: env.db.port,
  username: env.db.username,
  password: env.db.password,
  database: env.db.database,
  synchronize: env.db.synchronize,
  logging: env.db.logging,
  entities: [
    User,
    RefreshToken,
    Rooms,
    Package,
    Building,
    Facility,
    Payment,
    ServiceUsage,
    BookingPreferences,
    Booking,
    Cart,
    FacilityOption,
    RoomAvailabilityNotification,
    StaySummary
  ],
  migrations: ['dist/database/migrations/**/*.js'],
  subscribers: [],

  ssl: isSSLRequired
    ? {
        rejectUnauthorized: false,
      }
    : false,

  extra: isSSLRequired
    ? {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      }
    : {},
});

