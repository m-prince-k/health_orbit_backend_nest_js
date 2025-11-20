import {
  Entity,
  Column,
  PrimaryColumn,
} from 'typeorm';

@Entity('patients')
export class Patient {
  @PrimaryColumn({ type: 'int', name: 'id' })
  id: number;

  @Column({ type: 'int', nullable: true, name: 'conversation_id' })
  conversation_id?: number;

  @Column({ length: 100, default: 'Unknown Patient', name: 'name' })
  name: string;

  @Column({ type: 'int', nullable: true, name: 'age' })
  age?: number;

  @Column({ length: 50, nullable: true, name: 'height' })
  height?: string;

  @Column({ length: 50, nullable: true, name: 'weight' })
  weight?: string;

  @Column({ length: 10, nullable: true, name: 'blood' })
  blood?: string;

  @Column({ length: 50, nullable: true, name: 'gender' })
  gender?: string;

  @Column({ type: 'text', nullable: true, name: 'symptoms' })
  symptoms?: string;

  @Column({ type: 'datetime', nullable: true, name: 'timestamp' })
  timestamp?: Date;

  @Column({ nullable: true, name: 'pdf_url' })
  pdf_url?: string;

  @Column({ type: 'datetime', nullable: true, name: 'first_visit' })
  first_visit?: Date;

  @Column({ type: 'text', nullable: true, name: 'past_medical_history' })
  past_medical_history?: string;

  @Column({ type: 'text', nullable: true, name: 'summary' })
  summary?: string;

  @Column({ nullable: true, name: 'patient_uuid' })
  patient_uuid?: string;

  @Column({ type: 'int', nullable: true, name: 'created_by_id' })
  created_by_id?: number;

  @Column({ type: 'int', nullable: true, name: 'prompt_id' })
  prompt_id?: number;
}
