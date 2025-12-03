import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { User } from './User.entity';

@Entity('profiles')
export class Profile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'guest_id', type: 'varchar', length: 50, unique: true })
  guestId: string;

  @OneToOne(() => User, { eager: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'full_name', type: 'varchar', length: 255 })
  fullName: string;

  @Column({ name: 'gender', type: 'enum', enum: ['male', 'female'], nullable: true })
  gender: 'male' | 'female';

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth: Date;

  @Column({ name: 'nationality', type: 'varchar', length: 100, nullable: true })
  nationality: string;

  @Column({ name: 'passport_number', type: 'varchar', length: 50, nullable: true })
  passportNumber: string;

  @Column({ name: 'id_number', type: 'varchar', length: 50, nullable: true })
  idNumber: string;

  @Column({ name: 'contact_number', type: 'varchar', length: 20 })
  contactNumber: string;

  @Column({ name: 'email_address', type: 'varchar', length: 255, unique: true })
  emailAddress: string;

  // System Metadata
  @CreateDateColumn({ name: 'profile_created_at' })
  profileCreatedAt: Date;

  @UpdateDateColumn({ name: 'last_updated_at' })
  lastUpdatedAt: Date;

  @Column({
    name: 'profile_status',
    type: 'enum',
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  })
  profileStatus: 'active' | 'inactive' | 'suspended';
}