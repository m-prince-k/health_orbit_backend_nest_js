import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('extension_records')
export class ExtensionRecord extends BaseEntity {
  @Column({ type: 'bigint', nullable: true })
  user_id?: number;

  @Column({ type: 'bigint', nullable: true })
  task_id?: number;

  @Column({ nullable: true })
  file_name?: string;

  @Column({ type: 'longtext', nullable: true })
  transcript_text?: string;

  @Column({ type: 'longtext', nullable: true })
  optimized_transcript?: string;

  @Column({ type: 'longtext', nullable: true })
  summary?: string;
}
