import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus, HttpException } from '@nestjs/common';
import { AdminSettingService, AuthUserLike, USER_ROLE } from './admin-setting.service';
import { AdminSetting } from 'src/entities/admin-setting.entity';
import { Transcription } from 'src/entities/transcription.entity';
import { User } from 'src/entities/user.entity';
import dayjs from 'dayjs';

describe('AdminSettingService', () => {
  let service: AdminSettingService;
  let adminSettingRepository: jest.Mocked<Repository<AdminSetting>>;
  let transcriptionRepository: jest.Mocked<Repository<Transcription>>;

  const mockAdminSetting: AdminSetting = {
    id: 1,
    admin_setting_key: 'test_key',
    admin_setting_value: 'test_value',
    admin_setting_meta_data: { test: 'data' },
    createdAt: new Date(),
    updatedAt: new Date(),
  } as AdminSetting;

  const mockOrganisationUser: AuthUserLike = {
    id: 1,
    role_id: User.ROLE_ORGANISATION,
    created_by_id: null,
  };

  const mockDoctorUser: AuthUserLike = {
    id: 2,
    role_id: User.ROLE_DOCTOR,
    created_by_id: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminSettingService,
        {
          provide: getRepositoryToken(AdminSetting),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            upsert: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Transcription),
          useValue: {
            count: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AdminSettingService>(AdminSettingService);
    adminSettingRepository = module.get(getRepositoryToken(AdminSetting));
    transcriptionRepository = module.get(getRepositoryToken(Transcription));

    jest.clearAllMocks();
  });

  describe('index', () => {
    it('should return all admin settings', async () => {
      const mockSettings = [mockAdminSetting];

      adminSettingRepository.find.mockResolvedValue(mockSettings);

      const result = await service.index();

      expect(adminSettingRepository.find).toHaveBeenCalled();
      expect(result).toEqual({
        data: mockSettings,
        message: 'Admin settings fetched successfully',
      });
    });

    it('should throw HttpException when no settings found', async () => {
      adminSettingRepository.find.mockResolvedValue([]);

      await expect(service.index()).rejects.toThrow(
        new HttpException('No admin settings found', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw HttpException when settings is null', async () => {
      adminSettingRepository.find.mockResolvedValue(null as any);

      await expect(service.index()).rejects.toThrow(
        new HttpException('No admin settings found', HttpStatus.NOT_FOUND),
      );
    });
  });

  describe('show', () => {
    it('should return admin setting when found', async () => {
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);

      const result = await service.show('test_key');

      expect(adminSettingRepository.findOne).toHaveBeenCalledWith({
        where: { admin_setting_key: 'test_key' },
      });
      expect(result).toEqual({
        data: mockAdminSetting,
        message: 'Admin setting fetched successfully',
      });
    });

    it('should return null when setting not found', async () => {
      adminSettingRepository.findOne.mockResolvedValue(null);

      const result = await service.show('non_existent_key');

      expect(result).toEqual({
        data: null,
        message: 'Admin setting not found',
      });
    });
  });

  describe('store', () => {
    it('should create a new admin setting', async () => {
      const payload = { key: 'new_key', value: 'new_value' };

      adminSettingRepository.upsert.mockResolvedValue({ identifiers: [{ admin_setting_key: 'new_key' }], generatedMaps: [] } as any);
      adminSettingRepository.findOne.mockResolvedValue({ ...mockAdminSetting, admin_setting_key: 'new_key', admin_setting_value: 'new_value' } as AdminSetting);

      const result = await service.store(payload);

      expect(adminSettingRepository.upsert).toHaveBeenCalledWith(
        {
          admin_setting_key: payload.key,
          admin_setting_value: payload.value,
          admin_setting_meta_data: undefined,
        },
        ['admin_setting_key'],
      );
      expect(result.message).toBe('Admin setting updated successfully.');
    });

    it('should update existing admin setting', async () => {
      const payload = { key: 'test_key', value: 'updated_value' };

      adminSettingRepository.upsert.mockResolvedValue({ identifiers: [{ admin_setting_key: 'test_key' }], generatedMaps: [] } as any);
      adminSettingRepository.findOne.mockResolvedValue({ ...mockAdminSetting, admin_setting_value: 'updated_value' } as AdminSetting);

      const result = await service.store(payload);

      expect(adminSettingRepository.upsert).toHaveBeenCalled();
      expect(result.data?.admin_setting_value).toBe('updated_value');
    });

    it('should stringify meta_data when it is an object', async () => {
      const payload = { key: 'test_key', meta_data: { test: 'data' } };

      adminSettingRepository.upsert.mockResolvedValue({ identifiers: [{ admin_setting_key: 'test_key' }], generatedMaps: [] } as any);
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);

      await service.store(payload);

      expect(adminSettingRepository.upsert).toHaveBeenCalledWith(
        {
          admin_setting_key: payload.key,
          admin_setting_value: undefined,
          admin_setting_meta_data: JSON.stringify(payload.meta_data),
        },
        ['admin_setting_key'],
      );
    });

    it('should handle null meta_data', async () => {
      const payload = { key: 'test_key', meta_data: null };

      adminSettingRepository.upsert.mockResolvedValue({ identifiers: [{ admin_setting_key: 'test_key' }], generatedMaps: [] } as any);
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);

      await service.store(payload);

      expect(adminSettingRepository.upsert).toHaveBeenCalledWith(
        {
          admin_setting_key: payload.key,
          admin_setting_value: undefined,
          admin_setting_meta_data: undefined,
        },
        ['admin_setting_key'],
      );
    });

    it('should throw HttpException when key is missing', async () => {
      const payload = { key: '' };

      await expect(service.store(payload)).rejects.toThrow(
        new HttpException('key is required', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when upsert fails', async () => {
      const payload = { key: 'test_key', value: 'value' };

      adminSettingRepository.upsert.mockResolvedValue(null as any);

      await expect(service.store(payload)).rejects.toThrow(
        new HttpException('Unable to update admin setting', HttpStatus.INTERNAL_SERVER_ERROR),
      );
    });
  });

  describe('destroy', () => {
    it('should delete admin setting successfully', async () => {
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);
      adminSettingRepository.delete.mockResolvedValue({ affected: 1 } as any);

      const result = await service.destroy('test_key');

      expect(adminSettingRepository.findOne).toHaveBeenCalledWith({
        where: { admin_setting_key: 'test_key' },
      });
      expect(adminSettingRepository.delete).toHaveBeenCalledWith({
        admin_setting_key: 'test_key',
      });
      expect(result).toEqual({
        data: [],
        message: 'Admin setting deleted successfully',
      });
    });

    it('should throw HttpException when setting not found', async () => {
      adminSettingRepository.findOne.mockResolvedValue(null);

      await expect(service.destroy('non_existent_key')).rejects.toThrow(
        new HttpException('Admin setting not found', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw HttpException when delete fails', async () => {
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);
      adminSettingRepository.delete.mockResolvedValue({ affected: 0 } as any);

      await expect(service.destroy('test_key')).rejects.toThrow(
        new HttpException('Unable to delete admin setting', HttpStatus.INTERNAL_SERVER_ERROR),
      );
    });

    it('should throw HttpException when delete returns null', async () => {
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);
      adminSettingRepository.delete.mockResolvedValue(null as any);

      await expect(service.destroy('test_key')).rejects.toThrow(
        new HttpException('Unable to delete admin setting', HttpStatus.INTERNAL_SERVER_ERROR),
      );
    });
  });

  describe('showWeb', () => {
    it('should return admin setting for non-medical-codes key', async () => {
      adminSettingRepository.findOne.mockResolvedValue(mockAdminSetting);

      const result = await service.showWeb('other_key', mockOrganisationUser);

      expect(result).toEqual({
        data: mockAdminSetting,
        message: 'Admin setting fetched successfully',
      });
    });

    it('should return null when setting not found', async () => {
      adminSettingRepository.findOne.mockResolvedValue(null);

      const result = await service.showWeb('non_existent_key', mockOrganisationUser);

      expect(result).toEqual({
        data: null,
        message: 'Admin setting not found',
      });
    });

    it('should return augmented setting for is_use_medical_codes key', async () => {
      const medicalCodesSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'is_use_medical_codes',
        admin_setting_meta_data: JSON.stringify({ is_global: false, organization_ids: [1] }),
      };

      adminSettingRepository.findOne.mockResolvedValue(medicalCodesSetting as AdminSetting);

      const result = await service.showWeb('is_use_medical_codes', mockOrganisationUser);

      expect(result.data).toHaveProperty('is_use_medical_codes');
      expect(result.data).not.toHaveProperty('admin_setting_meta_data');
    });
  });

  describe('isUseIcdCodes', () => {
    it('should return true when is_global is true', () => {
      const setting = {
        meta_data: { is_global: true },
      };

      const result = service.isUseIcdCodes(mockOrganisationUser, setting);

      expect(result).toBe(true);
    });

    it('should return true for organisation user when id is in organization_ids', () => {
      const setting = {
        meta_data: { is_global: false, organization_ids: [1, 2], doctor_ids: [] },
      };

      const result = service.isUseIcdCodes(mockOrganisationUser, setting);

      expect(result).toBe(true);
    });

    it('should return false for organisation user when id is not in organization_ids', () => {
      const setting = {
        meta_data: { is_global: false, organization_ids: [2, 3], doctor_ids: [] },
      };

      const result = service.isUseIcdCodes(mockOrganisationUser, setting);

      expect(result).toBe(false);
    });

    it('should return true for doctor user when created_by_id is in organization_ids', () => {
      const setting = {
        meta_data: { is_global: false, organization_ids: [1], doctor_ids: [] },
      };

      const result = service.isUseIcdCodes(mockDoctorUser, setting);

      expect(result).toBe(true);
    });

    it('should return true for doctor user when id is in doctor_ids', () => {
      const setting = {
        meta_data: { is_global: false, organization_ids: [], doctor_ids: [2] },
      };

      const result = service.isUseIcdCodes(mockDoctorUser, setting);

      expect(result).toBe(true);
    });

    it('should return false for doctor user when neither condition is met', () => {
      const setting = {
        meta_data: { is_global: false, organization_ids: [3], doctor_ids: [4] },
      };

      const result = service.isUseIcdCodes(mockDoctorUser, setting);

      expect(result).toBe(false);
    });

    it('should parse string meta_data', () => {
      const setting = {
        meta_data: JSON.stringify({ is_global: true }),
      };

      const result = service.isUseIcdCodes(mockOrganisationUser, setting);

      expect(result).toBe(true);
    });

    it('should handle missing meta_data', () => {
      const setting = {};

      const result = service.isUseIcdCodes(mockOrganisationUser, setting);

      expect(result).toBe(false);
    });

    it('should handle null meta_data', () => {
      const setting = { meta_data: null };

      const result = service.isUseIcdCodes(mockOrganisationUser, setting);

      expect(result).toBe(false);
    });
  });

  describe('getDailyTranscriptLimit', () => {
    it('should return daily transcript limit setting', async () => {
      const limitSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_meta_data: JSON.stringify({ is_global: true, user_ids: [1, 2] }),
      };

      adminSettingRepository.findOne.mockResolvedValue(limitSetting as AdminSetting);

      const result = await service.getDailyTranscriptLimit();

      expect(adminSettingRepository.findOne).toHaveBeenCalledWith({
        where: { admin_setting_key: 'daily_transcript_limit' },
      });
      expect(result.data).toEqual({ is_global: true, user_ids: [1, 2] });
      expect(result.message).toBe('Daily transcript limit setting fetched successfully');
    });

    it('should parse string meta_data', async () => {
      const limitSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_meta_data: JSON.stringify({ test: 'data' }),
      };

      adminSettingRepository.findOne.mockResolvedValue(limitSetting as AdminSetting);

      const result = await service.getDailyTranscriptLimit();

      expect(result.data).toEqual({ test: 'data' });
    });

    it('should handle object meta_data', async () => {
      const limitSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_meta_data: { test: 'data' },
      };

      adminSettingRepository.findOne.mockResolvedValue(limitSetting as AdminSetting);

      const result = await service.getDailyTranscriptLimit();

      expect(result.data).toEqual({ test: 'data' });
    });

    it('should return empty object when meta_data is null', async () => {
      const limitSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_meta_data: null,
      };

      adminSettingRepository.findOne.mockResolvedValue(limitSetting as AdminSetting);

      const result = await service.getDailyTranscriptLimit();

      expect(result.data).toEqual({});
    });

    it('should throw HttpException when setting not found', async () => {
      adminSettingRepository.findOne.mockResolvedValue(null);

      await expect(service.getDailyTranscriptLimit()).rejects.toThrow(
        new HttpException('Daily transcript limit setting not found', HttpStatus.NOT_FOUND),
      );
    });
  });

  describe('updateDailyTranscriptLimit', () => {
    it('should update daily transcript limit successfully', async () => {
      const payload = { limit: 50, is_global: true, user_ids: [1, 2], user_limits: [10, 20] };
      const existingSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_meta_data: JSON.stringify({ old: 'data' }),
      };

      adminSettingRepository.findOne.mockResolvedValue(existingSetting as AdminSetting);

      const result = await service.updateDailyTranscriptLimit(payload);

      expect(adminSettingRepository.findOne).toHaveBeenCalledWith({
        where: { admin_setting_key: 'daily_transcript_limit' },
      });
      expect(result.message).toBe('Daily transcript limit updated successfully');
    });

    it('should throw HttpException when limit is less than 1', async () => {
      const payload = { limit: 0 };

      await expect(service.updateDailyTranscriptLimit(payload)).rejects.toThrow(
        new HttpException('limit must be between 1 and 100', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when limit is greater than 100', async () => {
      const payload = { limit: 101 };

      await expect(service.updateDailyTranscriptLimit(payload)).rejects.toThrow(
        new HttpException('limit must be between 1 and 100', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when limit is not an integer', async () => {
      const payload = { limit: 50.5 };

      await expect(service.updateDailyTranscriptLimit(payload)).rejects.toThrow(
        new HttpException('limit must be between 1 and 100', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should handle default values for optional fields', async () => {
      const payload = { limit: 50 };
      const existingSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
      };

      adminSettingRepository.findOne.mockResolvedValue(existingSetting as AdminSetting);

      await service.updateDailyTranscriptLimit(payload);

      expect(adminSettingRepository.findOne).toHaveBeenCalled();
    });

    it('should parse string meta_data when updating', async () => {
      const payload = { limit: 50 };
      const existingSetting = {
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_meta_data: JSON.stringify({ old: 'data' }),
      };

      adminSettingRepository.findOne.mockResolvedValue(existingSetting as AdminSetting);

      await service.updateDailyTranscriptLimit(payload);

      expect(existingSetting.admin_setting_meta_data).toEqual({ old: 'data' });
    });
  });

  describe('getDailyTranscriptStats', () => {
    it('should return daily transcript stats', async () => {
      const userId = 1;
      jest.spyOn(service, 'getDailyStats').mockResolvedValue({
        todayCount: 5,
        limit: 10,
        remaining: 5,
        isLimitApplicable: true,
        resetTime: '2024-01-02 00:00:00',
      });

      const result = await service.getDailyTranscriptStats(userId, false);

      expect(result).toEqual({
        data: {},
        message: 'Daily transcript statistics',
      });
    });

    it('should throw HttpException when limit exceeded and isCheckRestrictionRoute is true', async () => {
      const userId = 1;
      jest.spyOn(service, 'getDailyStats').mockResolvedValue({
        todayCount: 10,
        limit: 10,
        remaining: 0,
        isLimitApplicable: true,
        resetTime: '2024-01-02 00:00:00',
      });

      await expect(service.getDailyTranscriptStats(userId, true)).rejects.toThrow(HttpException);
    });

    it('should not throw when limit not exceeded', async () => {
      const userId = 1;
      jest.spyOn(service, 'getDailyStats').mockResolvedValue({
        todayCount: 5,
        limit: 10,
        remaining: 5,
        isLimitApplicable: true,
        resetTime: '2024-01-02 00:00:00',
      });

      const result = await service.getDailyTranscriptStats(userId, true);

      expect(result).toEqual({
        data: {},
        message: 'Daily transcript statistics',
      });
    });

    it('should handle string userId', async () => {
      const userId = '1';
      jest.spyOn(service, 'getDailyStats').mockResolvedValue({
        todayCount: 5,
        limit: 10,
        remaining: 5,
        isLimitApplicable: true,
        resetTime: '2024-01-02 00:00:00',
      });

      await service.getDailyTranscriptStats(userId, false);

      expect(service.getDailyStats).toHaveBeenCalledWith(1);
    });
  });

  describe('getMyDailyTranscriptStats', () => {
    it('should return daily transcript stats for current user', async () => {
      const currentUser: AuthUserLike = { id: 1, role_id: User.ROLE_DOCTOR };
      jest.spyOn(service, 'getDailyTranscriptStats').mockResolvedValue({
        data: {},
        message: 'Daily transcript statistics',
      });

      const result = await service.getMyDailyTranscriptStats(currentUser);

      expect(service.getDailyTranscriptStats).toHaveBeenCalledWith(currentUser.id, false);
      expect(result).toEqual({
        data: {},
        message: 'Daily transcript statistics',
      });
    });
  });

  describe('getDailyStats', () => {
    it('should return daily stats with limit applicable', async () => {
      const userId = 1;
      const today = dayjs().startOf('day').toDate();
      const tomorrow = dayjs().add(1, 'day').startOf('day').toDate();

      transcriptionRepository.count.mockResolvedValue(5);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: '10',
        admin_setting_meta_data: JSON.stringify({ applicableUserIds: [1] }),
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(transcriptionRepository.count).toHaveBeenCalled();
      expect(result.todayCount).toBe(5);
      expect(result.limit).toBe(10);
      expect(result.remaining).toBe(5);
      expect(result.isLimitApplicable).toBe(true);
      expect(result.resetTime).toBe(dayjs(tomorrow).format('YYYY-MM-DD HH:mm:ss'));
    });

    it('should return daily stats with limit not applicable', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(5);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: '10',
        admin_setting_meta_data: JSON.stringify({ applicableUserIds: [2] }),
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(result.limit).toBe(null);
      expect(result.remaining).toBe(null);
      expect(result.isLimitApplicable).toBe(false);
    });

    it('should handle null limit setting value', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(5);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: undefined,
        admin_setting_meta_data: JSON.stringify({ applicableUserIds: [1] }),
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(result.limit).toBe(null);
    });

    it('should handle missing limit setting', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(5);
      adminSettingRepository.findOne.mockResolvedValue(null);

      const result = await service.getDailyStats(userId);

      expect(result.limit).toBe(null);
      expect(result.isLimitApplicable).toBe(false);
    });

    it('should calculate remaining correctly', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(8);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: '10',
        admin_setting_meta_data: JSON.stringify({ applicableUserIds: [1] }),
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(result.remaining).toBe(2);
    });

    it('should not return negative remaining', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(15);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: '10',
        admin_setting_meta_data: JSON.stringify({ applicableUserIds: [1] }),
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(result.remaining).toBe(0);
    });

    it('should handle object meta_data', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(5);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: '10',
        admin_setting_meta_data: { applicableUserIds: [1] },
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(result.isLimitApplicable).toBe(true);
    });

    it('should handle null meta_data', async () => {
      const userId = 1;

      transcriptionRepository.count.mockResolvedValue(5);
      adminSettingRepository.findOne.mockResolvedValue({
        ...mockAdminSetting,
        admin_setting_key: 'daily_transcript_limit',
        admin_setting_value: '10',
        admin_setting_meta_data: null,
      } as AdminSetting);

      const result = await service.getDailyStats(userId);

      expect(result.isLimitApplicable).toBe(false);
    });
  });
});

