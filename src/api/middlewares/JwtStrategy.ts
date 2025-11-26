import {Injectable, UnauthorizedException} from '@nestjs/common';
import {PassportStrategy} from '@nestjs/passport';
import {Strategy, ExtractJwt} from 'passport-jwt';
import {env} from '../../env';
import {Repository} from 'typeorm';
import {InjectRepository} from '@nestjs/typeorm';
import {User} from '../models/User.entity';



@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: env.jwt.accessSecret,
    });
  }
    async validate(payload: { sub: string; mobileNumber: string }): Promise<User> {
        const user = await this.userRepository.findOne({ where: { id: payload.sub } });
        if (!user || !user.isVerified) {
            throw new UnauthorizedException('Invalid token: user not found or not verified');
        }
        return user;
    }
}