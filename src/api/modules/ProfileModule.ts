import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfileController } from '../controllers/Profile/ProfileController';
import { ProfileService } from '../services/ProfileService';
import { User } from '../models/User.entity';
import { BookingPreferences } from '../models/BookingPreferences.entity';
import { Booking } from '../models/Booking.entity';
import { Payment } from '../models/Payment.entity';
import { ServiceUsage } from '../models/ServiceUsage.entity';
import { Rooms } from '../models/Room.entity';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { ProfileFormatter } from '../controllers/Profile/utils/ProfileFormatter';
import { ProfileValidationService } from '../controllers/Profile/validators/ProfileValidationService';
import { ProfileDataProvider } from '../controllers/Profile/providers/ProfileDataProvider';
import { ProfileMapper } from '../controllers/Profile/mappers/ProfileMapper';
import { StaySummary } from '../models/StaySummary.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      BookingPreferences,
      Booking,
      Payment,
      ServiceUsage,
      Rooms,
      StaySummary,
    ]),
  ],
  controllers: [ProfileController],
  providers: [ProfileService,
    DigitalOceanSpacesProvider,
    ProfileService,
    ProfileMapper,
    ProfileDataProvider,
    ProfileValidationService,
    ProfileFormatter,],
  exports: [ProfileService],
})
export class ProfileModule {}