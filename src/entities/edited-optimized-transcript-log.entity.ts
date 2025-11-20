import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('editedoptimizedtranscript_logs')
export class EditedOptimizedTranscriptLog extends BaseEntity {
  @Column({ type: 'bigint', nullable: true, name: 'transcript_id' })
  transcript_id?: number;

  @Column({ type: 'bigint', nullable: true, name: 'created_by_id' })
  created_by_id?: number;

  @Column({ type: 'longtext', nullable: true, name: 'orignal_transcript' })
  orignal_transcript?: string;

  @Column({ type: 'longtext', nullable: true, name: 'edited_transcript' })
  edited_transcript?: string;
}
