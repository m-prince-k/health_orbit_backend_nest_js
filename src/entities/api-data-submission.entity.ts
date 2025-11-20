import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('api_data_submissions')
export class ApiDataSubmission extends BaseEntity {
  @Column({ type: 'bigint' })
  transcription_id: number;

  @Column({ nullable: true })
  task_id?: string;

  @Column({
    type: 'enum',
    enum: ['pending', 'success', 'failed'],
    default: 'pending',
  })
  status: 'pending' | 'success' | 'failed';

  @Column({ type: 'text', nullable: true })
  response_data?: string;

  @Column({ type: 'text', nullable: true })
  error_message?: string;

  @Column({ type: 'timestamp', nullable: true })
  submitted_at?: Date;

  @Column({ type: 'timestamp', nullable: true })
  processed_at?: Date;

  @Column({ type: 'bigint', nullable: true })
  user_id?: number;

  @Column({ type: 'bigint', nullable: true })
  organization_id?: number;

  @Column({ type: 'text', nullable: true })
  url_path?: string;
}
