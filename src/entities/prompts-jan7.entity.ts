import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('prompts_jan7')
export class PromptsJan7 extends BaseEntity {
  @Column({ unique: true })
  key: string;

  @Column({ type: 'text' })
  value: string;

  @Column({ nullable: true })
  type?: string;

  @Column({ type: 'int', default: 1 })
  state_id: number;

  @Column({ type: 'bigint' })
  created_by_id: number;

  @Column({ nullable: true })
  role?: string;

  @Column({ nullable: true })
  userId?: string;
}
