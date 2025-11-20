import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('web_versioning')
export class WebVersioning extends BaseEntity {
  @Column({ nullable: true })
  version?: string;

  @Column({ type: 'int', nullable: true })
  type?: number;
}
