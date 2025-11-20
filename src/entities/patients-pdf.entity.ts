import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('patients_pdf')
export class PatientsPdf extends BaseEntity {
  @Column({ type: 'bigint', nullable: true, name: 'session_model_id' })
  session_model_id?: number;

  @Column({ type: 'bigint', nullable: true, name: 'patient_id' })
  patient_id?: number;

  @Column({ nullable: true, name: 'pdf_url' })
  pdf_url?: string;

  @Column({ nullable: true, name: 'disk' })
  disk?: string;

  @Column({ nullable: true, name: 'size' })
  size?: string;

  @Column({ nullable: true, name: 'created_by_id' })
  created_by_id?: string;

  @Column({ type: 'longtext', nullable: true, name: 's3_link' })
  s3_link?: string;
}
