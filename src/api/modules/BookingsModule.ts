import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingController } from '../controllers/Bookings/BookingController';
import { BookingService } from '../services/BookingService';
import { CartService } from '../services/CartService';
import { Booking } from '../models/Booking.entity';
import { Cart } from '../models/Cart.entity';
import { User } from '../models/User.entity';
import { Rooms } from '../models/Room.entity';
import { Package } from '../models/Package.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Booking,
      Cart,
      User,
      Rooms,
      Package,
    ]),
  ],
  controllers: [BookingController],
  providers: [BookingService, CartService],
  exports: [BookingService],
})
export class BookingsModule {}