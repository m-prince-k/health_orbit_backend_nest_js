import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('medical_documents')
export class MedicalDocument extends BaseEntity {
  @Column({ type: 'bigint', nullable: true, name: 'patient_id' })
  patient_id?: number;

  @Column({ type: 'bigint', nullable: true, name: 'template_id' })
  template_id?: number;

  @Column({ nullable: true, name: 'type' })
  type?: string;

  @Column({ type: 'longtext', name: 'response' })
  response: string;

  @Column({ type: 'longtext', name: 'content' })
  content: string;

  @Column({ type: 'longtext', nullable: true, name: 'edited_content' })
  edited_content?: string;

  @Column({ type: 'json', nullable: true, name: 'meta_data' })
  meta_data?: any;
}
