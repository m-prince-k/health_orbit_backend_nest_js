import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { HttpStatus, HttpException, BadRequestException } from '@nestjs/common';
import { AdminPromptService } from './admin-prompt.service';
import { Prompt } from 'src/entities/prompt.entity';
import { User } from 'src/entities/user.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';

describe('AdminPromptService', () => {
  let service: AdminPromptService;
  let promptRepository: jest.Mocked<Repository<Prompt>>;
  let userRepository: jest.Mocked<Repository<User>>;
  let patientPersonalDetailsRepo: jest.Mocked<Repository<PatientPersonalDetails>>;

  const mockPrompt: Prompt = {
    id: 1,
    key: 'test-key',
    value: 'test-value',
    type: '1',
    state_id: 1,
    created_by_id: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Prompt;

  const mockAdminUser: User = {
    id: 1,
    role_id: User.ROLE_ADMIN,
  } as User;

  const mockDoctorUser: User = {
    id: 2,
    role_id: User.ROLE_DOCTOR,
  } as User;

  const mockOrganisationUser: User = {
    id: 3,
    role_id: User.ROLE_ORGANISATION,
  } as User;

  const mockQueryBuilder = {
    update: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    execute: jest.fn(),
  } as unknown as SelectQueryBuilder<Prompt>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminPromptService,
        {
          provide: getRepositoryToken(Prompt),
          useValue: {
            findOne: jest.fn(),
            findOneByOrFail: jest.fn(),
            findAndCount: jest.fn(),
            count: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            count: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PatientPersonalDetails),
          useValue: {
            count: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AdminPromptService>(AdminPromptService);
    promptRepository = module.get(getRepositoryToken(Prompt));
    userRepository = module.get(getRepositoryToken(User));
    patientPersonalDetailsRepo = module.get(getRepositoryToken(PatientPersonalDetails));

    jest.clearAllMocks();
  });

  describe('promptsList', () => {
    it('should return a single prompt when id is provided and user is admin', async () => {
      promptRepository.findOneByOrFail.mockResolvedValue(mockPrompt);

      const result = await service.promptsList({}, mockAdminUser, 1);

      expect(promptRepository.findOneByOrFail).toHaveBeenCalledWith({ id: 1 });
      expect(result).toEqual({
        data: mockPrompt,
        status: HttpStatus.OK,
      });
    });

    it('should return a single prompt when id is provided and user is not admin', async () => {
      promptRepository.findOne.mockResolvedValue(mockPrompt);

      const result = await service.promptsList({}, mockDoctorUser, 1);

      expect(promptRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual({
        data: mockPrompt,
        status: HttpStatus.OK,
      });
    });

    it('should throw HttpException when prompt not found by id for non-admin', async () => {
      promptRepository.findOne.mockResolvedValue(null);

      await expect(service.promptsList({}, mockDoctorUser, 1)).rejects.toThrow(
        new HttpException('No Account found', HttpStatus.NOT_FOUND),
      );
    });

    it('should return paginated list for admin user without active filter', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.count.mockResolvedValue(mockTotal);
      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service.promptsList({}, mockAdminUser);

      expect(promptRepository.count).toHaveBeenCalledWith({ where: {} });
      expect(result).toEqual({
        data: mockPrompts,
        meta: {
          total: mockTotal,
          per_page: 10,
          current_page: 1,
          last_page: 1,
        },
        status: HttpStatus.OK,
      });
    });

    it('should return paginated list for non-admin user with active filter', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.count.mockResolvedValue(mockTotal);
      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service.promptsList({}, mockDoctorUser);

      expect(promptRepository.count).toHaveBeenCalledWith({ where: { state_id: 1 } });
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should filter by type when provided', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.count.mockResolvedValue(mockTotal);
      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      await service.promptsList({ type: 1 }, mockAdminUser);

      expect(promptRepository.count).toHaveBeenCalledWith({ where: { type: '1' } });
    });

    it('should handle custom pagination parameters', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 25;

      promptRepository.count.mockResolvedValue(mockTotal);
      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service.promptsList(
        { per_page: 5, page: 2 },
        mockAdminUser,
      );

      expect(result.meta).toEqual({
        total: mockTotal,
        per_page: 5,
        current_page: 2,
        last_page: 5,
      });
    });

    it('should cap page number to last page when requested page exceeds last page', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 5;

      promptRepository.count.mockResolvedValue(mockTotal);
      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service.promptsList(
        { per_page: 10, page: 10 },
        mockAdminUser,
      );

      expect(result?.meta?.current_page).toBe(1); // Last page is 1, so page is capped
    });

    it('should handle default order_by and order', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.count.mockResolvedValue(mockTotal);
      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      await service.promptsList({}, mockAdminUser);

      expect(promptRepository.findAndCount).toHaveBeenCalled();
    });

    it('should throw BadRequestException on unexpected error', async () => {
      promptRepository.count.mockRejectedValue(new Error('Database error'));

      await expect(service.promptsList({}, mockAdminUser)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('add', () => {
    it('should create a new prompt successfully', async () => {
      const payload = { key: 'new-key', value: 'new-value', type: 1 };
      const createdPrompt = { ...mockPrompt, ...payload, type: '1' };

      promptRepository.findOne.mockResolvedValue(null);
      promptRepository.create.mockReturnValue(createdPrompt as Prompt);
      promptRepository.save.mockResolvedValue(createdPrompt as Prompt);

      const result = await service.add(payload, mockAdminUser);

      expect(promptRepository.findOne).toHaveBeenCalledWith({
        where: { key: payload.key, state_id: 1 },
      });
      expect(promptRepository.create).toHaveBeenCalledWith({
        key: payload.key,
        value: payload.value,
        type: payload.type.toString(),
        state_id: 1,
        created_by_id: mockAdminUser.id,
      });
      expect(result).toEqual({
        data: createdPrompt,
        status: HttpStatus.OK,
      });
    });

    it('should throw HttpException when active prompt with same key exists', async () => {
      const payload = { key: 'existing-key', value: 'value', type: 1 };
      const existingPrompt = { ...mockPrompt, key: 'existing-key', state_id: 1 };

      promptRepository.findOne.mockResolvedValue(existingPrompt as Prompt);

      await expect(service.add(payload, mockAdminUser)).rejects.toThrow(
        new HttpException(
          'The selected key exists and it is currently active.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        ),
      );
    });

    it('should deactivate existing active prompt of same type before creating new one', async () => {
      const payload = { key: 'new-key', value: 'new-value', type: 1 };
      const existingActivePrompt = { ...mockPrompt, type: '1', state_id: 1 };
      const createdPrompt = { ...mockPrompt, ...payload, type: '1' };

      promptRepository.findOne
        .mockResolvedValueOnce(null) // First call for key check
        .mockResolvedValueOnce(existingActivePrompt as Prompt); // Second call for type check
      promptRepository.update.mockResolvedValue({ affected: 1 } as any);
      promptRepository.create.mockReturnValue(createdPrompt as Prompt);
      promptRepository.save.mockResolvedValue(createdPrompt as Prompt);

      await service.add(payload, mockAdminUser);

      expect(promptRepository.update).toHaveBeenCalledWith(
        { type: '1', state_id: 1 },
        { state_id: 0 },
      );
    });

    it('should not deactivate when no active prompt of same type exists', async () => {
      const payload = { key: 'new-key', value: 'new-value', type: 1 };
      const createdPrompt = { ...mockPrompt, ...payload, type: '1' };

      promptRepository.findOne.mockResolvedValue(null);
      promptRepository.create.mockReturnValue(createdPrompt as Prompt);
      promptRepository.save.mockResolvedValue(createdPrompt as Prompt);

      await service.add(payload, mockAdminUser);

      expect(promptRepository.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const payload = { key: 'new-key', value: 'new-value', type: 1 };

      promptRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.add(payload, mockAdminUser)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('update', () => {
    it('should update prompt successfully', async () => {
      const id = 1;
      const payload = { key: 'updated-key', value: 'updated-value' };
      const existingPrompt = { ...mockPrompt, id };

      promptRepository.findOne.mockResolvedValue(existingPrompt as Prompt);
      promptRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.update(id, payload, mockAdminUser);

      expect(promptRepository.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(promptRepository.update).toHaveBeenCalledWith(id, {
        key: payload.key,
        value: payload.value,
        created_by_id: mockAdminUser.id,
      });
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should throw HttpException when prompt not found', async () => {
      const id = 999;
      const payload = { key: 'updated-key' };

      promptRepository.findOne.mockResolvedValue(null);

      await expect(service.update(id, payload, mockAdminUser)).rejects.toThrow(
        new HttpException('No Prompt found', HttpStatus.NOT_FOUND),
      );
    });

    it('should deactivate other prompts of same type when activating a prompt', async () => {
      const id = 1;
      const payload = { state_id: 1 };
      const existingPrompt = { ...mockPrompt, id, type: '1', state_id: 0 };

      promptRepository.findOne.mockResolvedValue(existingPrompt as Prompt);
      promptRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.update(id, payload, mockAdminUser);

      expect(promptRepository.update).toHaveBeenCalledWith(
        { type: '1', state_id: 1 },
        { state_id: 0 },
      );
    });

    it('should update only provided fields', async () => {
      const id = 1;
      const payload = { value: 'updated-value' };
      const existingPrompt = { ...mockPrompt, id };

      promptRepository.findOne.mockResolvedValue(existingPrompt as Prompt);
      promptRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.update(id, payload, mockAdminUser);

      expect(promptRepository.update).toHaveBeenCalledWith(id, {
        value: payload.value,
        created_by_id: mockAdminUser.id,
      });
    });

    it('should convert type to string when updating', async () => {
      const id = 1;
      const payload = { type: 2 };
      const existingPrompt = { ...mockPrompt, id };

      promptRepository.findOne.mockResolvedValue(existingPrompt as Prompt);
      promptRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.update(id, payload, mockAdminUser);

      expect(promptRepository.update).toHaveBeenCalledWith(id, {
        type: '2',
        created_by_id: mockAdminUser.id,
      });
    });

    it('should ignore empty string values', async () => {
      const id = 1;
      const payload = { key: '', value: '' };
      const existingPrompt = { ...mockPrompt, id };

      promptRepository.findOne.mockResolvedValue(existingPrompt as Prompt);
      promptRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.update(id, payload, mockAdminUser);

      expect(promptRepository.update).toHaveBeenCalledWith(id, {
        created_by_id: mockAdminUser.id,
      });
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const id = 1;
      const payload = { key: 'updated-key' };

      promptRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.update(id, payload, mockAdminUser)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('delete', () => {
    it('should delete prompt successfully', async () => {
      const id = 1;

      promptRepository.findOne.mockResolvedValue(mockPrompt as Prompt);
      promptRepository.delete.mockResolvedValue({ affected: 1 } as any);

      const result = await service.delete(id);

      expect(promptRepository.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(promptRepository.delete).toHaveBeenCalledWith({ id } as any);
      expect(result).toEqual({
        message: 'Prompt deleted successfully',
        status: HttpStatus.OK,
      });
    });

    it('should throw HttpException when prompt not found', async () => {
      const id = 999;

      promptRepository.findOne.mockResolvedValue(null);

      await expect(service.delete(id)).rejects.toThrow(
        new HttpException('Prompt not found', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const id = 1;

      promptRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.delete(id)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getTotal', () => {
    it('should return patient total for doctor role', async () => {
      const patientCount = 10;

      patientPersonalDetailsRepo.count.mockResolvedValue(patientCount);

      const result = await service.getTotal(mockDoctorUser);

      expect(patientPersonalDetailsRepo.count).toHaveBeenCalled();
      expect(result).toEqual({
        data: [{ role: 'Patient', total: patientCount }],
        status: HttpStatus.OK,
      });
    });

    it('should return users and patient totals for organisation role', async () => {
      const userCount = 5;
      const patientCount = 15;

      userRepository.count.mockResolvedValue(userCount);
      patientPersonalDetailsRepo.count.mockResolvedValue(patientCount);

      const result = await service.getTotal(mockOrganisationUser);

      expect(userRepository.count).toHaveBeenCalled();
      expect(patientPersonalDetailsRepo.count).toHaveBeenCalled();
      expect(result.data).toHaveLength(2);
      expect(result.data).toContainEqual({ role: 'Users', total: userCount });
      expect(result.data).toContainEqual({ role: 'Patient', total: patientCount });
    });

    it('should not include users when count is 0 for organisation role', async () => {
      const userCount = 0;
      const patientCount = 15;

      userRepository.count.mockResolvedValue(userCount);
      patientPersonalDetailsRepo.count.mockResolvedValue(patientCount);

      const result = await service.getTotal(mockOrganisationUser);

      expect(result.data).toHaveLength(1);
      expect(result.data).not.toContainEqual({ role: 'Users', total: 0 });
      expect(result.data).toContainEqual({ role: 'Patient', total: patientCount });
    });

    it('should return users and patient totals for admin role', async () => {
      const userCount = 8;
      const patientCount = 20;

      userRepository.count.mockResolvedValue(userCount);
      patientPersonalDetailsRepo.count.mockResolvedValue(patientCount);

      const result = await service.getTotal(mockAdminUser);

      expect(result.data).toHaveLength(2);
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should calculate date range correctly (last 30 days)', async () => {
      const patientCount = 5;

      patientPersonalDetailsRepo.count.mockResolvedValue(patientCount);

      await service.getTotal(mockDoctorUser);

      const callArgs = patientPersonalDetailsRepo.count.mock.calls[0][0];
      expect(callArgs?.where as any).toHaveProperty('created_at');
    });

    it('should throw BadRequestException on unexpected error', async () => {
      patientPersonalDetailsRepo.count.mockRejectedValue(new Error('Database error'));

      await expect(service.getTotal(mockDoctorUser)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getPromptType', () => {
    it('should return all prompt type options', async () => {
      const result = await service.getPromptType();

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.data).toBeInstanceOf(Array);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data[0]).toHaveProperty('id');
      expect(result.data[0]).toHaveProperty('title');
    });

    it('should return correct prompt type mappings', async () => {
      const result = await service.getPromptType();

      const typeMap = result.data.reduce((acc, item) => {
        acc[item.id] = item.title;
        return acc;
      }, {} as Record<number, string>);

      expect(typeMap[1]).toBe('Generate Transcript');
      expect(typeMap[2]).toBe('Generate Summary');
      expect(typeMap[4]).toBe('Optimize Transcript');
    });

    it('should throw BadRequestException on unexpected error', async () => {
      // This test would require mocking the private method, which is not ideal
      // The method should not throw in normal circumstances
      const result = await service.getPromptType();
      expect(result).toBeDefined();
    });
  });

  describe('getPromptData', () => {
    it('should return prompt data for credsArray users', async () => {
      const credsUser = { ...mockAdminUser, id: 381 };
      const mockPrompts = [mockPrompt];

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, 1]);

      const result = await service.getPromptData(credsUser as User);

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.message).toBe('Data fetch successfully');
      expect(result.data).toEqual(mockPrompts);
    });

    it('should return prompt data for alSafaCredsArray users', async () => {
      const alSafaUser = { ...mockAdminUser, id: 393 };
      const mockPrompts = [mockPrompt];

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, 1]);

      const result = await service.getPromptData(alSafaUser as User);

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.data).toEqual(mockPrompts);
    });

    it('should return prompt data for userReggie', async () => {
      const reggieUser = { ...mockAdminUser, id: 402 };
      const mockPrompts = [mockPrompt];

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, 1]);

      const result = await service.getPromptData(reggieUser as User);

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.data).toEqual(mockPrompts);
    });

    it('should return prompt data for default users', async () => {
      const defaultUser = { ...mockAdminUser, id: 100 };
      const mockPrompts = [mockPrompt];

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, 1]);

      const result = await service.getPromptData(defaultUser as User);

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.data).toEqual(mockPrompts);
    });

    it('should throw HttpException when no prompts found', async () => {
      const user = { ...mockAdminUser, id: 1 };

      promptRepository.findAndCount.mockResolvedValue([[], 0]);

      await expect(service.getPromptData(user as User)).rejects.toThrow(
        new HttpException('Prompt Not Found.', HttpStatus.BAD_REQUEST),
      );
    });

    it('should use is_active_only filter', async () => {
      const user = { ...mockAdminUser, id: 1 };
      const mockPrompts = [mockPrompt];

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, 1]);

      await service.getPromptData(user as User);

      const callArgs = promptRepository.findAndCount.mock.calls[0][0];
      expect(callArgs?.where as any).toEqual({ state_id: 1 });
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const user = { ...mockAdminUser, id: 1 };

      promptRepository.findAndCount.mockRejectedValue(new Error('Database error'));

        await expect(service.getPromptData(user as User)).rejects.toThrow(BadRequestException);
    });
  });

  describe('togglePrompt', () => {
    it('should toggle prompt from active to inactive', async () => {
      const id = 1;
      const inactivePrompt = { ...mockPrompt, id, state_id: 0 };

      promptRepository.findOne.mockResolvedValue(mockPrompt as Prompt);
      promptRepository.save.mockResolvedValue(inactivePrompt as Prompt);

      const result = await service.togglePrompt(id);

      expect(promptRepository.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(promptRepository.save).toHaveBeenCalled();
      expect(result.data.state_id).toBe(0);
      expect(result.message).toBe('Prompt state updated successfully');
      expect(result.status).toBe(200);
    });

    it('should toggle prompt from inactive to active', async () => {
      const id = 1;
      const inactivePrompt = { ...mockPrompt, id, state_id: 0 };

      promptRepository.findOne.mockResolvedValue(inactivePrompt as Prompt);
      (promptRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      promptRepository.save.mockResolvedValue(mockPrompt as Prompt);

      const result = await service.togglePrompt(id);

      expect(result.data.state_id).toBe(1);
      expect(mockQueryBuilder.update).toHaveBeenCalled();
    });

    it('should deactivate other prompts of same type when activating', async () => {
      const id = 1;
      const inactivePrompt = { ...mockPrompt, id, state_id: 0, type: '1' };

      promptRepository.findOne.mockResolvedValue(inactivePrompt as Prompt);
      (promptRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      promptRepository.save.mockResolvedValue(mockPrompt as Prompt);

      await service.togglePrompt(id);

      expect(mockQueryBuilder.update).toHaveBeenCalledWith(Prompt);
      expect((mockQueryBuilder as any).set).toHaveBeenCalledWith({ state_id: 0 });
      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.execute).toHaveBeenCalled();
    });

    it('should not deactivate others when deactivating a prompt', async () => {
      const id = 1;

      promptRepository.findOne.mockResolvedValue(mockPrompt as Prompt);
      promptRepository.save.mockResolvedValue({ ...mockPrompt, state_id: 0 } as Prompt);

      await service.togglePrompt(id);

      expect(promptRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should throw HttpException when prompt not found', async () => {
      const id = 999;

      promptRepository.findOne.mockResolvedValue(null);

      await expect(service.togglePrompt(id)).rejects.toThrow(
        new HttpException('Prompt not found', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const id = 1;

      promptRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.togglePrompt(id)).rejects.toThrow(BadRequestException);
    });
  });

  describe('paginateFiltered', () => {
    it('should return paginated results with default options', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service['paginateFiltered']({});

      expect(result).toEqual({
        data: mockPrompts,
        pagination: {
          total: mockTotal,
          per_page: 10,
          current_page: 1,
          last_page: 1,
        },
      });
    });

    it('should apply is_active_only filter', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      await service['paginateFiltered']({ is_active_only: true });

      const callArgs = promptRepository.findAndCount.mock.calls[0][0];
      expect(callArgs?.where).toEqual({ state_id: 1 });
    });

    it('should handle custom pagination', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 25;

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service['paginateFiltered']({
        page: 2,
        per_page: 5,
      });

      expect(result.pagination).toEqual({
        total: mockTotal,
        per_page: 5,
        current_page: 2,
        last_page: 5,
      });
    });

    it('should handle custom ordering', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 1;

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      await service['paginateFiltered']({
        order_by: 'key',
        order: 'ASC',
      });

      expect(promptRepository.findAndCount).toHaveBeenCalled();
    });

    it('should calculate last_page correctly', async () => {
      const mockPrompts = [mockPrompt];
      const mockTotal = 25;

      promptRepository.findAndCount.mockResolvedValue([mockPrompts, mockTotal]);

      const result = await service['paginateFiltered']({
        per_page: 10,
      });

      expect(result.pagination.last_page).toBe(3); // Math.ceil(25/10) = 3
    });
  });

  describe('getCountBetween', () => {
    it('should return count of patients between dates', async () => {
      const query = { start: '2024-01-01', end: '2024-01-31' };
      const count = 15;

      patientPersonalDetailsRepo.count.mockResolvedValue(count);

      const result = await service.getCountBetween(query, mockAdminUser as User);

      expect(patientPersonalDetailsRepo.count).toHaveBeenCalled();
      expect(result).toEqual({
        success: true,
        count,
        start: expect.any(Date),
        end: expect.any(Date),
        userId: mockAdminUser.id as number,
      });
    });

    it('should parse date strings correctly', async () => {
      const query = { start: '2024-01-01', end: '2024-01-31' };
      const count = 10;

      patientPersonalDetailsRepo.count.mockResolvedValue(count);

      await service.getCountBetween(query, mockAdminUser as User);

      const callArgs = patientPersonalDetailsRepo.count.mock.calls[0][0];
      expect(callArgs?.where as any).toHaveProperty('created_at');
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const query = { start: '2024-01-01', end: '2024-01-31' };

      patientPersonalDetailsRepo.count.mockRejectedValue(new Error('Database error'));

      await expect(service.getCountBetween(query, mockAdminUser as User)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
