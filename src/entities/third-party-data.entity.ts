import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('third_party_data')
export class ThirdPartyData extends BaseEntity {
  @Column({ nullable: true })
  api_key?: string;

  @Column({ type: 'json', nullable: true })
  response?: any;

  @Column({ nullable: true })
  time?: string;

  @Column({ nullable: true })
  payload?: string;

  @Column({ nullable: true })
  endpoint?: string;

  @Column({ type: 'bigint', nullable: true })
  transcription_id?: number;

  @Column({ type: 'bigint', nullable: true })
  created_by_id?: number;
}
