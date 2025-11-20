import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('settings')
export class Setting extends BaseEntity {
  @Column()
  name: string;

  @Column()
  value: string;

  @Column({ type: 'bigint' })
  created_by_id: number;
}
