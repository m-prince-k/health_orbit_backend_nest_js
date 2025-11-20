import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('notifications')
export class Notification extends BaseEntity {
  @Column({ nullable: true, name: 'transcription_id' })
  transcription_id?: string;

  @Column({ nullable: true, name: 'created_by_id' })
  created_by_id?: string;

  @Column({ nullable: true, name: 'from_user_id' })
  from_user_id?: string;

  @Column({ nullable: true, name: 'to_user_id' })
  to_user_id?: string;

  @Column({ nullable: true, name: 'file_id' })
  file_id?: string;

  @Column({ type: 'int', default: 0, name: 'state_id' })
  state_id: number;

  @Column({ type: 'int', default: 0, name: 'type_id' })
  type_id: number;

  @Column({ type: 'longtext', nullable: true, name: 'notification_data' })
  notification_data?: string;

  @Column({ type: 'longtext', nullable: true, name: 'notification_response' })
  notification_response?: string;
}
