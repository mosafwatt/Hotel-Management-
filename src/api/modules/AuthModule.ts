import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from '../controllers/Auth/AuthController';
import { AuthService } from '../services/AuthService';
import { JwtStrategy } from '../middlewares/JwtStrategy';
import { User } from '../models/User.entity';
import { RefreshToken } from '../models/RefreshToken.entity';
import { WhatsAppProvider } from '../../providers/WhatsAppProvider';
import { RedisProvider } from '../../providers/RedisProvider';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, RefreshToken]),
    PassportModule,
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, WhatsAppProvider, RedisProvider],
  exports: [AuthService, JwtModule, PassportModule],
})
export class AuthModule {}