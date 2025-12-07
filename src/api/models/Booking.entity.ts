import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable } from 'typeorm';
import { User } from './User.entity';
import { Rooms } from './Room.entity';
import { Package } from './Package.entity';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'booking_reference', type: 'varchar', length: 50, unique: true })
  bookingReference: string;

  @Column({ name: 'room_id', type: 'uuid' })
  roomId: string;

  @Column({ name: 'check_in_date', type: 'timestamp' })
  checkInDate: Date;

  @Column({ name: 'check_out_date', type: 'timestamp' })
  checkOutDate: Date;

  @Column({ name: 'number_of_guests', type: 'int', default: 1 })
  numberOfGuests: number;

  @Column({ name: 'number_of_children', type: 'int', default: 0 })
  numberOfChildren: number;

  @Column({ name: 'stay_plan', type: 'varchar', length: 50 })
  stayPlan: string;

  @Column({ name: 'monthly_rent', type: 'decimal', precision: 10, scale: 2 })
  monthlyRent: number;

  @Column({ name: 'total_rent', type: 'decimal', precision: 10, scale: 2 })
  totalRent: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'],
    default: 'pending',
  })
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';

  @Column({ name: 'currency', type: 'varchar', length: 10, default: 'SAR' })
  currency: string;

  @Column({ name: 'special_requests', type: 'text', nullable: true })
  specialRequests: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.bookings)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Rooms, (room) => room.bookings)
  @JoinColumn({ name: 'room_id' })
  room: Rooms;

  @ManyToMany(() => Package)
  @JoinTable({
    name: 'booking_packages',
    joinColumn: {
      name: 'booking_id',
      referencedColumnName: 'id'
    },
    inverseJoinColumn: {
      name: 'package_id',
      referencedColumnName: 'id'
    }
  })
  packages: Package[];
}