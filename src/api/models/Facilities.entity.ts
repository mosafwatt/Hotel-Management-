import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('facilities')
export class Facility {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'facility_type', type: 'varchar', length: 50 })
    @Index()
    facilityType: string;

    @Column({ name: 'title_en', type: 'varchar', length: 255 })
    titleEn: string;

    @Column({ name: 'title_ar', type: 'varchar', length: 255 })
    titleAr: string;

    @Column({
        name: 'options',
        type: 'jsonb',
        nullable: true,
        default: '[]'
    })
    options: Array<{
        id: string;
        titleEn: string;
        titleAr: string;
        values?: string;
    }>;

    @Column({ name: 'category', type: 'varchar', length: 100, nullable: true })
    category: string;

    @Column({ name: 'service_type', type: 'varchar', length: 50, nullable: true })
    serviceType: string;

    @Column({ name: 'is_active', type: 'boolean', default: true })
    isActive: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}