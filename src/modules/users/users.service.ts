import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { User } from '../../entities/user.entity';
import { DoctorSpecialization } from '../../entities/doctor-specialization.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { BaseService } from '../../common/base/base.service';
import { Not, Repository } from 'typeorm';
import { FormFieldDto, SaveOrUpdateFormSchemaDto } from './dto/form-schema.dto';

@Injectable()
export class UsersService extends BaseService<User> {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(DoctorSpecialization)
    private readonly doctorSpecializationRepository: Repository<DoctorSpecialization>,
  ) {
    super(userRepository);
  }

  // Ensure password updates are hashed by using save (triggers @BeforeUpdate)
  async update(id: number, data: Partial<User>): Promise<User | null> {
    if (Object.prototype.hasOwnProperty.call(data, 'password')) {
      const user = await this.findOne(id);
      if (!user) return null;
      // Assign non-password fields
      const { password, ...rest } = data as any;
      Object.assign(user, rest);
      // Set new password to trigger hashing hook on save
      if (password) {
        user.password = password as any;
      }
      await this.userRepository.save(user);
      return this.findOne(id);
    }
    return super.update(id, data);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findByUuid(uuid: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { uuid } });
  }

  async findByRole(role_id: number): Promise<User[]> {
    return this.userRepository.find({ where: { role_id:role_id } });
  }

  async findByState(state_id: number): Promise<User[]> {
    return this.userRepository.find({ where: { state_id } });
  }

  async updateLastActivity(userId: number): Promise<void> {
    await this.userRepository.update(userId, {
      last_activity_at: new Date(),
    });
  }

  async suspendUser(userId: number, reason?: string): Promise<User | null> {
    await this.userRepository.update(userId, {
      is_suspended: true,
      suspension_reason: reason,
    });
    return this.findOne(userId);
  }

  async unsuspendUser(userId: number): Promise<User | null> {
    await this.userRepository.update(userId, {
      is_suspended: false,
      suspension_reason: '',
    });
    return this.findOne(userId);
  }

  async verifyEmail(userId: number): Promise<User | null> {
    await this.userRepository.update(userId, {
      email_verified: 1,
      email_verified_at: new Date(),
    });
    return this.findOne(userId);
  }

  async updateProfile(userId: number, updateUserDto: UpdateUserDto): Promise<User | null> {
    const user = await this.findOne(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent updating sensitive fields
    const { password, email, role_id, ...allowedUpdates } = updateUserDto;
    
    await this.userRepository.update(userId, allowedUpdates);
    return this.findOne(userId);
  }

  async getUsersWithPagination(
    page: number = 1,
    limit: number = 10,
    filters?: {
      role_id?: number;
      state_id?: number;
      search?: string;
      created_by_id?: number;
    },
  ) {
    const queryBuilder = this.userRepository.createQueryBuilder('user');

    // Exclude admin users from regular queries
    queryBuilder.where('user.role_id != :adminRole', { adminRole: User.ROLE_ADMIN });

    if (filters?.role_id) {
      queryBuilder.andWhere('user.role_id = :role_id', { role_id: filters.role_id });
    }

    if (filters?.state_id) {
      queryBuilder.andWhere('user.state_id = :state_id', { state_id: filters.state_id });
    }

    if (filters?.created_by_id) {
      queryBuilder.andWhere('user.created_by_id = :created_by_id', { created_by_id: filters.created_by_id });
    }

    if (filters?.search) {
      queryBuilder.andWhere(
        '(user.full_name LIKE :search OR user.email LIKE :search OR user.country LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const [users, total] = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getUsersStats() {
    const totalUsers = await this.userRepository.count();
    const activeUsers = await this.userRepository.count({ where: { state_id: User.STATE_ACTIVE } });
    const suspendedUsers = await this.userRepository.count({ where: { is_suspended: true } });
    const verifiedUsers = await this.userRepository.count({ where: { email_verified: 1 } });

    return {
      totalUsers,
      activeUsers,
      suspendedUsers,
      verifiedUsers,
    };
  }

  async getSuspendedUsers() {
       const findOptions={ 
        is_suspended: true,
        role_id: Not(User.ROLE_ADMIN),
      }

    return this.userRepository.find({
      where: findOptions,
      select: ['id', 'full_name', 'email', 'role_id', 'createdAt'],
    });
  }

  async toggleSuspension(userId: number, currentUserId: number) {
    const user = await this.findOne(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent admin from suspending another admin
    if (user.role_id === User.ROLE_ADMIN) {
      throw new BadRequestException('Cannot suspend admin accounts');
    }

    // Prevent admin from suspending themselves
    if (user.id === currentUserId) {
      throw new BadRequestException('Cannot suspend your own account');
    }

    user.toggleSuspension();
    await this.userRepository.save(user);

    return {
      is_suspended: user.is_suspended,
      action: user.is_suspended ? 'suspended' : 'unsuspended',
    };
  }

  async toggleOtpRequirement(userId: number) {
    const user = await this.findOne(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.setOtpRequirement(!user.requiresAlwaysOtp());
    await this.userRepository.save(user);

    return {
      userId: user.id,
      requiresOtp: user.requiresAlwaysOtp(),
    };
  }

  async updateSpecializations(userId: number, specializationIds: number[]) {
    // Remove existing specializations
    await this.doctorSpecializationRepository.delete({ created_by_id: userId });

    // Add new specializations
    const specializations = specializationIds.map(specializationId => {
      const specialization = new DoctorSpecialization();
      specialization.specialization_id = specializationId;
      specialization.created_by_id = userId;
      return specialization;
    });

    await this.doctorSpecializationRepository.save(specializations);
  }

  async getDoctorReport() {
    const query = this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.full_name',
        'user.email',
        'user.country',
        'user.createdAt',
      ])
      .addSelect(
        '(SELECT full_name FROM users AS org WHERE org.id = user.created_by_id AND org.role_id = :orgRole)',
        'organizationName'
      )
      .setParameter('orgRole', User.ROLE_ORGANISATION)
      .addSelect(
        '(SELECT count(*) FROM transcriptions WHERE transcriptions.created_by_id = user.id AND transcriptions.summary IS NOT NULL)',
        'summaryCount'
      )
      .addSelect(
        '(SELECT count(*) FROM transcriptions WHERE transcriptions.created_by_id = user.id AND transcriptions.transcription IS NOT NULL)',
        'transcriptionCount'
      )
      .addSelect(
        '(SELECT count(*) FROM transcriptions WHERE transcriptions.created_by_id = user.id AND transcriptions.optimized_transcript IS NOT NULL)',
        'optimizedCount'
      )
      .addSelect(
        '(SELECT count(*) FROM patient_personal_details WHERE patient_personal_details.created_by_id = user.id)',
        'patientCount'
      )
      .addSelect(
        '(SELECT MAX(created_at) FROM transcriptions WHERE transcriptions.created_by_id = user.id AND transcriptions.summary IS NOT NULL)',
        'lastSummaryDate'
      )
      .addSelect(
        '(SELECT MAX(created_at) FROM transcriptions WHERE transcriptions.created_by_id = user.id AND transcriptions.transcription IS NOT NULL)',
        'lastTranscriptionDate'
      )
      .where('user.role_id = :doctorRole', { doctorRole: User.ROLE_DOCTOR })
      .groupBy('user.id, user.full_name, user.email, user.country')
      .orderBy('transcriptionCount', 'DESC')
      .getRawMany();

    return query;
  }

  async saveOrUpdateFormSchema(userId: number, formSchema: SaveOrUpdateFormSchemaDto[], fieldsToRemove: string[] = []) {
    try {
      const user = await this.findOne(userId);
    if (!user) {
      return { message: 'User not found', status: 404 };
    }

    const existingSchema = user.other_fields ? JSON.parse(user.other_fields) : [];
    console.log(existingSchema);
    // Filter out fields to be removed
    const updatedSchema = existingSchema.filter((field: FormFieldDto) => 
      !fieldsToRemove.includes(field.label ?? '')
    );
    console.log(updatedSchema);
    // Add new fields
    if (formSchema) {
      const existingKeys = updatedSchema.map((field: FormFieldDto) => field.label);
      formSchema.forEach(newField => {
        if (!existingKeys.includes(newField.form_schema?.[0]?.label)) {
          updatedSchema.push(newField);
        }
      });
    }

    user.other_fields = JSON.stringify(updatedSchema);
    await this.userRepository.save(user);

    return { message: 'Form schema saved successfully', status: 200 };
    } catch (error) {
      console.log(error);
      return { message: `Unexpected Error Occurred ${error?.message ?? ''}`, status: 500 };
    }
  }

  async getDynamicFields(userId: number) {
    const user = await this.findOne(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user has an organization
    const organization = user.created_by && user.created_by.isOrganisation() 
      ? user.created_by 
      : user;

    const dynamicFields = organization.other_fields ? JSON.parse(organization.other_fields) : [];
    
    return {
      fields: dynamicFields,
      isEmpty: dynamicFields.length === 0,
    };
  }
}