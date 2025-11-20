import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('event_logs')
export class EventLog extends BaseEntity {
  @Column({ nullable: true })
  ip_address?: string;

  @Column({ nullable: true })
  user_agent?: string;

  @Column({ nullable: true })
  endpoint_url?: string;

  @Column({ nullable: true })
  request_data?: string;

  @Column({ type: 'json', nullable: true })
  response_data?: any;

  @Column({ type: 'bigint', nullable: true })
  created_by_id?: number;
}
