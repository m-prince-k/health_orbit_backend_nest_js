import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('countries')
export class Country extends BaseEntity {
  @Column({ unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ nullable: true })
  country_code?: string;

  @Column({ nullable: true })
  flag_image?: string;

  @Column({ nullable: true })
  time_zone?: string;

  @Column({ nullable: true })
  dial_code?: string;

  @Column({ type: 'int', default: 0 })
  state_id: number;

  @Column({ type: 'int', default: 0 })
  type_id: number;
}
