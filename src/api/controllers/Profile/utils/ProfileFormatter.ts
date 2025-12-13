import { Injectable } from '@nestjs/common';
import { Payment } from '../../../models/Payment.entity';
import { Booking } from '../../../models/Booking.entity';
import { ServiceUsage } from '../../../models/ServiceUsage.entity';

@Injectable()
export class ProfileFormatter {
  generateGuestId(userId: string): string {
    return userId.replace(/-/g, '').substring(0, 8).toUpperCase();
  }

  formatPhoneNumber(phoneNumber: string): string {
    if (!phoneNumber) return '';
    return phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
  }

  formatRoomType(roomType: string): string {
    const mapping = {
      'single': 'Single',
      'double': 'Double',
      'standard': 'Standard',
      'deluxe': 'Deluxe',
      'twin': 'Twin',
      'suite': 'Suite',
      'executive_suite': 'Executive Suite',
      'connecting_room': 'Connecting Room',
    };
    return mapping[roomType] || roomType || '';
  }

  formatBedType(bedType: string): string {
    const mapping = {
      'single_bed': 'Single Bed',
      'twin_beds': 'Twin Beds',
      'queen_bed': 'Queen Bed',
      'king_bed': 'King Bed',
      'extra_bed': 'Extra Bed',
      'sofa_bed': 'Sofa Bed',
      'bunk_bed': 'Bunk Bed',
    };
    return mapping[bedType] || bedType || '';
  }

  formatPaymentMethod(paymentMethod?: string): string {
    if (!paymentMethod) return '';

    // Keep the enum value as-is
    const method = paymentMethod.toLowerCase();

    // Validate that it's a valid enum value, otherwise return empty
    const validMethods = [
      'credit_card', 'debit_card', 'cash', 'online_payment',
      'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'
    ];

    return validMethods.includes(method) ? method : '';
  }

  formatVipStatus(vipStatus: string): string {
    const mapping = {
      'regular_guest': 'Regular Guest',
      'vip': 'Silver VIP',
      'vip_gold': 'Gold VIP',
      'vip_platinum': 'Platinum VIP',
      'corporate_vip': 'Corporate VIP',
      'high_profile': 'High Profile'
    };
    return mapping[vipStatus] || vipStatus || '';
  }

  formatSpecialRequests(specialRequests: any): string {
    if (!specialRequests) return '';
    if (typeof specialRequests === 'string') return specialRequests;
    if (typeof specialRequests === 'object') {
      if (specialRequests.request) return specialRequests.request;
      if (specialRequests.note) return specialRequests.note;
      if (specialRequests.notes) return specialRequests.notes;
      try {
        return JSON.stringify(specialRequests);
      } catch {
        return '';
      }
    }
    return '';
  }

  formatMonthlyPaymentStatus(payments: Payment[], booking: Booking) {
    const monthlyStatus = [];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];

    const startDate = new Date(booking.checkInDate);
    let currentMonth = new Date(startDate);
    currentMonth.setDate(1);

    for (let i = 0; i < 3 && currentMonth <= booking.checkOutDate; i++) {
      const monthName = monthNames[currentMonth.getMonth()];
      const shortMonthName = monthName.substring(0, 3);

      const monthPayments = payments.filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getFullYear() === currentMonth.getFullYear() &&
               paymentDate.getMonth() === currentMonth.getMonth();
      });

      const paidAmount = monthPayments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + Number(p.amount), 0);

      const isPaid = paidAmount >= booking.monthlyRent;
      const paymentDate = monthPayments.find(p => p.status === 'completed')?.paymentDate;

      monthlyStatus.push({
        month: monthName,
        rent_amount: `${booking.monthlyRent} SAR`,
        date: `1 ${shortMonthName}`,
        payment_date: paymentDate ? paymentDate.toISOString().split('T')[0] : '',
        status: isPaid ? 'Paid' : 'Unpaid',
      });

      currentMonth.setMonth(currentMonth.getMonth() + 1);
    }

    return monthlyStatus;
  }

  formatStaySummary(booking: Booking) {
    const months = Math.ceil(
      (booking.checkOutDate.getTime() - booking.checkInDate.getTime()) /
      (1000 * 60 * 60 * 24 * 30)
    );
    const stayPlan = `${months} Month${months !== 1 ? 's' : ''}`;

    return {
      stay_plan: stayPlan,
      start_date: booking.checkInDate.toISOString().split('T')[0],
      end_date: booking.checkOutDate.toISOString().split('T')[0],
      total_rent: `${booking.totalRent} SAR`,
      monthly_rent: `${booking.monthlyRent} SAR`,
      status: this.formatBookingStatus(booking.status),
    };
  }

  formatServicesUsed(services: ServiceUsage[]) {
    return services.map(service => ({
      service: service.serviceName,
      rent_amount: `${service.amount} SAR`,
      date: service.usageDate.toISOString().split('T')[0],
      payment_date: service.status === 'used' ? service.usageDate.toISOString().split('T')[0] : '',
      status: this.mapServiceStatus(service.status),
    }));
  }

  private formatBookingStatus(status: string): string {
    const mapping = {
      'pending': 'Pending',
      'confirmed': 'Active',
      'completed': 'Completed',
      'cancelled': 'Cancelled'
    };
    return mapping[status] || 'Active';
  }

  private mapServiceStatus(status: string): string {
    const mapping = {
      'used': 'Paid',
      'pending': 'Pending',
      'cancelled': 'Cancelled',
    };
    return mapping[status] || 'Unpaid';
  }

  convertToRoomTypeEnum(value: string): string {
    const mapping = {
      'Single': 'single',
      'Double': 'double',
      'double': 'double',
      'Standard': 'standard',
      'Deluxe': 'deluxe',
      'Twin': 'twin',
      'Suite': 'suite',
      'Executive Suite': 'executive_suite',
      'Executive': 'executive_suite',
      'Connecting Room': 'connecting_room',
      'Connecting': 'connecting_room'
    };
    return mapping[value] || 'standard';
  }

  convertToBedTypeEnum(value: string): string {
    const mapping = {
      'Twin': 'twin_beds',
      'twin': 'twin_beds',
      'Twin Beds': 'twin_beds',
      'Queen': 'queen_bed',
      'queen': 'queen_bed',
      'Queen Bed': 'queen_bed',
      'King': 'king_bed',
      'King Bed': 'king_bed',
      'Single': 'single_bed',
      'Single Bed': 'single_bed',
      'Extra': 'extra_bed',
      'Extra Bed': 'extra_bed',
      'Sofa': 'sofa_bed',
      'Sofa Bed': 'sofa_bed',
      'Bunk': 'bunk_bed',
      'Bunk Bed': 'bunk_bed'
    };
    return mapping[value] || 'queen_bed';
  }

  convertToPaymentMethodEnum(value: string): string {
    const mapping = {
      'Credit Card': 'credit_card',
      'credit card': 'credit_card',
      'CreditCard': 'credit_card',
      'Debit Card': 'debit_card',
      'debit card': 'debit_card',
      'DebitCard': 'debit_card',
      'Cash': 'cash',
      'Online Payment': 'online_payment',
      'online payment': 'online_payment',
      'OnlinePayment': 'online_payment',
      'Bank Transfer': 'bank_transfer',
      'bank transfer': 'bank_transfer',
      'BankTransfer': 'bank_transfer',
      'POS Terminal': 'pos_terminal',
      'POS': 'pos_terminal',
      'pos terminal': 'pos_terminal',
      'Loyalty Points': 'loyalty_points',
      'loyalty points': 'loyalty_points',
      'LoyaltyPoints': 'loyalty_points',
      'Corporate Billing': 'corporate_billing',
      'corporate billing': 'corporate_billing',
      'CorporateBilling': 'corporate_billing'
    };

    const validDbValues = [
      'credit_card', 'debit_card', 'cash', 'online_payment',
      'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'
    ];

    if (validDbValues.includes(value)) {
      return value;
    }

    return mapping[value] || 'credit_card';
  }

  convertToVipStatusEnum(value: string): string {
    const mapping = {
      'Gold': 'vip_gold',
      'Silver': 'vip',
      'Bronze': 'vip',
      'Platinum': 'vip_platinum',
      'Diamond': 'corporate_vip',
      '': 'regular_guest'
    };
    return mapping[value] || 'regular_guest';
  }
}