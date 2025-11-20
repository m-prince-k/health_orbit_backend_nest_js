import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('table_transcription_logs')
export class TableTranscriptionLog extends BaseEntity {
  @Column({ type: 'int', nullable: true })
  patientId?: number;

  @Column({ type: 'text', nullable: true })
  oldTranscript?: string;

  @Column({ type: 'text', nullable: true })
  newTranscript?: string;

  @Column({ type: 'int', nullable: true })
  promptId?: number;

  @Column({ type: 'text', nullable: true })
  prompt?: string;
}
