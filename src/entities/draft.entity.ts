import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('drafts')
export class Draft extends BaseEntity {
  @Column({ type: 'bigint' })
  doctor_id: number;

  @Column({ type: 'longtext' })
  s3_link: string;
}
