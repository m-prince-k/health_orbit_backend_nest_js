import {
  Entity,
  Column,
  PrimaryColumn,
} from 'typeorm';

@Entity('telescope_monitoring')
export class TelescopeMonitoring {
  @PrimaryColumn()
  tag: string;
}
