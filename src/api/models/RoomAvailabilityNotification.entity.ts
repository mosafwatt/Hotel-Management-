import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.entity';
import { Rooms } from './Room.entity';

@Entity('room_availability_notifications')
export class RoomAvailabilityNotification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'room_id', type: 'uuid' })
  roomId: string;

  @Column({ name: 'notification_date', type: 'timestamp' })
  notificationDate: Date; // When the room is expected to be available

  @Column({
    name: 'status',
    type: 'enum',
    enum: ['pending', 'notified_1month', 'notified_3weeks', 'notified_2weeks', 'notified_1week', 'notified_2days', 'available', 'expired'],
    default: 'pending'
  })
  status: 'pending' | 'notified_1month' | 'notified_3weeks' | 'notified_2weeks' | 'notified_1week' | 'notified_2days' | 'available' | 'expired';

  @Column({ name: 'send_countdown', type: 'boolean', default: true })
  sendCountdown: boolean;

  @Column({ name: 'language', type: 'varchar', length: 10, default: 'en' })
  language: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.id)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Rooms, (room) => room.id)
  @JoinColumn({ name: 'room_id' })
  room: Rooms;
}