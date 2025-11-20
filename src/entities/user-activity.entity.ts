import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('user_activity')
export class UserActivity extends BaseEntity {
  @Column({ nullable: true })
  ip_address?: string;

  @Column({ type: 'text', nullable: true })
  user_agent?: string;

  @Column({ type: 'timestamp', nullable: true })
  loggedin_at?: Date;

  @Column({ type: 'tinyint', default: 0 })
  login_successful: boolean;

  @Column({ type: 'timestamp', nullable: true })
  loggedout_time?: Date;

  @Column({ type: 'tinyint', default: 0 })
  cleared_by_user: boolean;

  @Column({ type: 'bigint', default: 1 })
  state_id: number;

  @Column({ type: 'bigint', default: 0 })
  type_id: number;

  @Column({ type: 'bigint', nullable: true })
  model_id?: number;

  @Column({ nullable: true })
  model_type?: string;

  @Column({ type: 'json', nullable: true })
  location?: any;

  @Column({ type: 'text', nullable: true })
  device_details?: string;
}
