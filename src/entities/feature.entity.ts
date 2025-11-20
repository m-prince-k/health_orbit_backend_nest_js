import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    OneToMany,
    BeforeInsert,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
  } from 'typeorm';
  import { FeatureAccess } from 'src/entities/feature-access.entity';
  
  @Entity('features')
  export class Feature {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ type: 'varchar', length: 255 })
    name: string;
  
    @Column({ type: 'varchar', length: 255, nullable: true })
    route?: string;
  
    @Column({ type: 'text', nullable: true })
    description?: string;
  
    @Column({ type: 'bigint', nullable: true })
    state_id?: number;
  
    @Column({ type: 'bigint', nullable: true })
    created_by_id?: number;
  
    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;
  
    @UpdateDateColumn({ type: 'timestamp' })
    updated_at: Date;
  
    @DeleteDateColumn({ type: 'timestamp', nullable: true })
    deleted_at?: Date;
  
    /** 
     * Relationship: Feature has many FeatureAccess
     */
    @OneToMany(() => FeatureAccess, (featureAccess) => featureAccess.feature)
    featureAccess: FeatureAccess[];
  
    /**
     * Auto set created_by_id before insert
     * (In Laravel this was handled by `auth()->id() ?? 1`)
     */
    @BeforeInsert()
    setCreatedBy() {
      // You can later replace `1` with the actual logged-in user from request context
      if (!this.created_by_id) {
        this.created_by_id = 1;
      }
    }
  
    /**
     * Custom JSON serialization method
     */
    toJSON() {
      return {
        id: this.id,
        name: this.name,
        route: this.route,
        description: this.description,
        created_at: this.created_at,
        updated_at: this.updated_at,
        deleted_at: this.deleted_at,
      };
    }
  }
  