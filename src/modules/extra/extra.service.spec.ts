import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { HttpStatus, NotFoundException } from '@nestjs/common';
import { ExtraService } from './extra.service';
import { Country } from 'src/entities/country.entity';
import { User } from 'src/entities/user.entity';
import { VersionChange } from 'src/entities/version-change.entity';
import { DoctorSpecialization } from 'src/entities/doctor-specialization.entity';
import { Template } from 'src/entities/template.entity';
import { Transcription } from 'src/entities/transcription.entity';
import { FeedbackReview } from 'src/entities/feedback-review.entity';
import { Session } from 'src/entities/session.entity';
import moment from 'moment';

describe('ExtraService', () => {
  let service: ExtraService;
  let countryRepository: jest.Mocked<Repository<Country>>;
  let userRepository: jest.Mocked<Repository<User>>;
  let versionRepository: jest.Mocked<Repository<VersionChange>>;
  let doctorSpecRepo: jest.Mocked<Repository<DoctorSpecialization>>;
  let templateRepo: jest.Mocked<Repository<Template>>;
  let transcriptionRepo: jest.Mocked<Repository<Transcription>>;
  let feedbackReviewRepo: jest.Mocked<Repository<FeedbackReview>>;
  let sessionRepo: jest.Mocked<Repository<Session>>;

  const mockCountry: Country = {
    id: 1,
    name: 'United States',
    country_code: 'US',
    description: 'United States of America',
    state_id: 1,
    type_id: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Country;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    full_name: 'Test User',
    role_id: User.ROLE_ORGANISATION,
    is_suspended: false,
    always_require_otp: 0,
    email_otp: '123456',
    email_expires_at: new Date(),
    email_otp_verified: false,
    created_by_id: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as User;

  const mockTemplate: Template = {
    id: 1,
    name: 'Test Template',
    is_active: true,
    is_web_extension: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Template;

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getManyAndCount: jest.fn(),
  } as unknown as SelectQueryBuilder<Template>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExtraService,
        {
          provide: getRepositoryToken(Country),
          useValue: {
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(VersionChange),
          useValue: {
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(DoctorSpecialization),
          useValue: {
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Template),
          useValue: {
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Transcription),
          useValue: {
            count: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(FeedbackReview),
          useValue: {
            findAndCount: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Session),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<ExtraService>(ExtraService);
    countryRepository = module.get(getRepositoryToken(Country));
    userRepository = module.get(getRepositoryToken(User));
    versionRepository = module.get(getRepositoryToken(VersionChange));
    doctorSpecRepo = module.get(getRepositoryToken(DoctorSpecialization));
    templateRepo = module.get(getRepositoryToken(Template));
    transcriptionRepo = module.get(getRepositoryToken(Transcription));
    feedbackReviewRepo = module.get(getRepositoryToken(FeedbackReview));
    sessionRepo = module.get(getRepositoryToken(Session));

    jest.clearAllMocks();
  });

  describe('getCountriesList', () => {
    it('should return sorted countries list successfully', async () => {
      const countries = [
        { ...mockCountry, id: 1, name: 'Zimbabwe' },
        { ...mockCountry, id: 2, name: 'United States' },
        { ...mockCountry, id: 3, name: null },
        { ...mockCountry, id: 4, name: 'Australia' },
      ];

      countryRepository.find.mockResolvedValue(countries as Country[]);

      const result = await service.getCountriesList();

      expect(countryRepository.find).toHaveBeenCalled();
      expect(result.status).toBe(HttpStatus.OK);
      expect(result.message).toBe('Countries retrieved successfully');
      expect(result.data).toHaveLength(4);
      // Check that nulls come first, then sorted alphabetically
      expect(result.data[0].name).toBeNull();
      expect(result.data[1].name).toBe('Australia');
      expect(result.data[2].name).toBe('United States');
      expect(result.data[3].name).toBe('Zimbabwe');
    });

    it('should return empty array when no countries found', async () => {
      countryRepository.find.mockResolvedValue([]);

      const result = await service.getCountriesList();

      expect(result.data).toEqual([]);
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should handle countries with null names correctly', async () => {
      const countries = [
        { ...mockCountry, id: 1, name: null },
        { ...mockCountry, id: 2, name: null },
        { ...mockCountry, id: 3, name: 'Test' },
      ];

      countryRepository.find.mockResolvedValue(countries as Country[]);

      const result = await service.getCountriesList();

      expect(result.data[0].name).toBeNull();
      expect(result.data[1].name).toBeNull();
      expect(result.data[2].name).toBe('Test');
    });
  });

  describe('transformToResource', () => {
    it('should transform country to resource without baseUrl', () => {
      const result = service['transformToResource'](mockCountry);

      expect(result).toEqual({
        id: mockCountry.id,
        name: mockCountry.name,
        stateId: mockCountry.state_id,
        description: mockCountry.description,
        flagImage: undefined,
        timezone: undefined,
        dialCode: undefined,
      });
    });

    it('should transform country to resource with baseUrl and valid country_code', () => {
      const baseUrl = 'https://api.example.com';
      const result = service['transformToResource'](mockCountry, baseUrl);

      expect(result.flagImage).toBe(`${baseUrl}/api/v1/country-flag/${mockCountry.country_code}`);
    });

    it('should not set flagImage when country_code is "other"', () => {
      const countryWithOther = { ...mockCountry, country_code: 'other' };
      const baseUrl = 'https://api.example.com';
      const result = service['transformToResource'](countryWithOther, baseUrl);

      expect(result.flagImage).toBeUndefined();
    });

    it('should handle country with null values', () => {
      const countryWithNulls = {
        ...mockCountry,
        name: null,
        description: null,
        state_id: null,
      } as unknown as Country;
      const result = service['transformToResource'](countryWithNulls);

      expect(result.name).toBeNull();
      expect(result.description).toBeUndefined();
      expect(result.stateId).toBeUndefined();
    });
  });

  describe('getUserCommonSettings', () => {
    it('should return user settings for organisation user', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.getUserCommonSettings(1);

      expect(userRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.status).toBe(HttpStatus.OK);
      expect(result.message).toBe('User common settings retrieved successfully');
      expect(result.data).toEqual(mockUser);
    });

    it('should return not found for non-organisation user', async () => {
      const doctorUser = { ...mockUser, role_id: User.ROLE_DOCTOR } as unknown as User;
      userRepository.findOne.mockResolvedValue(doctorUser);

      const result = await service.getUserCommonSettings(1);

      expect(result.status).toBe(HttpStatus.NOT_FOUND);
      expect(result.message).toBe('User not found');
    });

    it('should return not found when user does not exist', async () => {
      userRepository.findOne.mockResolvedValue(null);

      const result = await service.getUserCommonSettings(999);

      expect(result.status).toBe(HttpStatus.NOT_FOUND);
      expect(result.message).toBe('User not found');
      expect(result.data).toBeNull();
    });
  });

  describe('getDynamicFields', () => {
    it('should return dynamic fields for organisation user', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.getDynamicFields(1);

      expect(userRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.status).toBe(HttpStatus.OK);
      expect(result.message).toBe('User dynamic fields retrieved successfully');
      expect(result.data).toEqual([]);
    });

    it('should return not found for non-organisation user', async () => {
      const doctorUser = { ...mockUser, role_id: User.ROLE_DOCTOR } as unknown as User;
      userRepository.findOne.mockResolvedValue(doctorUser);

      const result = await service.getDynamicFields(1);

      expect(result.status).toBe(HttpStatus.NOT_FOUND);
      expect(result.message).toBe('User not found');
      expect(result.data).toBeNull();
    });

    it('should return not found when user does not exist', async () => {
      userRepository.findOne.mockResolvedValue(null);

      const result = await service.getDynamicFields(999);

      expect(result.status).toBe(HttpStatus.NOT_FOUND);
      expect(result.message).toBe('User not found');
    });
  });

  describe('getSummaryTemplateAccess', () => {
    it('should return templates successfully for organisation user', async () => {
      const orgUser = { ...mockUser, role_id: User.ROLE_ORGANISATION } as unknown as User;
      const mockTemplates = [mockTemplate];

      doctorSpecRepo.find.mockResolvedValue([]);
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      const result = await service.getSummaryTemplateAccess(orgUser);

      expect(result.success).toBe(true);
      expect(result.statusCode).toBe(HttpStatus.OK);
      expect(result.message).toBe('Templates fetched successfully');
      expect(result.data).toEqual(mockTemplates);
    });

    it('should return templates successfully for doctor user with specializations', async () => {
      const doctorUser = { ...mockUser, role_id: User.ROLE_DOCTOR, created_by_id: 5 } as unknown as User;
      const mockTemplates = [mockTemplate];
      const mockSpecializations = [
        { specialization_id: 1 },
        { specialization_id: 2 },
      ];

      doctorSpecRepo.find.mockResolvedValue(mockSpecializations as DoctorSpecialization[]);
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      const result = await service.getSummaryTemplateAccess(doctorUser);

      expect(doctorSpecRepo.find).toHaveBeenCalledWith({
        where: { created_by_id: doctorUser.id },
        select: ['specialization_id'],
      });
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockTemplates);
    });

    it('should return not found when no templates found', async () => {
      const orgUser = { ...mockUser, role_id: User.ROLE_ORGANISATION } as unknown as User;

      doctorSpecRepo.find.mockResolvedValue([]);
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getSummaryTemplateAccess(orgUser);

      expect(result.status).toBe(HttpStatus.NOT_FOUND);
      expect(result.message).toBe('No templates found');
      expect(result.data).toEqual([]);
    });

    it('should throw NotFoundException when user is null', async () => {
      await expect(service.getSummaryTemplateAccess(null as any)).rejects.toThrow(
        new NotFoundException('User not found'),
      );
    });

    it('should apply search key filter', async () => {
      const orgUser = { ...mockUser, role_id: User.ROLE_ORGANISATION } as unknown as User;
      const mockTemplates = [mockTemplate];

      doctorSpecRepo.find.mockResolvedValue([]);
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.getSummaryTemplateAccess(orgUser, 'test');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });
  });

  describe('checkTranscriptionRestriction', () => {
    it('should return success when limit not exceeded', async () => {
      const stats = {
        today_count: 5,
        limit: 10,
        is_limit_applicable: true,
      };

      userRepository.findOne.mockResolvedValue(mockUser);
      jest.spyOn(service, 'getDailyStats').mockResolvedValue(stats);

      const result = await service.checkTranscriptionRestriction(1, '/some/path');

      expect(result.success).toBe(true);
      expect(result.statusCode).toBe(200);
      expect(result.show).toBe(true);
      expect(result.data).toEqual(stats);
    });

    it('should return limit exceeded when check restriction path and limit exceeded', async () => {
      const stats = {
        today_count: 10,
        limit: 10,
        is_limit_applicable: true,
      };

      userRepository.findOne.mockResolvedValue(mockUser);
      jest.spyOn(service, 'getDailyStats').mockResolvedValue(stats);

      const result = await service.checkTranscriptionRestriction(
        1,
        '/check-transcription-restriction',
      );

      expect(result.success).toBe(false);
      expect(result.statusCode).toBe(429);
      expect(result.message).toContain('Daily transcript limit exceeded');
    });

    it('should return success when limit not applicable', async () => {
      const stats = {
        today_count: 15,
        limit: 10,
        is_limit_applicable: false,
      };

      userRepository.findOne.mockResolvedValue(mockUser);
      jest.spyOn(service, 'getDailyStats').mockResolvedValue(stats);

      const result = await service.checkTranscriptionRestriction(
        1,
        '/check-transcription-restriction',
      );

      expect(result.success).toBe(true);
      expect(result.statusCode).toBe(200);
    });

    it('should throw NotFoundException when user not found', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await expect(
        service.checkTranscriptionRestriction(999, '/some/path'),
      ).rejects.toThrow(new NotFoundException('User not found'));
    });

    it('should handle errors and rethrow them', async () => {
      userRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(
        service.checkTranscriptionRestriction(1, '/some/path'),
      ).rejects.toThrow('Database error');
    });
  });

  describe('getDailyStats', () => {
    it('should return daily stats successfully', async () => {
      const today = moment().startOf('day').toDate();
      const tomorrow = moment().add(1, 'day').startOf('day').toDate();
      const count = 5;

      transcriptionRepo.count.mockResolvedValue(count);

      const result = await service.getDailyStats(1);

      expect(transcriptionRepo.count).toHaveBeenCalledWith({
        where: {
          created_by_id: 1,
          transcription: expect.anything(),
          createdAt: expect.anything(),
        },
      });
      expect(result.today_count).toBe(count);
      expect(result.limit).toBe(10);
      expect(result.is_limit_applicable).toBe(true);
    });

    it('should return zero count when no transcriptions found', async () => {
      transcriptionRepo.count.mockResolvedValue(0);

      const result = await service.getDailyStats(1);

      expect(result.today_count).toBe(0);
    });
  });

  describe('accessibleTemplates', () => {
    it('should return all templates for admin role', async () => {
      const mockTemplates = [mockTemplate];
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      const result = await service.accessibleTemplates(0, 1, 1);

      expect(templateRepo.createQueryBuilder).toHaveBeenCalledWith('template');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalled();
      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(result).toEqual(mockTemplates);
    });

    it('should filter templates for organisation role', async () => {
      const mockTemplates = [mockTemplate];
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(1, 1, 5);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should filter templates for doctor role', async () => {
      const mockTemplates = [mockTemplate];
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(2, 1, 5, [1, 2]);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should apply search filter when searchKey provided', async () => {
      const mockTemplates = [mockTemplate];
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(0, 1, 1, [], 'test');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should filter requested templates when requestedTemplate is true', async () => {
      const mockTemplates = [mockTemplate];
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(0, 1, 1, [], undefined, 'true');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should handle multiple doctor specialities', async () => {
      const mockTemplates = [mockTemplate];
      (templateRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(2, 1, 5, [1, 2, 3]);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });
  });

  describe('getVersions', () => {
    it('should return versions without filters', async () => {
      const mockVersions = [
        { id: 1, version: '1.0.0', platform: 'ios', changeLog: 'Initial release' },
      ];
      const mockVersionQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockVersions, 1]),
      };

      (versionRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockVersionQueryBuilder);

      const result = await service.getVersions();

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.message).toBe('Versions fetched successfully');
      expect(result.data).toEqual(mockVersions);
      expect(result.total).toBe(1);
      expect(result.per_page).toBe(10);
    });

    it('should filter by platform', async () => {
      const mockVersions = [{ id: 1, version: '1.0.0', platform: 'android' }];
      const mockVersionQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockVersions, 1]),
      };

      (versionRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockVersionQueryBuilder);

      await service.getVersions('android');

      expect(mockVersionQueryBuilder.andWhere).toHaveBeenCalledWith(
        'version.platform = :platform',
        { platform: 'android' },
      );
    });

    it('should filter by searchKey', async () => {
      const mockVersions = [{ id: 1, version: '1.0.0' }];
      const mockVersionQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockVersions, 1]),
      };

      (versionRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockVersionQueryBuilder);

      await service.getVersions(undefined, 'test');

      expect(mockVersionQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should use custom perPage value', async () => {
      const mockVersions: VersionChange[] = [];
      const mockVersionQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockVersions, 0]),
      };

      (versionRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockVersionQueryBuilder);

      const result = await service.getVersions(undefined, undefined, 20);

      expect(mockVersionQueryBuilder.take).toHaveBeenCalledWith(20);
      expect(result.per_page).toBe(20);
    });
  });

  describe('submitFeedback', () => {
    it('should log feedback', async () => {
      const dto = {
        sessionId: 1,
        rating: 5,
        comment: 'Great service',
      };
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await service.submitFeedback(dto as any);

      expect(consoleSpy).toHaveBeenCalledWith('Feedback:', dto);
      consoleSpy.mockRestore();
    });
  });

  describe('suspendUser', () => {
    it('should suspend user successfully', async () => {
      const dto = { userId: 2, reason: 'Violation' };
      const userToSuspend = { ...mockUser, id: 2, is_suspended: false } as unknown as User;
      const authUser = { ...mockUser, id: 1 } as unknown as User;

      userRepository.findOne.mockResolvedValue(userToSuspend);
      userRepository.save.mockResolvedValue({ ...userToSuspend, is_suspended: true } as unknown as User);

      const result = await service.suspendUser(dto as any, authUser);

      expect(userRepository.findOne).toHaveBeenCalledWith({ where: { id: dto.userId } });
      expect(userRepository.save).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.message).toBe('User suspended successfully');
      expect(result.statusCode).toBe(HttpStatus.OK);
    });

    it('should unsuspend user successfully', async () => {
      const dto = { userId: 2, reason: 'Resolved' };
      const userToUnsuspend = { ...mockUser, id: 2, is_suspended: true } as unknown as User;
      const authUser = { ...mockUser, id: 1 } as unknown as User;

      userRepository.findOne.mockResolvedValue(userToUnsuspend);
      userRepository.save.mockResolvedValue({ ...userToUnsuspend, is_suspended: false } as unknown as User);

      const result = await service.suspendUser(dto as any, authUser);

      expect(result.success).toBe(true);
      expect(result.message).toBe('User unsuspended successfully');
    });

    it('should return error when user not found', async () => {
      const dto = { userId: 999, reason: 'Test' };
      const authUser = { ...mockUser, id: 1 } as unknown as User;

      userRepository.findOne.mockResolvedValue(null);

      const result = await service.suspendUser(dto as any, authUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('User not found');
      expect(result.statusCode).toBe(HttpStatus.NOT_FOUND);
    });

    it('should prevent suspending admin accounts', async () => {
      const dto = { userId: 2, reason: 'Test' };
      const adminUser = { ...mockUser, id: 2, role_id: User.ROLE_ADMIN } as unknown as User;
      const authUser = { ...mockUser, id: 1 } as unknown as User;

      userRepository.findOne.mockResolvedValue(adminUser);

      const result = await service.suspendUser(dto as any, authUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Cannot suspend admin accounts');
      expect(result.statusCode).toBe(HttpStatus.FORBIDDEN);
    });

    it('should prevent admin from suspending themselves', async () => {
      const dto = { userId: 1, reason: 'Test' };
      const authUser = { ...mockUser, id: 1 } as unknown as User;

      userRepository.findOne.mockResolvedValue(authUser);

      const result = await service.suspendUser(dto as any, authUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Cannot suspend your own account');
      expect(result.status).toBe(HttpStatus.FORBIDDEN);
    });

    it('should handle errors gracefully', async () => {
      const dto = { userId: 2, reason: 'Test' };
      const authUser = { ...mockUser, id: 1 } as unknown as User;

      userRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.suspendUser(dto as any, authUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    });
  });

  describe('loginWithOtpToggle', () => {
    it('should enable OTP requirement successfully', async () => {
      const userId = 1;
      const otp = '123456';
      const user = { ...mockUser, always_require_otp: 0, email_otp: otp } as unknown as User;

      userRepository.findOne.mockResolvedValue(user);
      userRepository.save.mockResolvedValue({ ...user, always_require_otp: 1 } as unknown as User);

      const result = await service.loginWithOtpToggle(userId, otp);

      expect(userRepository.findOne).toHaveBeenCalledWith({ where: { id: userId } });
      expect(userRepository.save).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.message).toBe('OTP login requirement enabled for user successfully');
      expect(result.statusCode).toBe(HttpStatus.OK);
    });

    it('should disable OTP requirement successfully', async () => {
      const userId = 1;
      const otp = '123456';
      const user = { ...mockUser, always_require_otp: 1, email_otp: otp } as unknown as User;

      userRepository.findOne.mockResolvedValue(user);
      userRepository.save.mockResolvedValue({ ...user, always_require_otp: 0 } as unknown as User);

      const result = await service.loginWithOtpToggle(userId, otp);

      expect(result.success).toBe(true);
      expect(result.message).toBe('OTP login requirement disabled for user successfully');
    });

    it('should return error when user not found', async () => {
      const userId = 999;
      const otp = '123456';

      userRepository.findOne.mockResolvedValue(null);

      const result = await service.loginWithOtpToggle(userId, otp);

      expect(result.success).toBe(false);
      expect(result.message).toBe('User not found');
      expect(result.statusCode).toBe(HttpStatus.NOT_FOUND);
    });

    it('should return error when OTP is invalid', async () => {
      const userId = 1;
      const otp = 'wrong-otp';
      const user = { ...mockUser, email_otp: '123456' } as unknown as User;

      userRepository.findOne.mockResolvedValue(user);

      const result = await service.loginWithOtpToggle(userId, otp);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid OTP');
      expect(result.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should handle errors gracefully', async () => {
      const userId = 1;
      const otp = '123456';

      userRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.loginWithOtpToggle(userId, otp);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    });
  });

  describe('getFeedbacks', () => {
    it('should return feedbacks successfully without filters', async () => {
      const mockFeedbacks: FeedbackReview[] = [
        { id: 1, section: 'transcription', rating: 5, review: 'Great', user_id: 1, session_id: 1, status_id: 1, createdAt: new Date(), updatedAt: new Date() } as FeedbackReview,
      ];
      const total = 1;

      feedbackReviewRepo.findAndCount.mockResolvedValue([mockFeedbacks, total]);

      const result = await service.getFeedbacks();

      expect(feedbackReviewRepo.findAndCount).toHaveBeenCalledWith({
        where: {},
        take: 10,
        skip: 0,
        order: { createdAt: 'DESC' },
      });
      expect(result.success).toBe(true);
      expect(result.message).toBe('Feedback retrieved successfully');
      expect(result.data).toEqual(mockFeedbacks);
      expect(result.total).toBe(total);
      expect(result.per_page).toBe(10);
      expect(result.current_page).toBe(1);
      expect(result.statusCode).toBe(HttpStatus.OK);
    });

    it('should filter feedbacks by search term', async () => {
      const mockFeedbacks: FeedbackReview[] = [{ id: 1, section: 'transcription', user_id: 1, session_id: 1, status_id: 1, createdAt: new Date(), updatedAt: new Date() } as FeedbackReview];
      const total = 1;

      feedbackReviewRepo.findAndCount.mockResolvedValue([mockFeedbacks, total]);

      await service.getFeedbacks('transcription');

      expect(feedbackReviewRepo.findAndCount).toHaveBeenCalledWith({
        where: { section: expect.anything() },
        take: 10,
        skip: 0,
        order: { createdAt: 'DESC' },
      });
    });

    it('should handle pagination correctly', async () => {
      const mockFeedbacks: FeedbackReview[] = [];
      const total = 25;

      feedbackReviewRepo.findAndCount.mockResolvedValue([mockFeedbacks, total]);

      const result = await service.getFeedbacks(undefined, 5, 2);

      expect(feedbackReviewRepo.findAndCount).toHaveBeenCalledWith({
        where: {},
        take: 5,
        skip: 5,
        order: { createdAt: 'DESC' },
      });
      expect(result.per_page).toBe(5);
      expect(result.current_page).toBe(2);
    });

    it('should handle errors gracefully', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      feedbackReviewRepo.findAndCount.mockRejectedValue(new Error('Database error'));

      const result = await service.getFeedbacks();

      expect(result.success).toBe(false);
      expect(result.message).toBe('Unexpected error occurred');
      expect(result.error).toBe('Database error');
      expect(result.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      consoleErrorSpy.mockRestore();
    });
  });

  describe('saveOrUpdateFormSchema', () => {
    it('should save form schema successfully', async () => {
      const dto = { label: 'Email', type: 'text' };
      const userId = 1;
      const user = { ...mockUser, other_fields: null } as unknown as User;

      userRepository.findOne
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(user);
      userRepository.save.mockResolvedValue({
        ...user,
        other_fields: JSON.stringify(dto),
      } as unknown as User);

      const result = await service.saveOrUpdateFormSchema(dto as any, userId);

      expect(userRepository.findOne).toHaveBeenCalledWith({ where: { id: userId } });
      expect(userRepository.save).toHaveBeenCalled();
      expect(result.message).toBe('Form schema saved successfully');
      expect(result.status).toBe(200);
    });

    it('should return error when user not found', async () => {
      const dto = { label: 'Email' };
      const userId = 999;

      userRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      const result = await service.saveOrUpdateFormSchema(dto as any, userId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('User not found');
      expect(result.statusCode).toBe(HttpStatus.NOT_FOUND);
    });

    it('should handle errors gracefully', async () => {
      const dto = { label: 'Email' };
      const userId = 1;
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      userRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.saveOrUpdateFormSchema(dto as any, userId);

      expect(result.message).toContain('Unexpected Error Occurred');
      expect(result.status).toBe(500);
      consoleLogSpy.mockRestore();
    });
  });
});

