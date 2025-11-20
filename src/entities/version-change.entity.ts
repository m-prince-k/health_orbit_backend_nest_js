import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('version_changes')
export class VersionChange extends BaseEntity {
  @Column()
  version: string;

  @Column()
  platform: string;

  @Column({ type: 'longtext' })
  changeLog: string;

  @Column({ type: 'tinyint', default: 0 })
  notifyUsers: boolean;

  @Column({ nullable: true })
  notifyMessage?: string;

  @Column({ type: 'int', default: 1 })
  notifyDurationDays: number;
}
