import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('ai_model_fallbacks')
export class AiModelFallback extends BaseEntity {
  @Column({ type: 'tinyint' })
  fallback_type: number;

  @Column({ type: 'tinyint' })
  fallback_category: number;

  @Column({ type: 'tinyint' })
  model_type: number;

  @Column({ type: 'int', default: 1 })
  priority_value: number;

  @Column({ type: 'tinyint', default: 1 })
  is_enabled: boolean;
}
