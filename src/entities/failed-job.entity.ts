import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('failed_jobs')
export class FailedJob {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ unique: true })
  uuid: string;

  @Column({ type: 'text' })
  connection: string;

  @Column({ type: 'text' })
  queue: string;

  @Column({ type: 'longtext' })
  payload: string;

  @Column({ type: 'longtext' })
  exception: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  failedAt: Date;
}
