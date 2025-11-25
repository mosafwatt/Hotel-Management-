import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany} from 'typeorm';

@Entity('rooms')
    export class Rooms{
        @PrimaryGeneratedColumn('uuid')
        id: string;

        @Column({ name: 'name_en', type: 'varchar', length: 255})
        nameEn: string;

        @Column({ name: 'name_ar', type: 'varchar', length: 255})
        nameAr: string;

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