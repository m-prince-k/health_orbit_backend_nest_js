import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('ai_model_configurations')
export class AiModelConfiguration extends BaseEntity {
  @Column({ nullable: true })
  model_name?: string;

  @Column({ type: 'int', nullable: true })
  model_category?: number;

  @Column({ type: 'int', nullable: true })
  model_type?: number;

  @Column({ type: 'text', nullable: true })
  model_config_value?: string;

  @Column({ type: 'int', nullable: true })
  model_config_state_id?: number;

  @Column({ type: 'bigint', nullable: true })
  model_config_created_by_id?: number;
}
