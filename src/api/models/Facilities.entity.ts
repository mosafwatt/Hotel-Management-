import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { FacilityOption } from './FacilityOption.entity';

export enum FacilityType {
  LAUNDRY_SERVICE = 'laundry_service',
  LUGGAGE_SERVICE = 'luggage_service',
  ROOM_SERVICE = 'room_service',
  AMENITIES = 'amenities',
  FOOD_BEVERAGES = 'food_beverages',
  HYGIENE_TOILETRIES = 'hygiene_toiletries'
}

export enum ServiceCategory {
  LAUNDRY_MEN = 'laundry_men',
  LAUNDRY_WOMEN = 'laundry_women',
  LAUNDRY_KIDS = 'laundry_kids',
  LAUNDRY_GENERAL = 'laundry_general'
}

export enum ServiceType {
  QUICK = 'quick',
  NORMAL = 'normal',
  DRY_WASHING = 'dry_washing',
  STEAM_WASHING = 'steam_washing',
  CLOTHES_IRONING = 'clothes_ironing'
}

@Entity('facilities')
export class Facility {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'facility_type',
    type: 'enum',
    enum: FacilityType
  })
  @Index()
  facilityType: FacilityType;

  @Column({ name: 'title_en', type: 'varchar', length: 255 })
  titleEn: string;

  @Column({ name: 'title_ar', type: 'varchar', length: 255 })
  titleAr: string;

  @Column({ name: 'icon', type: 'varchar', length: 100, nullable: true })
  icon: string;

  @Column({ name: 'price_sar', type: 'decimal', precision: 10, scale: 2, nullable: true })
  priceSar: number;

  @Column({ name: 'description_en', type: 'text', nullable: true })
  descriptionEn: string;

  @Column({ name: 'description_ar', type: 'text', nullable: true })
  descriptionAr: string;

  @Column({
    name: 'service_category',
    type: 'enum',
    enum: ServiceCategory,
    nullable: true
  })
  serviceCategory: ServiceCategory;

  @Column({
    name: 'service_type',
    type: 'enum',
    enum: ServiceType,
    nullable: true
  })
  serviceType: ServiceType;

  @Column({ name: 'parent_id', type: 'uuid', nullable: true })
  @Index()
  parentId: string;

  @Column({
    name: 'quantity',
    type: 'int',
    default: 1,
    nullable: true
  })
  quantity: number;

  @Column({
    name: 'has_quantity',
    type: 'boolean',
    default: false
  })
  hasQuantity: boolean;

  // Self-referencing relationship
  @ManyToOne(() => Facility, (facility) => facility.children)
  @JoinColumn({ name: 'parent_id' })
  parent: Facility;

  @OneToMany(() => Facility, (facility) => facility.parent)
  children: Facility[];

  @Column({ name: 'order_index', type: 'int', default: 0 })
  orderIndex: number;

  @Column({ name: 'has_options', type: 'boolean', default: false })
  hasOptions: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => FacilityOption, (option) => option.facility)
  options: FacilityOption[];
}