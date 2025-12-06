import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Booking } from '../../../models/Booking.entity';
import { Payment } from '../../../models/Payment.entity';
import { ServiceUsage } from '../../../models/ServiceUsage.entity';

@Injectable()
export class ProfileDataProvider {
  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(ServiceUsage)
    private serviceUsageRepository: Repository<ServiceUsage>,
  ) {}

  async getActiveBooking(userId: string): Promise<Booking> {
    return this.bookingRepository.findOne({
      where: [
        {
          userId,
          status: 'confirmed',
          checkInDate: LessThanOrEqual(new Date()),
          checkOutDate: MoreThanOrEqual(new Date()),
        },
        {
          userId,
          status: 'confirmed',
          checkInDate: MoreThanOrEqual(new Date()),
        }
      ],
      relations: ['room'],
      order: { checkInDate: 'DESC' },
    });
  }

  async getUserPayments(userId: string): Promise<Payment[]> {
    return this.paymentRepository.find({
      where: { userId },
      order: { paymentDate: 'DESC' },
    });
  }

  async getUserServices(userId: string): Promise<ServiceUsage[]> {
    return this.serviceUsageRepository.find({
      where: { userId },
      order: { usageDate: 'DESC' },
    });
  }

  async getOrCreatePaymentRecord(userId: string): Promise<Payment> {
    const latestPayment = await this.paymentRepository.findOne({
      where: { userId },
      order: { paymentDate: 'DESC' }
    });

    if (latestPayment) {
      return latestPayment;
    }

    return this.paymentRepository.create({
      userId,
      amount: 0,
      paymentDate: new Date(),
      paymentMethod: 'credit_card',
      currency: 'SAR',
      status: 'completed',
      depositRequired: false
    });
  }
}