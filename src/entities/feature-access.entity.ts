import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    ManyToOne,
    BeforeInsert,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
  } from 'typeorm';
  import { Feature } from 'src/entities/feature.entity';
  
  @Entity('feature_access')
  export class FeatureAccess {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ type: 'bigint', nullable: false })
    feature_id: number;
  
    @Column({ type: 'bigint', nullable: false })
    user_id: number;
  
    @Column({ type: 'tinyint', default: 1 })
    state_id: number;
  
    @Column({ type: 'bigint', nullable: true })
    created_by_id?: number;
  
    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;
  
    @UpdateDateColumn({ type: 'timestamp' })
    updated_at: Date;
  
    @DeleteDateColumn({ type: 'timestamp', nullable: true })
    deleted_at?: Date;
  
    /** 
     * Relationship: FeatureAccess belongsTo Feature
     */
    @ManyToOne(() => Feature, (feature) => feature.featureAccess, {
      onDelete: 'CASCADE',
    })
    feature: Feature;
  
    /** 
     * Constants for state
     */
    static STATE_INACTIVE = 0;
    static STATE_ACTIVE = 1;
  
    /**
     * Auto set created_by_id before insert
     */
    @BeforeInsert()
    setCreatedBy() {
      if (!this.created_by_id) {
        this.created_by_id = 1; // Replace later with logged-in user
      }
    }
  
    /**
     * Optional custom JSON method
     */
    toJSON() {
      return {
        id: this.id,
        feature_id: this.feature_id,
        user_id: this.user_id,
        state_id: this.state_id,
        created_by_id: this.created_by_id,
        created_at: this.created_at,
        updated_at: this.updated_at,
      };
    }
  }
  