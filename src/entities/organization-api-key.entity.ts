import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/base/base.entity';

@Entity('organization_api_keys')
export class OrganizationApiKey extends BaseEntity {
  @Column({ unique: true, name: 'api_key' })
  api_key: string;

  @Column({ nullable: true, name: 'name' })
  name?: string;

  @Column({ type: 'bigint', name: 'organization_id' })
  organization_id: number;

  @Column({ type: 'bigint', nullable: true, name: 'created_by_id' })
  created_by_id?: number;

  @Column({
    type: 'enum',
    enum: ['active', 'inactive', 'revoked'],
    default: 'active',
    name: 'status',
  })
  status: 'active' | 'inactive' | 'revoked';

  @Column({ type: 'timestamp', nullable: true, name: 'last_used_at' })
  last_used_at?: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'expires_at' })
  expires_at?: Date;

  @Column({ type: 'json', nullable: true, name: 'permissions' })
  permissions?: any;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description?: string;
}
