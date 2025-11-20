import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { Transcription } from './transcription.entity';
import { Template } from './template.entity';

@Entity('clinical_notes')
export class ClinicalNote extends BaseEntity {
  @Column({ type: 'bigint' })
  transcription_id: number;

  @Column({ type: 'bigint' })
  template_id: number;

  @Column({ nullable: true })
  type?: string;

  @Column({ type: 'longtext', nullable: true })
  summary_content?: string;

  @Column({ type: 'longtext', nullable: true })
  edited_summary?: string;

  @Column({ type: 'longtext', nullable: true })
  translated_summary?: string;

  // Relationships
  @ManyToOne(() => Transcription, (transcription) => transcription.clinical_notes)
  @JoinColumn({ name: 'transcription_id' })
  transcription?: Transcription;

  @ManyToOne(() => Template, (template) => template.clinical_notes)
  @JoinColumn({ name: 'template_id' })
  template?: Template;
}
