import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('languages')
export class Language extends BaseEntity {
  @Column({ nullable: true })
  code?: string;

  @Column({ nullable: true })
  name?: string;
}
