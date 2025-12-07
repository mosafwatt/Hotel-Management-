import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartController } from '../controllers/Cart/CartController';
import { CartService } from '../services/CartService';
import { Cart } from '../models/Cart.entity';
import { User } from '../models/User.entity';
import { Rooms } from '../models/Room.entity';
import { Package } from '../models/Package.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Cart,
      User,
      Rooms,
      Package,
    ]),
  ],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}