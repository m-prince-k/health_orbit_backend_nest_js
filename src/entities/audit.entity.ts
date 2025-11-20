import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { User } from './user.entity';

@Entity('audits')
export class Audit extends BaseEntity {
  @Column({ nullable: true })
  user_type?: string;

  @Column({ type: 'bigint', nullable: true })
  user_id?: number;

  @Column()
  event_name: string;

  @Column({ nullable: true })
  action?: string;

  @Column({ nullable: true })
  auditable_type?: string;

  @Column({ type: 'bigint', nullable: true })
  auditable_id?: number;

  @Column({ type: 'longtext', nullable: true })
  old_values?: string;

  @Column({ type: 'longtext', nullable: true })
  new_values?: string;

  @Column({ type: 'text', nullable: true })
  url_path?: string;

  @Column({ nullable: true })
  ip_address?: string;

  @Column({ nullable: true })
  user_agent?: string;

  @Column({ nullable: true })
  tags_data?: string;

  @Column({ nullable: true })
  source_type?: string;

  // Relationships
  @ManyToOne(() => User, (user) => user.audits)
  @JoinColumn({ name: 'user_id' })
  user?: User;
}
