import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable, OneToMany } from 'typeorm';
import { Building } from './Building.entity';
import { Facility } from './Facilities.entity';
import { Cart } from './Cart.entity';
import { Booking } from './Booking.entity';

@Entity('packages')
export class Package {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name_en', type: 'varchar', length: 255, nullable: true })
  nameEn: string;

  @Column({ name: 'name_ar', type: 'varchar', length: 255, nullable: true })
  nameAr: string;

    @Column({
    name: 'bed_type',
    type: 'enum',
    enum: ['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed'],
    nullable: true
  })
  bedType: 'single_bed' | 'twin_beds' | 'queen_bed' | 'king_bed' | 'extra_bed' | 'sofa_bed' | 'bunk_bed';

  @Column({ name: 'description_en', type: 'varchar', length: 500 })
  descriptionEn: string;

  @Column({ name: 'description_ar', type: 'varchar', length: 500 })
  descriptionAr: string;

  @Column({ name: 'price_sar', type: 'decimal', precision: 10, scale: 2 })
  priceSar: number;

  @Column({ name: 'price_usd', type: 'decimal', precision: 10, scale: 2 })
  priceUsd: number;

  @Column({ name: 'currency_sar_ar', type: 'varchar', length: 20, default: 'ر.س' })
  currencySarAr: string;

  @Column({ name: 'currency_sar_en', type: 'varchar', length: 20, default: 'SAR' })
  currencySarEn: string;

  @Column({ name: 'currency_usd_ar', type: 'varchar', length: 20, default: 'دولار' })
  currencyUSDAr: string;

  @Column({ name: 'currency_usd_en', type: 'varchar', length: 20, default: 'USD' })
  currencyUSDEn: string;

  @Column({ name: 'image', type: 'varchar', length: 500 })
  image: string;

  @Column({ name: 'badge', type: 'varchar', length: 100, nullable: true })
  badge: string;

  @Column({ name: 'offer_kind_en', type: 'varchar', length: 255, nullable: true })
  offerKindEn: string;

  @Column({ name: 'offer_kind_ar', type: 'varchar', length: 255, nullable: true })
  offerKindAr: string;

  @Column({ name: 'packages_en', type: 'varchar', length: 500, nullable: true })
  packagesEn: string;

  @Column({ name: 'packages_ar', type: 'varchar', length: 500, nullable: true })
  packagesAr: string;

  @Column({ name: 'duration_months', type: 'int', default: 1 })
  durationMonths: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Building, (building) => building.packages)
  @JoinColumn({ name: 'building_type', referencedColumnName: 'type' })
  building: Building;

  @Column({ name: 'building_type', type: 'varchar', length: 50 })
  buildingType: string;

  @ManyToMany(() => Facility)
  @JoinTable({
    name: 'package_facilities',
    joinColumn: {
      name: 'package_id',
      referencedColumnName: 'id'
    },
    inverseJoinColumn: {
      name: 'facility_id',
      referencedColumnName: 'id'
    }
  })
  facilities: Facility[];

  @OneToMany(() => Cart, (cart) => cart.package)
  cartItems: Cart[];

  @ManyToMany(() => Booking, (booking) => booking.packages)
  bookings: Booking[];
}