import {
  Entity,
  Column,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { DoctorSpecialization } from './doctor-specialization.entity';

@Entity('specializations')
export class Specialization extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'bigint', default: 1 })
  state_id: number;

  @Column({ type: 'int', default: 0 })
  type_id: number;

  @Column({ type: 'bigint', nullable: true })
  created_by_id?: number;

  // Relationships
  @OneToMany(() => DoctorSpecialization, (doctorSpecialization) => doctorSpecialization.specialization)
  doctorSpecializations: DoctorSpecialization[];
}
