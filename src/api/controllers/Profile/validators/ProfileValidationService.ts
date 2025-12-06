import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { User } from '../../../models/User.entity';

@Injectable()
export class ProfileValidationService {
  validateImageFile(file: Express.Multer.File): void {
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPG, JPEG, and PNG files are allowed');
    }
  }

  ensureUserIsVerified(user: User): void {
    if (!user.isVerified) {
      throw new ForbiddenException('Please verify your account first');
    }
  }
}