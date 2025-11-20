import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { PatientPersonalDetails } from './patient-personal-details.entity';

@Entity('code_reviews')
export class CodeReview extends BaseEntity {
  @Column({ type: 'bigint' })
  patient_id: number;

  @Column({ nullable: true })
  code?: string;

  @Column({ nullable: true })
  review_status?: string;

  @Column({ type: 'text', nullable: true })
  reviewer?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ nullable: true })
  type?: string;

  @Column({ nullable: true })
  added_by?: string;

  // Relationships
  @ManyToOne(() => PatientPersonalDetails, (patient) => patient.patient_id)
  @JoinColumn({ name: 'patient_id' })
  patient?: PatientPersonalDetails;
}
