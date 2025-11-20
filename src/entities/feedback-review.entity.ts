import {
  Entity,
  Column,
} from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('feedback_reviews')
export class FeedbackReview extends BaseEntity {
  @Column({ type: 'bigint' })
  user_id: number;

  @Column({ type: 'tinyint', nullable: true })
  rating?: number;

  @Column({ type: 'text', nullable: true })
  review?: string;

  @Column({ nullable: true })
  section?: string;

  @Column({ type: 'bigint' })
  session_id: number;

  @Column({ type: 'int', default: 1 })
  status_id: number;
}
