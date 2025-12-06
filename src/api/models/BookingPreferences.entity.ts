import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { User } from './User.entity';

@Entity('booking_preferences')
export class BookingPreferences {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({
    name: 'room_type_preference',
    type: 'enum',
    enum: ['single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room'],
    nullable: true
  })
  roomTypePreference: 'single' | 'double' | 'standard' | 'deluxe' | 'twin' | 'suite' | 'executive_suite' | 'connecting_room';

  @Column({
    name: 'bed_type_preference',
    type: 'enum',
    enum: ['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed'],
    nullable: true
  })
  bedTypePreference: 'single_bed' | 'twin_beds' | 'queen_bed' | 'king_bed' | 'extra_bed' | 'sofa_bed' | 'bunk_bed';

  @Column({
    name: 'payment_method_preference',
    type: 'enum',
    enum: ['credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'],
    nullable: true
  })
  paymentMethodPreference: 'credit_card' | 'debit_card' | 'cash' | 'online_payment' | 'bank_transfer' | 'pos_terminal' | 'loyalty_points' | 'corporate_billing';

  @Column({ name: 'smoking_preference', type: 'boolean', default: false })
  smokingPreference: boolean;

  @Column({ name: 'preferred_floor_level', type: 'int', nullable: true })
  preferredFloorLevel: number;

  @Column({
 name: 'vip_status',
  type: 'enum',
   enum: ['regular_guest', 'silver', 'gold', 'platinum', 'diamond', 'high_profile'],
   default: 'regular_guest',
   nullable: true
  })
  vipStatus: 'regular_guest' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'high_profile';

  @Column({ name: 'accessibility_needs', type: 'text', nullable: true })
  accessibilityNeeds: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

@Column({ name: 'special_request', type: 'jsonb', nullable: true })
  specialRequests: {
    early_check_in: boolean;
    late_check_out: boolean;
    baby_crib: boolean;
    extra_bed: boolean;
    connecting_rooms: boolean;
    high_floor: boolean;
    low_floor: boolean;
    extra_pillows: boolean;
  };

  @OneToOne(() => User, (user) => user.bookingPreferences)
  @JoinColumn({ name: 'user_id' })
  user: User;
}