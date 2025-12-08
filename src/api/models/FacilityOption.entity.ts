import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Facility } from './Facilities.entity';

@Entity('facility_options')
export class FacilityOption {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'facility_id', type: 'uuid' })
  facilityId: string;

  @Column({ name: 'title_en', type: 'varchar', length: 255 })
  titleEn: string;

  @Column({ name: 'title_ar', type: 'varchar', length: 255 })
  titleAr: string;

  @Column({ name: 'price_sar', type: 'decimal', precision: 10, scale: 2, nullable: true })
  priceSar: number;

  @Column({ name: 'description_en', type: 'text', nullable: true })
  descriptionEn: string;

  @Column({ name: 'description_ar', type: 'text', nullable: true })
  descriptionAr: string;

  @Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable: boolean;

  @Column({ name: 'order_index', type: 'int', default: 0 })
  orderIndex: number;

  @ManyToOne(() => Facility, (facility) => facility.options)
  @JoinColumn({ name: 'facility_id' })
  facility: Facility;
}