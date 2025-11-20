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
import { Consultation } from './consultation.entity';
import { Transcription } from './transcription.entity';

@Entity('sessions')
export class Session extends BaseEntity {
  @Column({ type: 'bigint', nullable: true, name: 'patient_model_id' })
  patient_model_id?: number;

  @Column({ type: 'bigint', nullable: true, name: 'consultation_model_id' })
  consultation_model_id?: number;

  @Column({ type: 'longtext', nullable: true, name: 'symptoms' })
  symptoms?: string;

  @Column({ unique: true, name: 'session_id' })
  session_id: string;

  @Column({ name: 'session_type' })
  session_type: string;

  @Column({ type: 'int', name: 'session_state' })
  session_state: number;

  @Column({ type: 'tinyint', default: 0, name: 'is_flagged' })
  is_flagged: boolean;

  @Column({ type: 'timestamp', nullable: true, name: 'flagged_at' })
  flagged_at?: Date;

  @Column({ type: 'text', nullable: true, name: 'reason_for_visit' })
  reason_for_visit?: string;

  @Column({ nullable: true, name: 'type' })
  type?: string;

  @Column({ type: 'bigint', name: 'created_by_id' })
  created_by_id: number;

  // Relationships
  @ManyToOne(() => PatientPersonalDetails, (patient) => patient.sessions)
  @JoinColumn({ name: 'patient_model_id' })
  patient?: PatientPersonalDetails;

  @ManyToOne(() => Consultation, (consultation) => consultation.sessions)
  @JoinColumn({ name: 'consultation_model_id' })
  consultation?: Consultation;

  @ManyToOne(() => User, (user) => user.sessions)
  @JoinColumn({ name: 'created_by_id' })
  created_by: User;

  @OneToMany(() => Transcription, (transcription) => transcription.session)
  transcriptions: Transcription[];
}
