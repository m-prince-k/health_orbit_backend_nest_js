import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { Consultation } from './consultation.entity';
import { Session } from './session.entity';
import { PatientPersonalDetails } from './patient-personal-details.entity';

@Entity('patients_files')
export class PatientsFile extends BaseEntity {
  @Column({ type: 'bigint', nullable: true, name: 'session_model_id' })
  session_model_id?: number;

  @Column({ type: 'bigint', nullable: true, name: 'patient_id' })
  patient_id?: number;

  @Column({ nullable: true, name: 'audio_file' })
  audio_file?: string;

  @Column({ type: 'int', default: 0, name: 'type_id' })
  type_id: number;

  @Column({ type: 'int', default: 1, name: 'state_id' })
  state_id: number;

  @Column({ nullable: true, name: 'task_id' })
  task_id?: string;

  @Column({ nullable: true, name: 'base_path' })
  base_path?: string;

  @Column({ nullable: true, name: 'disk' })
  disk?: string;

  @Column({ nullable: true, name: 'path' })
  path?: string;

  @Column({ nullable: true, name: 'size' })
  size?: string;

  @Column({ type: 'blob', nullable: true, name: 'merged_audio_files' })
  merged_audio_files?: any;

  @Column({ type: 'json', nullable: true, name: 'merged_base_paths' })
  merged_base_paths?: any;

  @Column({ type: 'json', nullable: true, name: 'merge_task_ids' })
  merge_task_ids?: any;

  @Column({ type: 'int', default: 0, name: 'resume_count' })
  resume_count: number;

  @Column({ type: 'timestamp', nullable: true, name: 'last_resume_time' })
  last_resume_time?: Date;

  @Column({ nullable: true, name: 'uuid' })
  uuid?: string;

  @Column({ nullable: true, name: 'created_by_id' })
  created_by_id?: string;

  @Column({ type: 'longtext', nullable: true, name: 's3_link' })
  s3_link?: string;

  @Column({ nullable: true, name: 'recording_id' })
  recording_id?: string;

  @Column({ type: 'longtext', nullable: true, name: 'meta_data' })
  meta_data?: string;

  @Column({ type: 'smallint', default: 0, name: 'retry' })
  retry: number;



  @ManyToOne(() => Session, (session) => session.id, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'session_model_id' })
  session?: Session;

  @ManyToOne(() => PatientPersonalDetails, (patient) => patient.id, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'patient_id' })
  patient?: PatientPersonalDetails;

  @ManyToOne(() => Consultation, (consultation) => consultation.id, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'consultation_model_id' })
  consultation?: Consultation;
}
