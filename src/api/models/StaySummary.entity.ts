    import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User.entity';

@Entity('stay_summaries')
export class StaySummary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, (user) => user.staySummaries)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'stay_plan', nullable: true })
  stayPlan: string;

  @Column({ name: 'start_date', nullable: true })
  startDate: Date;

  @Column({ name: 'end_date', nullable: true })
  endDate: Date;

  @Column({
    name: 'total_rent',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  totalRent: number;

  @Column({
    name: 'monthly_rent',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  monthlyRent: number;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    default: 'inactive',
  })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}