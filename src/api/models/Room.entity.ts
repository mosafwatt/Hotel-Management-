import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable } from 'typeorm';
import { Building } from './Building.entity';
import { Facility } from './Facilities.entity';
import { Booking } from './Booking.entity';
import { Cart } from './Cart.entity';

@Entity('rooms')
export class Rooms {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name_en', type: 'varchar', length: 255 })
  nameEn: string;

  @Column({ name: 'name_ar', type: 'varchar', length: 255 })
  nameAr: string;

  @Column({ name: 'building_type', type: 'varchar', length: 50 })
  buildingType: string;

  @Column({
    name: 'room_type',
    type: 'enum',
    enum: ['single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room'],
    default: 'standard'
  })
  roomType: 'single' | 'double' | 'standard' | 'deluxe' | 'twin' | 'suite' | 'executive_suite' | 'connecting_room';

  @Column({
    name: 'bed_type',
    type: 'enum',
    enum: ['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed'],
    default: 'queen_bed'
  })
  bedType: 'single_bed' | 'twin_beds' | 'queen_bed' | 'king_bed' | 'extra_bed' | 'sofa_bed' | 'bunk_bed';

  @Column({ name: 'max_guests', type: 'int' })
  maxGuests: number;

  @Column({ name: 'room_count', type: 'int', default: 1 })
  roomCount: number;

  @Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable: boolean;

  @Column({ name: 'season', type: 'varchar', length: 20, default: 'medium' })
  season: string;

  @Column({ name: 'price_sar', type: 'decimal', precision: 10, scale: 2 })
  priceSar: number;

  @Column({ name: 'price_usd', type: 'decimal', precision: 10, scale: 2 })
  priceUsd: number;

  @Column({ name: 'currency_sar_ar', type: 'varchar', length: 20, default: 'ر.س' })
  currencySarAr: string;

  @Column({ name: 'currency_sar_en', type: 'varchar', length: 20, default: 'SAR' })
  currencySarEn: string;

  @Column({ name: 'currency_usd_en', type: 'varchar', length: 20, default: 'USD' })
  currencyUSDEn: string;

  @Column({ name: 'currency_usd_ar', type: 'varchar', length: 20, default: 'دولار' })
  currencyUSDAr: string;

  @Column({ name: 'main_image', type: 'varchar', length: 500 })
  mainImage: string;

  @Column({ name: 'show_dosh', type: 'boolean', default: false })
  showDosh: boolean;

  @Column({ name: 'show_screen', type: 'boolean', default: false })
  showScreen: boolean;

  @Column({ name: 'show_wifi', type: 'boolean', default: false })
  showWifi: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Building, (building) => building.rooms)
  @JoinColumn({ name: 'building_type', referencedColumnName: 'type' })
  building: Building;

  @ManyToMany(() => Facility)
  @JoinTable({
    name: 'room_facilities',
    joinColumn: {
      name: 'room_id',
      referencedColumnName: 'id'
    },
    inverseJoinColumn: {
      name: 'facility_id',
      referencedColumnName: 'id'
    }
  })
  facilities: Facility[];

  @OneToMany(() => Booking, (booking) => booking.room)
  bookings: Booking[];

  @OneToMany(() => Cart, (cart) => cart.room)
  cartItems: Cart[];
}