import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('activity_log')
export class ActivityLog extends BaseEntity {
  @Column({ nullable: true })
  log_name?: string;

  @Column({ type: 'text' })
  log_description: string;

  @Column({ nullable: true })
  subject_type?: string;

  @Column({ nullable: true })
  event_name?: string;

  @Column({ type: 'bigint', nullable: true })
  subject_id?: number;

  @Column({ nullable: true })
  causer_type?: string;

  @Column({ type: 'bigint', nullable: true })
  causer_id?: number;

  @Column({ type: 'json', nullable: true })
  log_properties?: any;

  @Column({ nullable: true })
  batch_uuid?: string;
}
