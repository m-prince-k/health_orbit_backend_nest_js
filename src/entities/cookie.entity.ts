import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('cookies')
export class Cookie extends BaseEntity {
  @Column({ nullable: true })
  cookie_id?: string;

  @Column({ nullable: true })
  cookie_value?: string;
}
