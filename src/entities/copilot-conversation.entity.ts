import {
  Entity,
  Column,
  PrimaryColumn,
} from 'typeorm';

@Entity('copilot_conversation')
export class CopilotConversation {
  @PrimaryColumn({ type: 'int' })
  id: number;

  @Column({ type: 'text', nullable: true })
  user_message?: string;

  @Column({ type: 'datetime', nullable: true })
  timestamp?: Date;
}
