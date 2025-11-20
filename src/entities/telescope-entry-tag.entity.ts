import {
  Entity,
  Column,
  PrimaryColumn,
} from 'typeorm';

@Entity('telescope_entries_tags')
export class TelescopeEntryTag {
  @PrimaryColumn()
  entryUuid: string;

  @PrimaryColumn()
  tag: string;
}
