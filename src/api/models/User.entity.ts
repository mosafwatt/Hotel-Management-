import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, OneToOne } from 'typeorm';
import { RefreshToken } from './RefreshToken.entity';
import { BookingPreferences } from './BookingPreferences.entity';
import { Booking } from './Booking.entity';
import { Cart } from './Cart.entity';
import { StaySummary } from './StaySummary.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'full_name', type: 'varchar', length: 255 })
  fullName: string;

  @Column({ name: 'mobile_number', type: 'varchar', length: 20 })
  mobileNumber: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ name: 'profile_image', type: 'varchar', length: 500, nullable: true })
  profileImage: string;

  @Column({ type: 'enum', enum: ['male', 'female'], nullable: true })
  gender: 'male' | 'female';

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth: Date;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nationality: string;

  @Column({ name: 'passport_id', type: 'varchar', length: 50, nullable: true })
  passportId: string;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @Column({ name: 'loyalty_program_id', type: 'varchar', length: 50, nullable: true })
  loyaltyProgramId: string;

  @Column({
    name: 'profile_status',
    type: 'enum',
    enum: ['active', 'inactive'],
    default: 'active'
  })
  profileStatus: 'active' | 'inactive';

  @Column({
    name: 'vip_status',
    type: 'enum',
    enum: ['regular_guest', 'vip', 'vip_gold', 'vip_platinum', 'corporate_vip', 'high_profile'],
    default: 'regular_guest'
  })
  vipStatus: 'regular_guest' | 'vip' | 'vip_gold' | 'vip_platinum' | 'corporate_vip' | 'high_profile';

  @Column({ name: 'otp_code', type: 'varchar', length: 10, nullable: true })
  otpCode: string;

  @Column({ name: 'otp_expiry', type: 'timestamp', nullable: true })
  otpExpiry: Date;

  @Column({
    name: 'secondary_contact_number',
    type: 'varchar',
    length: 20,
    nullable: true
  })
  secondaryContactNumber: string;

  @Column({
    name: 'secondary_email',
    type: 'varchar',
    length: 255,
    nullable: true
  })
  secondaryEmail: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => RefreshToken, (refreshToken) => refreshToken.user)
  refreshTokens: RefreshToken[];

  @OneToOne(() => BookingPreferences, (preferences) => preferences.user)
  bookingPreferences: BookingPreferences;

  @OneToMany(() => StaySummary, (staySummary) => staySummary.user)
  staySummaries: StaySummary[];

  @OneToMany(() => Booking, (booking) => booking.user)
  bookings: Booking[];

  @OneToMany(() => Cart, (cart) => cart.user)
  cartItems: Cart[];
}