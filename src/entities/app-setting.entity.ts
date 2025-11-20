import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('app_settings')
export class AppSetting extends BaseEntity {
  @Column({ nullable: true })
  setting_name?: string;

  @Column({ nullable: true })
  setting_value?: string;

  @Column({ type: 'tinyint', default: 0 })
  web_value: boolean;

  @Column({ nullable: true })
  created_by_id?: number;
}
