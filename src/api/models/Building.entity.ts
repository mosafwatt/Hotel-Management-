import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Rooms } from './Room.entity';
import { Package } from './Package.entity'; 

@Entity('buildings')
export class Building {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'varchar',
    length: 50,
    unique: true // Add unique constraint
  })
  type: string; // 'el_souq' or 'garden'

  @Column({ name: 'name_en', type: 'varchar', length: 255 })
  nameEn: string;

  @Column({ name: 'name_ar', type: 'varchar', length: 255 })
  nameAr: string;

  @Column({ name: 'description_en', type: 'text' })
  descriptionEn: string;

  @Column({ name: 'description_ar', type: 'text' })
  descriptionAr: string;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl: string;

  @Column({ name: 'offer_kind_en', type: 'varchar', length: 255, nullable: true })
  offerKindEn: string;

  @Column({ name: 'offer_kind_ar', type: 'varchar', length: 255, nullable: true })
  offerKindAr: string;

  @Column({ name: 'packages_en', type: 'text', nullable: true })
  packagesEn: string; // This is a text field, not a relation

  @Column({ name: 'packages_ar', type: 'text', nullable: true })
  packagesAr: string; // This is a text field, not a relation

  @Column({ name: 'badge', type: 'varchar', length: 100, nullable: true })
  badge: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Rooms, (room) => room.building)
  rooms: Rooms[];

  // ADD THIS RELATION for packages
  @OneToMany(() => Package, (pkg) => pkg.building)
  packages: Package[];
}