import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  UpdateDateColumn,
  CreateDateColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { User } from './user.entity';
import { Session } from './session.entity';
import { Consultation } from './consultation.entity';
import { Transcription } from './transcription.entity';

@Entity('patient_personal_details')
export class PatientPersonalDetails extends BaseEntity {
  @Column({ nullable: true, name: 'uuid' })
  uuid?: string;

  @Column({ nullable: true, name: 'mob_db_id' })
  mob_db_id: string;

  @Column({ nullable: true, name: 'patient_id' })
  patient_id: string;

  @Column({ name: 'name' })
  name: string;

  @Column({ type: 'int', nullable: true, name: 'age' })
  age?: number;

  @Column({ type: 'int', nullable: true, name: 'height' })
  height?: number;

  @Column({ type: 'int', nullable: true, name: 'weight' })
  weight?: number;

  @Column({ nullable: true, name: 'avatar' })
  avatar?: string;

  @Column({ nullable: true, name: 'blood' })
  blood?: string;

  @Column({ nullable: true, name: 'gender' })
  gender?: string;

  @Column({ nullable: true, name: 'date' })
  date?: string;

  @Column({ nullable: true, name: 'location' })
  location?: string;

  @Column({ nullable: true, name: 'patient_type' })
  patient_type?: string;

  @Column({ type: 'longtext', nullable: true, name: 'symptoms' })
  symptoms?: string;

  @Column({ type: 'longtext', nullable: true, name: 'note' })
  note?: string;

  @Column({ nullable: true, name: 'time_slot' })
  time_slot?: string;

  @Column({ nullable: true, name: 'current_medication' })
  current_medication?: string;

  @Column({ nullable: true, name: 'policy_enrolled' })
  policy_enrolled?: string;

  @Column({ type: 'int', nullable: true, name: 'doctor_id' })
  doctor_id?: number;

  @Column({ type: 'bigint', nullable: true, name: 'organisation_id' })
  organisation_id?: number;

  @Column({ type: 'int', nullable: true, name: 'assign_to' })
  assign_to?: number;

  @Column({ type: 'int', nullable: true, name: 'created_by_id' })
  created_by_id?: number;

  @Column({ type: 'int', nullable: true, name: 'session_type' })
  session_type?: number;

  @Column({ type: 'longtext', nullable: true, name: 'last_activity' })
  last_activity?: string;

  @Column({ type: 'longtext', nullable: true, name: 'other_field_values' })
  other_field_values?: string;

  @Column({ type: 'json', nullable: true, name: 'meta_data' })
  meta_data?: any;


  // @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  // created_at: Date;

  // @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  // updated_at: Date;

  // Relationships
  @ManyToOne(() => User, (user) => user.patients)
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User;

  @OneToMany(() => Session, (session) => session.patient)
  sessions: Session[];

  @OneToMany(() => Consultation, (consultation) => consultation.patient_model)
  consultations: Consultation[];

  @OneToMany(() => Transcription, (transcription) => transcription.patient)
  transcriptions: Transcription[];
}
