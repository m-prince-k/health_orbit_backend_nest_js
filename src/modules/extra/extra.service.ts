import { Injectable, HttpException, HttpStatus, Inject, NotFoundException, ForbiddenException, UnauthorizedException, InternalServerErrorException } from '@nestjs/common';
import { GenerateTranscriptDto } from './dto/generate-transcript.dto';
import { FeedbackSubmitDto } from './dto/feedback-submit.dto';
import { SuspendUserDto } from './dto/suspend-user.dto';    
import { Between, Brackets, IsNull, Like, Not, Repository } from 'typeorm';
import moment from 'moment';
import { Country } from 'src/entities/country.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/entities/user.entity';
import { VersionChange } from 'src/entities/version-change.entity';
import { DoctorSpecialization } from 'src/entities/doctor-specialization.entity';
import { Template } from 'src/entities/template.entity';
 
import { Transcription } from 'src/entities/transcription.entity';
import { FormFieldDto } from '../users/dto/form-schema.dto';
import { FeedbackReview } from 'src/entities/feedback-review.entity';
import { Session } from 'src/entities/session.entity';

@Injectable()
export class ExtraService {
  /** Mock DB arrays for now */
  @InjectRepository(Country)
  private countryRepository: Repository<Country>;
  @InjectRepository(VersionChange)
  private versionRepository: Repository<VersionChange>;

  @InjectRepository(User)
  private userRepository: Repository<User>;

  @InjectRepository(DoctorSpecialization)
  private doctorSpecRepo: Repository<DoctorSpecialization>;

  @InjectRepository(Template)
  private templateRepo: Repository<Template>;

  @InjectRepository(Transcription)
  private transcriptionRepo: Repository<Transcription>;

  @InjectRepository(FeedbackReview)
  private feedbackReviewRepo: Repository<FeedbackReview>;

  @InjectRepository(Session)
  private sessionRepo: Repository<Session>;

  async getCountriesList() {
    const countries = await this.countryRepository.find();

    // Sort by name: nulls first, then ascending
    const sorted = countries.sort((a: Country, b: Country) => {
      if (!a.name && !b.name) return 0;
      if (!a.name) return -1;
      if (!b.name) return 1;
      return a.name.localeCompare(b.name);
    });

    const resources = sorted.map((country) => this.transformToResource(country));

    return {data: resources, message: 'Countries retrieved successfully', status: HttpStatus.OK};
  }


  private transformToResource(country: Country, baseUrl?: string): any {
    const flagImage =
      country.country_code && country.country_code !== 'other' && baseUrl
        ? `${baseUrl}/api/v1/country-flag/${country.country_code}`
        : undefined;

    return {
      id: country.id,
      name: country.name,
      stateId: country.state_id ?? undefined,
      description: country.description ?? undefined,
      flagImage: flagImage ?? undefined,
      timezone: undefined, // Country entity doesn't have timezone property
      dialCode: undefined, // Country entity doesn't have dialCode property
    };
  }

  async getUserCommonSettings(userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (user && user.role_id === User.ROLE_ORGANISATION) {
      return {
        data: user,
        message: 'User common settings retrieved successfully',
        status: HttpStatus.OK,
      };
    }
    return {
      data: user,
      message: 'User not found',
      status: HttpStatus.NOT_FOUND,
    };
  }

  async getDynamicFields( userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (user && user.role_id === User.ROLE_ORGANISATION) {
      // Note: User entity doesn't have otherFields property - this may need to be added or handled differently
      return {
        data: [],
        message: 'User dynamic fields retrieved successfully',
        status: HttpStatus.OK,
      };
    }
    return {
      data: null,
      message: 'User not found',
      status: HttpStatus.NOT_FOUND,
    };
  }

  async getSummaryTemplateAccess(user: User, searchKey?: string) {
    if (!user) throw new NotFoundException('User not found');

    const roleId = user.role_id;
    const userId = user.id;
    const orgId = roleId === User.ROLE_ORGANISATION ? user.id : user.created_by_id;

    // Fetch doctor specialities
    const doctorSpeciality = await this.doctorSpecRepo.find({
      where: { created_by_id: userId },
      select: ['specialization_id'],
    });

    const specializationIds = doctorSpeciality.map((d) => d.specialization_id);
    let templatesData=await this.accessibleTemplates(roleId, userId, Number(orgId), specializationIds, searchKey);
     // if no data found
     if (!templatesData || templatesData.length === 0) {
      return {
        data: [],
        message: 'No templates found',
        status: HttpStatus.NOT_FOUND,
      };
    }

    // if data found
    return {
      success: true,
      message: 'Templates fetched successfully',
      data: templatesData,
      statusCode: HttpStatus.OK,
    };
  }



  async checkTranscriptionRestriction(userId: number, currentPath: string) {
    try {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (!user) throw new NotFoundException('User not found');

      const stats = await this.getDailyStats(userId);

      const isCheckRestriction = currentPath.includes('check-transcription-restriction');

      // Check if limit exceeded
      if (
        isCheckRestriction &&
        stats.is_limit_applicable &&
        stats.limit !== null &&
        stats.today_count >= stats.limit
      ) {
        return {
          success: false,
          message: `Daily transcript limit exceeded. You have reached the maximum limit of ${stats.limit} transcripts per day.`,
          data: stats,
          statusCode: 429,
        };
      }

      return {
        success: true,
        message: 'Daily transcript statistics',
        data: stats,
        show: isCheckRestriction ? false : true,
        statusCode: 200,
      };
    } catch (error) {
      throw error;
    }
  }


  async getDailyStats(userId: number) {
    const today = moment().startOf('day').toDate();
    const tomorrow = moment().add(1, 'day').startOf('day').toDate();

    const todayCount = await this.transcriptionRepo.count({
      where: {
        created_by_id: userId,
        transcription: Not(IsNull()),
        createdAt: Between(today, tomorrow),
      },
    });

    // These would come from your admin settings table
    const limit = 10; // Example daily limit
    const isLimitApplicable = true;

    return {
      today_count: todayCount,
      limit,
      is_limit_applicable: isLimitApplicable,
    };
  }



  async accessibleTemplates(
    role: number,
    userId: number,
    orgId: number,
    doctorSpeciality: number[] = [],
    searchKey?: string,
    requestedTemplate?: string,
  ): Promise<Template[]> {
    const qb = this.templateRepo.createQueryBuilder('template')
      .leftJoinAndSelect('template.templateAccessRecords', 'access')
      .where('template.is_active = :active', { active: true })
      .andWhere('template.is_web_extension = :ext', { ext: false });

    switch (role) {
      /**
       * ADMIN
       */
      case 0:
        // Admin: See all templates
        break;

      /**
       * ORGANIZATION
       */
      case 1:
        qb.andWhere('template.template_type = :type', { type: 'organisation' })
          .andWhere('JSON_CONTAINS(access.organisations, :orgId, "$")', {
            orgId: orgId.toString(),
          });
        break;

      /**
       * DOCTOR
       */
      case 2:
        qb.andWhere(
          new Brackets((qb2: any) => {
            // global templates not restricted
            qb2.where('template.template_type = :type', { type: 'global' })
              .andWhere(
                'NOT JSON_CONTAINS(access.restricted_to, :userId, "$")',
                { userId: userId.toString() },
              );

            // templates accessible within org
            qb2.orWhere(
              new Brackets((orgQb: any) => {
                orgQb.where('JSON_CONTAINS(access.organisations, :orgId, "$")', {
                  orgId: orgId.toString(),
                })
                  .andWhere('access.visibility_type = "all"')
                  .andWhere(
                    new Brackets((specQb: any) => {
                      specQb
                        .where('access.specialities IS NULL')
                        .orWhere('JSON_LENGTH(access.specialities) = 0');

                      if (doctorSpeciality?.length) {
                        doctorSpeciality.forEach((specId, i) => {
                          specQb.orWhere(
                            `JSON_CONTAINS(access.specialities, :spec${i}, "$")`,
                            { [`spec${i}`]: specId.toString() },
                          );
                        });
                      }
                    }),
                  )

                  // Templates visible only to this doctor
                  .orWhere('JSON_CONTAINS(access.visibility_to, :userId, "$")', {
                    userId: userId.toString(),
                  })

                  // Restricted specialties or visible doctors
                  .orWhere(
                    new Brackets((restrictQb: any) => {
                      if (doctorSpeciality?.length) {
                        doctorSpeciality.forEach((specId, i) => {
                          restrictQb.orWhere(
                            `JSON_CONTAINS(access.specialities, :sp${i}, "$")`,
                            { [`sp${i}`]: specId.toString() },
                          );
                        });
                      }
                      restrictQb.andWhere(
                        '(access.visibility_type != "restricted" OR JSON_CONTAINS(access.visibility_to, :userId, "$"))',
                        { userId: userId.toString() },
                      );
                    }),
                  );
              }),
            );

            // not restricted by org
            qb2.andWhere(
              `NOT (JSON_CONTAINS(access.organisations, :orgId, "$") AND JSON_CONTAINS(access.restricted_to, :userId, "$"))`,
              { orgId: orgId.toString(), userId: userId.toString() },
            );
          }),
        );
        break;
    }

    // Apply search filter
    if (searchKey) {
      qb.andWhere(
        new Brackets((sqb: any) => {
          sqb.where('template.name LIKE :search', { search: `%${searchKey}%` });
          sqb.orWhere('template.template_type LIKE :search', {
            search: `%${searchKey}%`,
          });
        }),
      );
    }

    // Filter for requested templates
    if (requestedTemplate === 'true') {
        qb.andWhere('template.file_name IS NOT NULL')
        .andWhere('template.status = :status', { status: 'todo' });
    }

    return qb.select(['template.id', 'template.name']).getMany();
  }

  async getVersions(platform?: string, searchKey?: string, perPage = 10) {
    const query = this.versionRepository.createQueryBuilder('version');

    if (platform) {
      query.andWhere('version.platform = :platform', { platform });
    }

    if (searchKey) {
      query.andWhere('(version.version LIKE :key OR version.changeLog LIKE :key)', {
        key: `%${searchKey}%`,
      });
    }

    query.orderBy('version.created_at', 'DESC');

    const [data, total] = await query.take(perPage).skip(0).getManyAndCount();

    return {
      data: data,
      total: total,
      per_page: perPage,
      message: 'Versions fetched successfully',
      status: HttpStatus.OK,
    };
  } 

  async submitFeedback(dto: FeedbackSubmitDto) {
    console.log('Feedback:', dto);
  }

  async suspendUser(dto: SuspendUserDto, authUser: User) {
    try {
      const user = await this.userRepository.findOne({ where: { id: dto.userId } });
      if (!user) {
        return {
          success: false,
          message: 'User not found',
          statusCode: HttpStatus.NOT_FOUND,
        };
      }

      // Prevent admin from suspending another admin
      if (user.role_id === User.ROLE_ADMIN) {
        return {
          success: false,
          message: 'Cannot suspend admin accounts',
          statusCode: HttpStatus.FORBIDDEN,
        };
      }

      // Prevent admin from suspending themselves
      if (user.id === authUser.id) {
        return {
          success: false,
          message: 'Cannot suspend your own account',
          status: HttpStatus.FORBIDDEN,
        };
      }

      // Toggle suspension status
      const newStatus = !user.is_suspended;
      user.is_suspended = newStatus;
      // Note: User entity doesn't have suspensionReason or suspendedAt properties
      await this.userRepository.save(user);

      return {
        success: true,
        message: newStatus
          ? 'User suspended successfully'
          : 'User unsuspended successfully',
        statusCode: HttpStatus.OK,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }
  }

  async loginWithOtpToggle(user_id: number, otp: string) {  // user_id is the id of the user to toggle the OTP requirement
    try {
      const user = await this.userRepository.findOne({ where: { id: user_id } });
      if (!user) {
        return {
          success: false,
          message: 'User not found',
          statusCode: HttpStatus.NOT_FOUND,
        };
      }

      // Check if the OTP is correct
      if (user.email_otp !== otp) {
        return {
          success: false,
          message: 'Invalid OTP',
          statusCode: HttpStatus.UNAUTHORIZED,
        };
      }
      // Toggle OTP requirement
      const newOtpRequirement = !user.always_require_otp ? 1 : 0;
      user.always_require_otp = newOtpRequirement;
      user.email_otp = '';
      user.email_expires_at = new Date();
      user.email_otp_varified = false;
      user.email_verified_at = new Date();

      await this.userRepository.save(user);

      const message = newOtpRequirement
        ? 'OTP login requirement enabled for user successfully'
        : 'OTP login requirement disabled for user successfully';

      return {
        success: true,
        message: message,
        data: user,
        statusCode: HttpStatus.OK,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }
  }
  
  async getFeedbacks(search?: string, perPage?: number, currentPage?: number) {
    try {
      const whereCondition = search 
        ? { section: Like(`%${search}%`) }
        : {};

      const [feedbacks, total] = await this.feedbackReviewRepo.findAndCount({
        where: whereCondition,
        take: perPage ?? 10,
        skip: ((currentPage ? currentPage : 1) - 1) * (perPage ?? 10),
        order: { createdAt: 'DESC' },
      });
      
      return {
        success: true,
        message: 'Feedback retrieved successfully',
        data: feedbacks,
        total: total,
        per_page: perPage ?? 10,
        current_page: currentPage ?? 1,
        statusCode: HttpStatus.OK,
      };
    } catch (error) {
      console.error('Error fetching feedback:', error);
      return {
        success: false,
        message: 'Unexpected error occurred',
        error: error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }
  }
  async saveOrUpdateFormSchema(dto: FormFieldDto, userId: number) {
    try { 
      const user = await this.userRepository.findOne({ where: { id: userId } }); 
      const userDetails = await this.userRepository.findOne({ where: { id: userId } });
      if (!userDetails) {
        return {
          success: false,
          message: 'User not found',
          statusCode: HttpStatus.NOT_FOUND,
        };
      }
      // Note: Cannot save otherFields as User entity doesn't have this property
      userDetails.other_fields = JSON.stringify(dto);
      await this.userRepository.save(userDetails);
    
      return { message: 'Form schema saved successfully', status: 200 };
    } catch (error) {
      console.log(error);
      return { message: `Unexpected Error Occurred ${error?.message ?? ''}`, status: 500 };
    }
  }
}
