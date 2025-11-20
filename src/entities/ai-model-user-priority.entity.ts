import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('ai_model_user_priorities')
export class AiModelUserPriority extends BaseEntity {
  @Column({ type: 'tinyint' })
  priority_type: number;

  @Column({ type: 'tinyint' })
  priority_category: number;

  @Column({ type: 'tinyint' })
  model_type: number;

  @Column({ type: 'int', default: 1 })
  priority_value: number;

  @Column({ type: 'tinyint', default: 1 })
  is_enabled: boolean;

  @Column({ type: 'bigint' })
  user_id: number;
}
