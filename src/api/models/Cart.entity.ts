import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.entity';
import { Rooms } from './Room.entity';
import { Package } from './Package.entity';

@Entity('carts')
export class Cart {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'room_id', type: 'uuid', nullable: true })
  roomId: string;

  @Column({ name: 'package_id', type: 'uuid', nullable: true })
  packageId: string;

  @Column({
    name: 'item_type',
    type: 'enum',
    enum: ['room', 'package']
  })
  itemType: 'room' | 'package';

  @Column({ name: 'quantity', type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'price_sar', type: 'decimal', precision: 10, scale: 2 })
  priceSar: number;

  @Column({ name: 'price_usd', type: 'decimal', precision: 10, scale: 2 })
  priceUsd: number;

  @Column({ name: 'currency', type: 'varchar', length: 10, default: 'SAR' })
  currency: string;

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

  @ManyToOne(() => Package, (pkg) => pkg.id)
  @JoinColumn({ name: 'package_id' })
  package: Package;
}