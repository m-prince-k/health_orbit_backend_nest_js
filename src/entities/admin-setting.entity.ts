import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('admin_settings')
export class AdminSetting extends BaseEntity {
  @Column({ unique: true })
  admin_setting_key: string;

  @Column({ type: 'text', nullable: true })
  admin_setting_value?: string;

  @Column({ type: 'json', nullable: true })
  admin_setting_meta_data?: any;
}
