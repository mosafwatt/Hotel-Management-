import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomAvailabilityNotification } from '../models/RoomAvailabilityNotification.entity';
import { Booking } from '../models/Booking.entity';
import { Rooms } from '../models/Room.entity';
import { User } from '../models/User.entity';
import { NotificationService } from '../services/NotificationService';
import { NotificationsController } from '../controllers/Notificatoins/NotificationsController';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RoomAvailabilityNotification,
      Booking,
      Rooms,
      User
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationService],
  exports: [NotificationService, TypeOrmModule],
})
export class NotificationsModule {}