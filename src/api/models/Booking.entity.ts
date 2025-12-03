import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { User } from './User.entity';
import { Rooms } from './Room.entity';
import { Package } from './Package.entity';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'booking_reference', type: 'varchar', length: 50, unique: true })
  bookingReference: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'checkin_month', type: 'date' })
  checkinMonth: Date;

  @Column({ name: 'checkout_month', type: 'date' })
  checkoutMonth: Date;

  @Column({ name: 'number_of_months', type: 'int' })
  numberOfMonths: number;

  @Column({ name: 'number_of_guests', type: 'int' })
  numberOfGuests: number;

  @Column({
    name: 'booking_status',
    type: 'enum',
    enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'],
    default: 'pending'
  })
  bookingStatus: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';

  @Column({ name: 'total_amount', type: 'decimal', precision: 10, scale: 2 })
  totalAmount: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'SAR' })
  currency: string;

  @Column({ name: 'special_requests', type: 'text', nullable: true })
  specialRequests: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => BookingRoom, bookingRoom => bookingRoom.booking)
  bookingRooms: BookingRoom[];

  @OneToMany(() => BookingPackage, bookingPackage => bookingPackage.booking)
  bookingPackages: BookingPackage[];
}

@Entity('booking_rooms')
export class BookingRoom {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Booking, booking => booking.bookingRooms)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ name: 'booking_id' })
  bookingId: string;

  @ManyToOne(() => Rooms)
  @JoinColumn({ name: 'room_id' })
  room: Rooms;

  @Column({ name: 'room_id' })
  roomId: string;

  @Column({ name: 'quantity', type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'price_per_month', type: 'decimal', precision: 10, scale: 2 })
  pricePerMonth: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

@Entity('booking_packages')
export class BookingPackage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Booking, booking => booking.bookingPackages)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ name: 'booking_id' })
  bookingId: string;

  @ManyToOne(() => Package)
  @JoinColumn({ name: 'package_id' })
  package: Package;

  @Column({ name: 'package_id' })
  packageId: string;

  @Column({ name: 'quantity', type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'price', type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}