import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('abbreviations')
export class Abbreviation extends BaseEntity {
  @Column({ nullable: true })
  abbr?: string;

  @Column({ type: 'text', nullable: true })
  definition?: string;

  @Column({ type: 'bigint', default: 1 })
  state_id: number;

  @Column({ type: 'bigint', default: 0 })
  type_id: number;

  @Column({ type: 'bigint', nullable: true })
  promptId?: number;

  @Column({ type: 'bigint', nullable: true })
  created_by_id?: number;
}
