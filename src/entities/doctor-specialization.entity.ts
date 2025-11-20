import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { Specialization } from './specialization.entity';
import { User } from './user.entity';

@Entity('doctor_specialization')
export class DoctorSpecialization extends BaseEntity {
  @Column({ type: 'bigint' })
  specialization_id: number;

  @Column({ type: 'bigint', default: 1 })
  state_id: number;

  @Column({ type: 'int', default: 0 })
  type_id: number;

  @Column({ type: 'bigint', nullable: true })
  created_by_id?: number;

  // Relationships
  @ManyToOne(() => Specialization, (specialization) => specialization.doctorSpecializations)
  @JoinColumn({ name: 'specialization_id' })
  specialization: Specialization;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User;
}
