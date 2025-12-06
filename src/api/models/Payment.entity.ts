import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.entity';
import { Booking } from './Booking.entity';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'booking_id', type: 'uuid', nullable: true })
  bookingId: string;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: ['credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing']
  })
  paymentMethod: 'credit_card' | 'debit_card' | 'cash' | 'online_payment' | 'bank_transfer' | 'pos_terminal' | 'loyalty_points' | 'corporate_billing';
  
  @Column({ name: 'card_holder_name', type: 'varchar', length: 255, nullable: true })
  cardHolderName: string;

  @Column({ name: 'card_last_four', type: 'varchar', length: 4, nullable: true })
  cardLastFour: string;

  @Column({ name: 'billing_address', type: 'text', nullable: true })
  billingAddress: string;

  @Column({ name: 'deposit_required', type: 'boolean', default: false })
  depositRequired: boolean;

  @Column({ name: 'deposit_amount', type: 'decimal', precision: 10, scale: 2, nullable: true })
  depositAmount: number;

  @Column({ name: 'amount', type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'SAR' })
  currency: string;

  @Column({ name: 'status', type: 'enum', enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' })
  status: 'pending' | 'completed' | 'failed' | 'refunded';

  @Column({ name: 'payment_date', type: 'timestamp' })
  paymentDate: Date;

  @Column({ name: 'transaction_id', type: 'varchar', length: 100, nullable: true })
  transactionId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.id)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Booking, (booking) => booking.id)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;
}