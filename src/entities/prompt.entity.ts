import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { User } from './user.entity';
import { Transcription } from './transcription.entity';

@Entity('prompts')
export class Prompt extends BaseEntity {
  @Column({ unique: true, name: 'key' })
  key: string;

  @Column({ type: 'text', name: 'value' })
  value: string;

  @Column({ nullable: true, name: 'type' })
  type?: string;

  @Column({ type: 'int', default: 1, name: 'state_id' })
  state_id: number;

  @Column({ type: 'bigint', name: 'created_by_id' })
  created_by_id: number;

  @Column({ nullable: true, name: 'role' })
  role?: string;

  @Column({ nullable: true, name: 'user_id' })
  user_id?: string;

  // Relationships
  @ManyToOne(() => User, (user) => user.transcriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User | null;

  @OneToMany(() => Transcription, (transcription) => transcription.prompt, { onDelete: 'CASCADE' })
  transcriptions?: Transcription[] | null;
}
