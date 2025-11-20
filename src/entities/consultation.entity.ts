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

@Entity('consultations')
export class Consultation extends BaseEntity {
  @Column({ type: 'bigint', nullable: true })
  patient_model_id?: number;

  @Column({ type: 'int', nullable: true })
  position?: number;

  @Column({ nullable: true })
  encounter_id?: string;

  @Column({ nullable: true })
  type?: string;

  @Column({ type: 'bigint' })
  created_by_id: number;

  @Column({ nullable: true })
  title?: string;

  @Column({ nullable: true })
  status?: string;

  // Relationships
  @ManyToOne(() => PatientPersonalDetails, (patient) => patient.consultations)
  @JoinColumn({ name: 'patientModelId' })
  patient_model?: PatientPersonalDetails;

  @ManyToOne(() => User, (user) => user.consultations)
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User;

  @OneToMany(() => Session, (session) => session.consultation)
  sessions: Session[];
}
