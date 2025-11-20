import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('email_queues')
export class EmailQueue extends BaseEntity {
  @Column({ name: 'email' })
  email: string;

  @Column({ type: 'text', nullable: true, name: 'data' })
  data?: string;

  @Column({ nullable: true, name: 'mailable_class' })
  mailable_class?: string;

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  error_message?: string;

  @Column({ type: 'int', default: 0, name: 'attempts' })
  attempts: number;

  @Column({ type: 'int', default: 0, name: 'status' })
  status: number;

  @Column({ nullable: true, name: 'type' })
  type?: string;
}
