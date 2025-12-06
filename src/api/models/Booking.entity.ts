import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.entity';
import { Rooms } from './Room.entity';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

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
  stayPlan: string; // e.g., "3 Months"

  @Column({ name: 'monthly_rent', type: 'decimal', precision: 10, scale: 2 })
  monthlyRent: number;

  @Column({ name: 'total_rent', type: 'decimal', precision: 10, scale: 2 })
  totalRent: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending',
  })
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';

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
}