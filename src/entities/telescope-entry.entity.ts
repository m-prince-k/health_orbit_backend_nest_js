import {
  Entity,
  Column,
  PrimaryColumn,
} from 'typeorm';

@Entity('telescope_entries')
export class TelescopeEntry {
  @PrimaryColumn({ type: 'bigint' })
  sequence: number;

  @Column({ unique: true })
  uuid: string;

  @Column()
  batchId: string;

  @Column({ nullable: true })
  familyHash?: string;

  @Column({ type: 'tinyint', default: 1 })
  shouldDisplayOnIndex: boolean;

  @Column({ length: 20 })
  type: string;

  @Column({ type: 'longtext' })
  content: string;

  @Column({ type: 'datetime', nullable: true })
  createdAt?: Date;
}
