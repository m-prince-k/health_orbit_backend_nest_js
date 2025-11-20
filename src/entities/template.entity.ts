import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';
import { ClinicalNote } from './clinical-note.entity';
import { UserTemplateAccess } from './user-template-access.entity';

@Entity('templates')
export class Template extends BaseEntity {
  @Column({ nullable: true, name: 'name' })
  name?: string;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description?: string;

  @Column({ type: 'longtext', nullable: true, name: 'content' })
  content?: string;

  @Column({ nullable: true, name: 'template_type' })
  template_type?: string;

  @Column({ type: 'bigint', nullable: true, name: 'created_by' })
  created_by?: number;

  @Column({ type: 'longtext', nullable: true, name: 'template_preview_data' })
  template_preview_data?: string;

  @Column({ type: 'tinyint', default: 1, name: 'is_active' })
  is_active: boolean;

  @Column({ type: 'tinyint', default: 0, name: 'is_web_extension' })
  is_web_extension: boolean;

  @Column({ nullable: true, name: 'template_category' })
  template_category?: string;

  @Column({ nullable: true, name: 'status' })
  status?: string;

  @Column({ type: 'tinyint', default: 0, name: 'is_draft' })
  is_draft: boolean;

  @Column({ nullable: true, name: 'file_name' })
  file_name?: string;

  // Relationships
  @OneToMany(() => ClinicalNote, (clinicalNote) => clinicalNote.template)
  clinical_notes: ClinicalNote[];

  @OneToMany(() => UserTemplateAccess, (userTemplateAccess) => userTemplateAccess.template)
  user_template_accesses: UserTemplateAccess[];
}
