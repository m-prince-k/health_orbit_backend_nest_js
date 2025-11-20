import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { User } from './user.entity';

@Entity('password_histories')
export class PasswordHistory extends BaseEntity {
  @Column({ type: 'bigint' })
  created_by_id: number;

  @Column()
  password_hash: string;

  // Relationships
  @ManyToOne(() => User, (user) => user.passwordHistories)
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User | null;
}
