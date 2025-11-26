import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany} from 'typeorm';

@Entity('rooms')
    export class Rooms{
        @PrimaryGeneratedColumn('uuid')
        id: string;

        @Column({ name: 'name_en', type: 'varchar', length: 255})
        nameEn: string;

        @Column({ name: 'name_ar', type: 'varchar', length: 255})
        nameAr: string;

        @Column({ name: 'building', type: 'varchar', length:50})
        building: string //el_souq or garden

        @Column({ name: 'room_type', type: 'varchar', length:50})
        roomType: string // 'single' , double or twin

        @Column({ name: 'max_guests', type: 'int'})
        maxGuests: number

        @Column({ name: 'room_count', type: 'int', default: 1})
        roomCount: number;

        @Column({ name: 'is_available', type: 'boolean', default: true})
        isAvailable: boolean;

        @Column({ name: 'season', type: 'varchar', length: 20, default: 'medium'})
        season: string; // low , high , medium

        @Column({ name: 'price_usd', type: 'decimal', precision: 10, scale: 2})
        priceUsd: number;

        @Column({ name: 'price_sar', type: 'decimal', precision: 10, scale: 2})
        priceSar: number;

        @Column({ name: 'currency_sar_ar', type: 'varchar', length: 20, default: 'ر.س'})
        currencySarAr

        @Column({ name: 'currency_sar_en', type: 'varchar', length: 20, default: 'SAR'})
        currencySarEn

        @Column({ name: 'currency_usd_en', type: 'varchar', length: 20, default: 'USD'})
        currencyUSDEn

        @Column({ name: 'currency_usd_ar', type: 'varchar', length: 20, default: 'دولار'})
        currencyUSDAr

        @Column({ name: 'main_image', type: 'varchar', length: 500})
        mainImage: string;

        @Column({ name: 'show_dosh', type: 'boolean', default: false})
        showDosh: boolean;

        @Column({ name: 'show_screen', type: 'boolean', default: false})
        showScreen: boolean;

        @Column({ name: 'show_wifi', type: 'boolean', default: false})
        showWifi: boolean;

        @Column({ name: 'is_active', type: 'boolean', default: true})
        isActive: boolean;

        @CreateDateColumn({ name: 'created_at'})
        createdAt: Date;

        @UpdateDateColumn({ name: 'updatedAt'})
        updatedAt: Date;
}