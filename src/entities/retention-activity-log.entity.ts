import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('retention_activity_log')
export class RetentionActivityLog extends BaseEntity {
  @Column({ nullable: true, name: 'log_name' })
  log_name?: string;

  @Column({ type: 'text', name: 'description' })
  description: string;

  @Column({ nullable: true, name: 'subject_type' })
  subject_type?: string;

  @Column({ type: 'bigint', nullable: true, name: 'subject_id' })
  subject_id?: number;

  @Column({ nullable: true, name: 'causer_type' })
  causer_type?: string;

  @Column({ type: 'bigint', nullable: true, name: 'causer_id' })
  causer_id?: number;

  @Column({ type: 'json', nullable: true, name: 'properties' })
  properties?: any;

  @Column({ nullable: true, name: 'batch_uuid' })
  batch_uuid?: string;
}
