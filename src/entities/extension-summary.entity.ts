import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('extension_summaries')
export class ExtensionSummary extends BaseEntity {
  @Column({ type: 'bigint' })
  user_id: number;

  @Column()
  task_id: string;

  @Column({ type: 'longtext', nullable: true })
  summary?: string;
}
