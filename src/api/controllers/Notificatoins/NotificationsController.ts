import { Controller, Get, UseGuards, Request,} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationService } from '../../services/NotificationService';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';

@ApiTags('Notifications')
@Controller('notifications')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('room-availability')
  @ApiOperation({ summary: 'Get user room availability notifications' })
  async getRoomAvailabilityNotifications(@Request() req) {
    return this.notificationService.getUserNotifications(req.user.id);
  }
}