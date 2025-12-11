import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { RoomAvailabilityNotification } from '../models/RoomAvailabilityNotification.entity';
import { Booking } from '../models/Booking.entity';
import { Rooms } from '../models/Room.entity';
import { User } from '../models/User.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(RoomAvailabilityNotification)
    private notificationRepository: Repository<RoomAvailabilityNotification>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}


  // Method to add notification request
  async addRoomNotification(userId: string, roomId: string, expectedAvailableDate: Date): Promise<RoomAvailabilityNotification> {
    // Check if room is currently unavailable
    const room = await this.roomRepository.findOne({ where: { id: roomId } });

    if (!room || room.isAvailable) {
      throw new Error('Room is already available');
    }

    // Get next available date from bookings
    const nextAvailableDate = await this.getNextAvailableDate(roomId);

    const notification = this.notificationRepository.create({
      userId,
      roomId,
      notificationDate: expectedAvailableDate || nextAvailableDate,
      status: 'pending',
      language: 'en', // Default, can be taken from user preferences
      isActive: true
    });

    return await this.notificationRepository.save(notification);
  }

  // Check and send scheduled notifications
  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async checkAndSendNotifications() {
    const now = new Date();
    const notifications = await this.notificationRepository.find({
      where: {
        isActive: true,
        status: In(['pending', 'notified_1month', 'notified_3weeks', 'notified_2weeks', 'notified_1week'])
      },
      relations: ['user', 'room']
    });

    for (const notification of notifications) {
      const daysUntilAvailable = Math.ceil(
        (notification.notificationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      // Check room availability status
      const isRoomAvailable = await this.checkRoomAvailability(notification.roomId);

      if (isRoomAvailable) {
        await this.sendAvailableNotification(notification);
        notification.status = 'available';
        await this.notificationRepository.save(notification);
        continue;
      }

      // Send countdown notifications
      if (notification.sendCountdown) {
        await this.sendCountdownNotifications(notification, daysUntilAvailable);
      }
    }
  }

  private async sendCountdownNotifications(notification: RoomAvailabilityNotification, daysLeft: number) {
    let shouldUpdateStatus = false;
    let messageKey = '';

    if (daysLeft === 30) {
      messageKey = '1month_left';
      shouldUpdateStatus = true;
    } else if (daysLeft === 21) {
      messageKey = '3weeks_left';
      shouldUpdateStatus = true;
    } else if (daysLeft === 14) {
      messageKey = '2weeks_left';
      shouldUpdateStatus = true;
    } else if (daysLeft === 7) {
      messageKey = '1week_left';
      shouldUpdateStatus = true;
    } else if (daysLeft === 2) {
      messageKey = '2days_left';
      shouldUpdateStatus = true;
    }

    if (shouldUpdateStatus && messageKey) {
      await this.sendNotification(notification, messageKey, daysLeft);

      // Update notification status
      const statusMap = {
        '1month_left': 'notified_1month',
        '3weeks_left': 'notified_3weeks',
        '2weeks_left': 'notified_2weeks',
        '1week_left': 'notified_1week',
        '2days_left': 'notified_2days'
      };

      notification.status = statusMap[messageKey] as any;
      await this.notificationRepository.save(notification);
    }
  }

  private async sendAvailableNotification(notification: RoomAvailabilityNotification) {
    const message = this.generateNotificationMessage('available', 0, notification.language);
    // Implement actual notification sending (email, push notification, etc.)
    this.logger.log(`Room available notification sent to user ${notification.userId}`);

    // Mark as notified
    notification.status = 'available';
    await this.notificationRepository.save(notification);
  }

  private async sendNotification(notification: RoomAvailabilityNotification, type: string, daysLeft: number) {
    const message = this.generateNotificationMessage(type, daysLeft, notification.language);

    // Send notification (implement based on your notification system)
    this.logger.log(`Notification sent: ${message.en}`);

    // Store notification in notification history
    // You might want to create a NotificationHistory entity
  }

  private generateNotificationMessage(type: string, daysLeft: number, language: string) {
    const messages = {
      initial: {
        en: `We'll notify you when room becomes available`,
        ar: `سنخطرك عندما تصبح الغرفة متاحة`
      },
      '1month_left': {
        en: `Room will be available in 1 month`,
        ar: `الغرفة ستكون متاحة خلال شهر واحد`
      },
      '3weeks_left': {
        en: `Room will be available in 3 weeks`,
        ar: `الغرفة ستكون متاحة خلال 3 أسابيع`
      },
      '2weeks_left': {
        en: `Room will be available in 2 weeks`,
        ar: `الغرفة ستكون متاحة خلال أسبوعين`
      },
      '1week_left': {
        en: `Room will be available in 1 week`,
        ar: `الغرفة ستكون متاحة خلال أسبوع`
      },
      '2days_left': {
        en: `Room will be available in 2 days`,
        ar: `الغرفة ستكون متاحة خلال يومين`
      },
      available: {
        en: `Room is now available!`,
        ar: `الغرفة متاحة الآن!`
      }
    };

    return {
      en: messages[type]?.en || '',
      ar: messages[type]?.ar || '',
      daysLeft
    };
  }

  private async getNextAvailableDate(roomId: string): Promise<Date> {
    // Get the last checkout date for this room
    const lastBooking = await this.bookingRepository.findOne({
      where: { roomId, status: In(['confirmed', 'checked_in']) },
      order: { checkOutDate: 'DESC' }
    });

    return lastBooking ? lastBooking.checkOutDate : new Date();
  }

  private async checkRoomAvailability(roomId: string): Promise<boolean> {
    const room = await this.roomRepository.findOne({ where: { id: roomId } });
    if (!room || !room.isAvailable) {
      return false;
    }

    // Check if there are any active bookings
    const activeBooking = await this.bookingRepository.findOne({
      where: {
        roomId,
        status: In(['confirmed', 'checked_in']),
        checkOutDate: MoreThanOrEqual(new Date())
      }
    });

    return !activeBooking;
  }

  // Get user's notification list
  async getUserNotifications(userId: string): Promise<any[]> {
    const notifications = await this.notificationRepository.find({
      where: { userId, isActive: true },
      relations: ['room'],
      order: { notificationDate: 'ASC' }
    });

    return notifications.map(notification => ({
      id: notification.id,
      room: {
        id: notification.room.id,
        nameEn: notification.room.nameEn,
        nameAr: notification.room.nameAr,
        mainImage: notification.room.mainImage,
        buildingType: notification.room.buildingType,
        roomType: notification.room.roomType,
        bedType: notification.room.bedType,
        maxGuests: notification.room.maxGuests,
        isAvailable: notification.room.isAvailable,
        season: notification.room.season,
        priceSar: notification.room.priceSar,
        priceUsd: notification.room.priceUsd,
        currencySarEn: notification.room.currencySarEn,
        currencySarAr: notification.room.currencySarAr,
        currencyUsdEn: notification.room.currencyUSDEn,
        currencyUsdAr: notification.room.currencyUSDAr,
        rating: ''
      },
      expectedAvailableDate: notification.notificationDate,
      status: notification.status,
      daysLeft: Math.ceil((notification.notificationDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
      createdAt: notification.createdAt
    }));
  }
}