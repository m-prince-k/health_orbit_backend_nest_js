import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { Template } from './template.entity';
import { User } from './user.entity';

@Entity('user_template_access')
export class UserTemplateAccess extends BaseEntity {
  @Column({ type: 'bigint', nullable: true })
  template_id?: number;

  @Column({ type: 'bigint', nullable: true })
  user_id?: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  access_type?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  visibility_type?: string;

  @Column({ type: 'json', nullable: true })
  specialities?: any;

  @Column({ type: 'json', nullable: true })
  organisations?: any;

  @Column({ type: 'json', nullable: true })
  visibility_to?: any;

  @Column({ type: 'json', nullable: true })
  restricted_to?: any;

  @Column({ type: 'boolean', default: false, nullable: true })
  favorite?: boolean;

  // Relationships
  @ManyToOne(() => Template, (template) => template.user_template_accesses, { nullable: true })
  @JoinColumn({ name: 'template_id' })
  template?: Template;

  @ManyToOne(() => User, (user) => user.userTemplateAccessesForUser, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: User;
}
