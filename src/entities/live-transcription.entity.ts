import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('live_transcriptions')
export class LiveTranscription extends BaseEntity {
  @Column()
  transcript_id: string;

  @Column()
  file_name: string;

  @Column({ length: 500 })
  file_path: string;

  @Column({ type: 'int', nullable: true })
  created_by_id?: number;
}
