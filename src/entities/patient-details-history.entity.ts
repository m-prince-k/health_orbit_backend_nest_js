import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('patient_details_history')
export class PatientDetailsHistory extends BaseEntity {
  @Column({ type: 'int', nullable: true, name: 'created_by_id' })
  created_by_id?: number;

  @Column({ type: 'longtext', nullable: true, name: 'transcriptions_model_id' })
  transcriptions_model_id?: string;

  @Column({ type: 'int', nullable: true, name: 'patient_model_id' })
  patient_model_id?: number;

  @Column({ type: 'longtext', nullable: true, name: 'transcriptions' })
  transcriptions?: string;

  @Column({ type: 'longtext', nullable: true, name: 'response' })
  response?: string;
}
