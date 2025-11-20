import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('jobs')
export class Job {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column()
  queue: string;

  @Column({ type: 'longtext' })
  payload: string;

  @Column({ type: 'tinyint' })
  attempts?: number;

  @Column({ type: 'int', nullable: true })
  reserved_at?: number;

  @Column({ type: 'int' })
  available_at: number;

  @Column({ type: 'int' })
  created_at: number;
}
