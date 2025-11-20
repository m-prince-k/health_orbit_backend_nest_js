import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { User } from './user.entity';
import { PatientPersonalDetails } from './patient-personal-details.entity';
import { Session } from './session.entity';
import { Prompt } from './prompt.entity';
import { ClinicalNote } from './clinical-note.entity';
import { Consultation } from './consultation.entity';

@Entity('transcriptions')
export class Transcription extends BaseEntity {
  @Column({ type: 'bigint' })
  created_by_id: number;

  @Column({ type: 'text', nullable: true })
  patient_model_id?: string;

  @Column({ type: 'bigint', nullable: true })
  session_model_id?: number;

  @Column({ type: 'bigint', nullable: true })
  prompt_id?: number;

  @Column({ type: 'varchar', length: 10, nullable: true })
  language_code?: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  language_detect?: string;

  @Column({ type: 'bigint', nullable: true })
  patient_file_id?: number;

  @Column({ type: 'longtext', nullable: true })
  transcription?: string;

  @Column({ type: 'longtext', nullable: true })
  summary?: string;

  @Column({ type: 'longtext', nullable: true })
  edited_summary?: string;

  @Column({ type: 'tinyint', default: 0 })
  signed_summary: boolean;

  @Column({ type: 'timestamp', nullable: true })
  signed_date?: Date;

  @Column({ type: 'longtext', nullable: true })
  proccess_highlight_response?: string;

  @Column({ type: 'longtext', nullable: true })
  translated_summary?: string;

  @Column({ type: 'text', nullable: true })
  mcd_codes?: string;

  @Column({ type: 'longtext', nullable: true })
  citation_segments?: string;

  @Column({ type: 'longtext', nullable: true })
  translated_citations?: string;

  @Column({ type: 'longtext', nullable: true })
  optimized_response_json?: string;

  @Column({ type: 'longtext', nullable: true })
  translated_transcript?: string;

  @Column({ type: 'longtext', nullable: true })
  optimized_transcript?: string;

  @Column({ type: 'longtext', nullable: true })
  edited_optimized_transcript?: string;

  @Column({ type: 'longtext', nullable: true })
  translated_optimized_transcript?: string;

  @Column({ type: 'text', nullable: true })
  modify_transcript?: string;

  @Column({ type: 'int', nullable: true })
  state_id?: number;

  @Column({ type: 'int', nullable: true })
  type?: number;

  @Column({ type: 'int', default: 0 })
  has_errors: number;

  @Column({ type: 'int', nullable: true })
  session_type?: number;

  @Column({ type: 'longtext', nullable: true })
  exception?: string;

  @Column({ type: 'longtext', nullable: true })
  note?: string;

  @Column({ type: 'int', nullable: true })
  conversation_type?: number;

  @Column({ type: 'json', nullable: true })
  selected_sessions?: any;

  @Column({ type: 'json', nullable: true })
  model_type?: any;

  // Relationships
  @ManyToOne(() => User, (user) => user.transcriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User;

  @ManyToOne(() => PatientPersonalDetails, (patient) => patient.transcriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patient_model_id' })
  patient?: PatientPersonalDetails;

  @ManyToOne(() => Session, (session) => session.transcriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'session_model_id' })
  session?: Session;

  @ManyToOne(() => Prompt, (prompt) => prompt.transcriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'prompt_id' })
  prompt?: Prompt;

  @ManyToOne(() => Consultation, (consultation) => consultation.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'consultation_model_id' })
  consultation?: Consultation;  

  @OneToMany(() => ClinicalNote, (clinical_note) => clinical_note.transcription, { onDelete: 'CASCADE' })
  clinical_notes: ClinicalNote[];
}
