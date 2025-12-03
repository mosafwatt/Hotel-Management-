import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsController } from '../controllers/Bookings/BookingsController';
import { BookingService } from '../services/BookingService';
import { Booking, BookingRoom, BookingPackage } from '../models/Booking.entity';
import { Rooms } from '../models/Room.entity';
import { Package } from '../models/Package.entity';
import { User } from '../models/User.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Booking,
      BookingRoom,
      BookingPackage,
      Rooms,
      Package,
      User
    ]),
  ],
  controllers: [BookingsController],
  providers: [BookingService],
  exports: [TypeOrmModule, BookingService],
})
export class BookingsModule {}