import {
  Entity,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
  BeforeInsert,
  BeforeUpdate,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { BaseEntity } from '../common/base/base.entity';
import { Transcription } from './transcription.entity';
import { Session } from './session.entity';
import { Consultation } from './consultation.entity';
import { PatientPersonalDetails } from './patient-personal-details.entity';
import { Audit } from './audit.entity';
import { PasswordHistory } from './password-history.entity';
import { DoctorSpecialization } from './doctor-specialization.entity';
import { UserTemplateAccess } from './user-template-access.entity';

@Entity('users')
export class User extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 255, nullable: false, name: 'full_name' })
  full_name: string;

  @Column({ nullable: true })
  first_name?: string;

  @Column({ nullable: true })
  last_name?: string;

  @Column()
  @Exclude()
  password: string;

  @Column({ type: 'text', nullable: true })
  about_me?: string;

  @Column({ nullable: true })
  contact_no?: string;

  @Column({ type: 'text', nullable: true })
  address?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  country?: string;

  @Column({ nullable: true })
  zipcode?: string;

  @Column({ nullable: true })
  profile_file?: string;

  @Column({ type: 'text', nullable: true })
  specialization?: string;

  @Column({ nullable: true })
  timezone?: string;

  @Column({ type: 'int', nullable: true, name: 'role_id' })
  role_id: number;

  @Column({ type: 'int', nullable: true, name: 'state_id' })
  state_id: number;

  @Column({ type: 'int', default: 0 })
  type_id: number;

  @Column({ type: 'int', default: 0 })
  total_transcripts: number;

  @Column({ nullable: true })
  activation_key?: string;

  @Column({ type: 'tinyint', default: 0 })
  email_verified: number;

  @Column({ type: 'bigint', nullable: true, name: 'created_by_id' })
  created_by_id?: number;

  @Column({ nullable: true })
  uuid?: string;

  @Column({ nullable: true })
  language?: string;

  @Column({ type: 'tinyint', default: 0 })
  share_patient_history: number;

  @Column({ type: 'datetime', nullable: true, name: 'last_activity_at' })
  last_activity_at?: Date;

  @Column({ type: 'datetime', nullable: true })
  suspended_at?: Date | boolean;

  @Column({ type: 'text', nullable: true })
  suspension_reason?: string;

  @Column({ type: 'tinyint', default: 0 })
  always_require_otp: number;

  @Column({ nullable: true })
  source?: string;

  @Column({ nullable: true })
  remember_token?: string;

  @Column({ type: 'datetime', nullable: true, name: 'email_verified_at' })
  email_verified_at?: Date;

  // Additional fields from Laravel backend
  @Column({ type: 'varchar', length: 255, nullable: true, name: 'email_otp' })
  email_otp?: string;

  @Column({ type: 'datetime', nullable: true, name: 'email_expires_at' })
  email_expires_at?: Date;

  @Column({ type: 'tinyint', nullable: true, name: 'email_otp_varified' })
  email_otp_varified: boolean;

  @Column({ type: 'tinyint', default: 0 })
  is_suspended: boolean;

  @Column({ type: 'datetime', nullable: true, name: 'password_valid_till' })
  password_valid_till?: Date;

  @Column({ type: 'datetime', nullable: true, name: 'last_password_change' })
  last_password_change?: Date;

  @Column({ nullable: true })
  country_code?: string;

  @Column({ type: 'date', nullable: true })
  date_of_birth?: Date;

  @Column({ type: 'longtext', nullable: true })
  other_fields?: string;

  @Column({ type: 'tinyint', default: 0 })
  check_visibility: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'fcm_token' })
  fcm_token?: string;

  @Column({ type: 'tinyint', nullable: true, name: 'transcription_retention_enabled' })
  transcription_retention_enabled?: boolean;

  @Column({ type: 'int', nullable: true, name: 'transcription_retention_days' })
  transcription_retention_days?: number;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'transcription_cleanup_type' })
  transcription_cleanup_type?: string;



  

  // Role constants
  static readonly ROLE_ADMIN = 0;
  static readonly ROLE_ORGANISATION = 1;
  static readonly ROLE_DOCTOR = 2;
  static readonly ROLE_SALES = 3;

  // State constants
  static readonly STATE_INACTIVE = 0;
  static readonly STATE_ACTIVE = 1;
  static readonly STATE_BANNED = 2;
  static readonly STATE_DELETED = 3;

  // Relationships
  @OneToMany(() => Transcription, (transcription) => transcription.created_by)
  transcriptions: Transcription[];

  @OneToMany(() => Session, (session) => session.created_by)
  sessions: Session[];

  @OneToMany(() => Consultation, (consultation) => consultation.created_by)
  consultations: Consultation[];

  @OneToMany(() => PatientPersonalDetails, (patient) => patient.created_by)
  patients: PatientPersonalDetails[];

  @OneToMany(() => Audit, (audit) => audit.user)
  audits: Audit[];

  @OneToMany(() => PasswordHistory, (passwordHistory) => passwordHistory.created_by)
  passwordHistories: PasswordHistory[];

  @OneToMany(() => DoctorSpecialization, (specialization) => specialization.created_by)
  specialities: DoctorSpecialization[];

  @OneToMany(() => User, (user) => user.created_by)
  doctors: User[];

  @ManyToOne(() => User, (user) => user.doctors, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User;

  @OneToMany(() => UserTemplateAccess, (userTemplateAccess) => userTemplateAccess.user)
  userTemplateAccessesForUser: UserTemplateAccess[];

  @BeforeInsert()
  @BeforeUpdate()
  normalizeFields() {
    // convert blank strings to null to satisfy unique index constraints
    this.email = (this.email && this.email.trim() !== '') ? this.email.trim() : null;
  }

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 12);
    }
  }

  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }

  // Helper methods from Laravel backend
  isDoctor(): boolean {
    return this.role_id === User.ROLE_DOCTOR;
  }

  isAdmin(): boolean {
    return this.role_id === User.ROLE_ADMIN;
  }

  isOrganisation(): boolean {
    return this.role_id === User.ROLE_ORGANISATION;
  }

  requiresAlwaysOtp(): boolean {
    return this.always_require_otp === 1;
  }

  setOtpRequirement(requiresOtp: boolean): void {
    this.always_require_otp = requiresOtp ? 1 : 0;
  }

  suspend(): void {
    this.is_suspended = true;
  }

  unsuspend(): void {
    this.is_suspended = false;
  }

  toggleSuspension(): void {
    this.is_suspended = !this.is_suspended;
  }

  getRole(): string {
    const roles:any = {
      [User.ROLE_ADMIN]: 'Admin',
      [User.ROLE_ORGANISATION]: 'Organization',
      [User.ROLE_DOCTOR]: 'Doctor',
      [User.ROLE_SALES]: 'Sales'
    };
    return roles[this.role_id] || 'Not Defined';
  }

  getState(): string {
    const states:any = {
      [User.STATE_INACTIVE]: 'Inactive',
      [User.STATE_ACTIVE]: 'Active',
      [User.STATE_BANNED]: 'Banned',
      [User.STATE_DELETED]: 'Deleted'
    };
    return states[this.state_id] || 'Not Defined';
  }

  getFileUrl(): string | null {
    if (this.profile_file) {
      return `/api/v1/download-file/${this.profile_file}`;
    }
    return null;
  }

  /**
   * Safely converts a date to ISO string, returning null if the date is invalid
   */
  private safeToISOString(date: Date | null | undefined): string | null {
    if (!date) return null;
    if (!(date instanceof Date)) return null;
    if (isNaN(date.getTime())) return null;
    return date.toISOString();
  }

  asCustomJson(token?: string): any {
    const specialEmails = ['freedom.nwokedi@nhs.net'];
    
    return {
      id: this.id,
      uuid: this.uuid,
      full_name: this.full_name,
      email: this.email,
      role_id: this.role_id,
      role: specialEmails.includes(this.email || '') ? 'Consultant Nurse' : this.getRole(),
      state_id: this.state_id,
      state: this.getState(),
      profile_file: this.profile_file,
      fileUrl: this.getFileUrl(),
      address: this.address,
      countryName: this.country,
      contact_no: this.contact_no,
      country_code: this.country_code,
      zipcode: this.zipcode,
      languageId: 1,
      date_of_birth: this.date_of_birth,
      dob: null,
      gender: null,
      otp: null,
      fcmToken: this.fcm_token || null,
      dependants: this.isOrganisation() ? this.doctors?.length || 0 : null,
      createdBy: this.created_by?.full_name || null,
      createdAt: this.safeToISOString(this.createdAt),
      updatedAt: this.safeToISOString(this.updatedAt),
      deletedAt: this.safeToISOString(this.deletedAt),
      specialities: this.specialities || [],
      specialityIds: null,
      organizationId: (this.created_by && this.created_by.isOrganisation()) ? this.created_by.id : null,
      organizationUuid: (this.created_by && this.created_by.isOrganisation()) ? this.created_by.uuid : null,
      token: token,
      language: this.language || 'en',
    };
  }

  toJsonWithMetadata(): any {
    const specialEmails = ['freedom.nwokedi@nhs.net'];
    
    return {
      id: this.id,
      full_name: this.full_name,
      fcmToken: null,
      email: this.email,
      role_id: this.role_id,
      role: specialEmails.includes(this.email || '') ? 'Consultant Nurse' : this.getRole(),
      state_id: this.state_id,
      state: this.getState(),
      country: this.country,
      profile_file: this.profile_file,
      fileUrl: this.getFileUrl(),
      dependants: this.isOrganisation() ? this.doctors?.length || 0 : null,
      organization: (this.created_by && this.created_by.isOrganisation()) ? {
        id: this.created_by.id,
        name: this.created_by.full_name
      } : null,
      specialities: this.specialities || [],
      specialityIds: null,
      language: this.language || 'en',
      contact_no: this.contact_no,
      address: this.address,
    };
  }
}
