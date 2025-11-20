import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { HttpStatus, HttpException, BadRequestException } from '@nestjs/common';
import { SpecializationService, SpecializationState, CurrentUserLike } from './specialization.service';
import { Specialization } from 'src/entities/specialization.entity';

describe('SpecializationService', () => {
  let service: SpecializationService;
  let repository: jest.Mocked<Repository<Specialization>>;

  const mockSpecialization: Specialization = {
    id: 1,
    name: 'Cardiology',
    state_id: SpecializationState.ACTIVE,
    type_id: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Specialization;

  const mockQueryBuilder = {
    andWhere: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  } as unknown as SelectQueryBuilder<Specialization>;

  const mockAdminUser: CurrentUserLike = {
    isAdmin: jest.fn().mockReturnValue(true),
  };

  const mockNonAdminUser: CurrentUserLike = {
    isAdmin: jest.fn().mockReturnValue(false),
  };

  const mockUserWithoutIsAdmin: CurrentUserLike = {};

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpecializationService,
        {
          provide: getRepositoryToken(Specialization),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SpecializationService>(SpecializationService);
    repository = module.get(getRepositoryToken(Specialization));

    jest.clearAllMocks();
  });

  describe('add', () => {
    it('should create a new specialization successfully', async () => {
      const payload = { name: 'Neurology' };
      const createdEntity = { ...mockSpecialization, name: payload.name };

      repository.create.mockReturnValue(createdEntity as Specialization);
      repository.save.mockResolvedValue(createdEntity as Specialization);

      const result = await service.add(payload);

      expect(repository.create).toHaveBeenCalledWith({ name: payload.name });
      expect(repository.save).toHaveBeenCalledWith(createdEntity);
      expect(result).toEqual({
        data: createdEntity,
        message: 'Specialization Added Successfully',
        status: HttpStatus.OK,
      });
    });

    it('should throw HttpException when name is missing', async () => {
      const payload = { name: '' };

      await expect(service.add(payload)).rejects.toThrow(
        new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when name is not a string', async () => {
      const payload = { name: 123 as any };

      await expect(service.add(payload)).rejects.toThrow(
        new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when name is null', async () => {
      const payload = { name: null as any };

      await expect(service.add(payload)).rejects.toThrow(
        new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when name is undefined', async () => {
      const payload = { name: undefined as any };

      await expect(service.add(payload)).rejects.toThrow(
        new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const payload = { name: 'Test' };

      repository.create.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.add(payload)).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('should update specialization successfully', async () => {
      const id = 1;
      const payload = { name: 'Updated Cardiology', state_id: SpecializationState.INACTIVE, type_id: 2 };
      const updatedEntity = { ...mockSpecialization, ...payload };

      repository.findOne
        .mockResolvedValueOnce(mockSpecialization as Specialization)
        .mockResolvedValueOnce(updatedEntity as Specialization);
      repository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.update(id, payload);

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(repository.update).toHaveBeenCalledWith(id, {
        name: payload.name,
        state_id: payload.state_id,
        type_id: payload.type_id,
      });
      expect(result).toEqual({
        data: updatedEntity,
        message: 'Specialization Updated Successfully',
        status: HttpStatus.OK,
      });
    });

    it('should update specialization with only name', async () => {
      const id = 1;
      const payload = { name: 'Updated Name' };
      const updatedEntity = { ...mockSpecialization, name: payload.name };

      repository.findOne
        .mockResolvedValueOnce(mockSpecialization as Specialization)
        .mockResolvedValueOnce(updatedEntity as Specialization);
      repository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.update(id, payload);

      expect(repository.update).toHaveBeenCalledWith(id, {
        name: payload.name,
        state_id: undefined,
        type_id: undefined,
      });
      expect(result.data?.name).toBe(payload.name);
    });

    it('should throw HttpException when name is missing', async () => {
      const id = 1;
      const payload = { name: '' };

      await expect(service.update(id, payload)).rejects.toThrow(
        new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY),
      );
    });

    it('should throw HttpException when specialization not found', async () => {
      const id = 999;
      const payload = { name: 'Updated Name' };

      repository.findOne.mockResolvedValue(null);

      await expect(service.update(id, payload)).rejects.toThrow(
        new HttpException('No Specialization found', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const id = 1;
      const payload = { name: 'Updated Name' };

      repository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.update(id, payload)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getSpecializations', () => {
    it('should return a single specialization when id is provided', async () => {
      repository.findOne.mockResolvedValue(mockSpecialization as Specialization);

      const result = await service.getSpecializations({}, mockAdminUser, 1);

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual({
        message: 'Success',
        data: mockSpecialization,
        status: HttpStatus.OK,
      });
    });

    it('should throw HttpException when specialization not found by id', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.getSpecializations({}, mockAdminUser, 999)).rejects.toThrow(
        new HttpException('No Specialization found', HttpStatus.NOT_FOUND),
      );
    });

    it('should return paginated list for admin user without active filter', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations({}, mockAdminUser);

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('s');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result.data).toEqual(mockSpecializations);
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should return paginated list for non-admin user with active filter', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations({}, mockNonAdminUser);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('s.state_id = :active', { active: SpecializationState.ACTIVE });
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should handle user without isAdmin function', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations({}, mockUserWithoutIsAdmin);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('s.state_id = :active', { active: SpecializationState.ACTIVE });
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should filter by search_key when provided', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({ search_key: 'Cardio' }, mockAdminUser);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should filter by search_column when provided and valid', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({ search_key: 'Cardio', search_column: 'name' }, mockAdminUser);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should ignore invalid search_column', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({ search_key: 'Cardio', search_column: 'invalid' }, mockAdminUser);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should ignore empty search_key', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({ search_key: '   ' }, mockAdminUser);

      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
    });

    it('should handle custom pagination parameters', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(25);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations(
        { per_page: 5, page: 2 },
        mockAdminUser,
      );

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
      expect(result.meta).toEqual({
        total: 25,
        per_page: 5,
        current_page: 2,
        last_page: 5,
      });
    });

    it('should use default pagination when not provided', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations({}, mockAdminUser);

      expect(result.meta?.per_page).toBe(9999);
      expect(result.meta?.current_page).toBe(1);
    });

    it('should cap page number to last page when requested page exceeds last page', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(5);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations(
        { per_page: 10, page: 10 },
        mockAdminUser,
      );

      expect(result.meta?.current_page).toBe(1); // Last page is 1, so page is capped
    });

    it('should handle custom order_by and order', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations(
        { order_by: 'name', order: 'asc' },
        mockAdminUser,
      );

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('s.name', 'ASC');
    });

    it('should use default order when not provided', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({}, mockAdminUser);

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('s.id', 'DESC');
    });

    it('should handle invalid order_by column', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({ order_by: 'invalid_column' }, mockAdminUser);

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('s.id', 'DESC');
    });

    it('should handle empty order string', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(1);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      await service.getSpecializations({ order: '' }, mockAdminUser);

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('s.id', 'DESC');
    });

    it('should calculate last_page correctly', async () => {
      const mockSpecializations = [mockSpecialization];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(25);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations(
        { per_page: 10 },
        mockAdminUser,
      );

      expect(result.meta?.last_page).toBe(3); // Math.ceil(25/10) = 3
    });

    it('should handle last_page minimum value of 1', async () => {
      const mockSpecializations: Specialization[] = [];
      (repository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getCount as jest.Mock).mockResolvedValue(0);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockSpecializations);

      const result = await service.getSpecializations({}, mockAdminUser);

      expect(result?.meta?.last_page).toBe(1);
    });

    it('should throw BadRequestException on unexpected error', async () => {
      repository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getSpecializations({}, mockAdminUser, 1)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('destroy', () => {
    it('should soft delete specialization successfully', async () => {
      const id = 1;

      repository.findOne.mockResolvedValue(mockSpecialization as Specialization);
      repository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.destroy(id);

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(repository.update).toHaveBeenCalledWith(id, { state_id: SpecializationState.DELETED });
      expect(result).toEqual({
        message: 'Specialization deleted successfully',
        status: HttpStatus.OK,
      });
    });

    it('should throw HttpException when specialization not found', async () => {
      const id = 999;

      repository.findOne.mockResolvedValue(null);

      await expect(service.destroy(id)).rejects.toThrow(
        new HttpException('No Record Found.', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const id = 1;

      repository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.destroy(id)).rejects.toThrow(BadRequestException);
    });
  });

  describe('toggleSpecialization', () => {
    it('should toggle specialization from active to inactive', async () => {
      const id = 1;
      const activeSpec = { ...mockSpecialization, state_id: SpecializationState.ACTIVE };
      const inactiveSpec = { ...mockSpecialization, state_id: SpecializationState.INACTIVE };

      repository.findOne
        .mockResolvedValueOnce(activeSpec as Specialization)
        .mockResolvedValueOnce(inactiveSpec as Specialization);
      repository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.toggleSpecialization(id);

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(repository.update).toHaveBeenCalledWith(id, { state_id: SpecializationState.INACTIVE });
      expect(result.data?.state_id).toBe(SpecializationState.INACTIVE);
      expect(result.message).toBe('Specialization state updated successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should toggle specialization from inactive to active', async () => {
      const id = 1;
      const inactiveSpec = { ...mockSpecialization, state_id: SpecializationState.INACTIVE };
      const activeSpec = { ...mockSpecialization, state_id: SpecializationState.ACTIVE };

      repository.findOne
        .mockResolvedValueOnce(inactiveSpec as Specialization)
        .mockResolvedValueOnce(activeSpec as Specialization);
      repository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.toggleSpecialization(id);

      expect(repository.update).toHaveBeenCalledWith(id, { state_id: SpecializationState.ACTIVE });
      expect(result.data?.state_id).toBe(SpecializationState.ACTIVE);
    });

    it('should toggle specialization from deleted to active', async () => {
      const id = 1;
      const deletedSpec = { ...mockSpecialization, state_id: SpecializationState.DELETED };
      const activeSpec = { ...mockSpecialization, state_id: SpecializationState.ACTIVE };

      repository.findOne
        .mockResolvedValueOnce(deletedSpec as Specialization)
        .mockResolvedValueOnce(activeSpec as Specialization);
      repository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.toggleSpecialization(id);

      expect(repository.update).toHaveBeenCalledWith(id, { state_id: SpecializationState.ACTIVE });
      expect(result.data?.state_id).toBe(SpecializationState.ACTIVE);
    });

    it('should throw HttpException when specialization not found', async () => {
      const id = 999;

      repository.findOne.mockResolvedValue(null);

      await expect(service.toggleSpecialization(id)).rejects.toThrow(
        new HttpException('Toggle not found', HttpStatus.NOT_FOUND),
      );
    });

    it('should throw BadRequestException on unexpected error', async () => {
      const id = 1;

      repository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.toggleSpecialization(id)).rejects.toThrow(BadRequestException);
    });
  });
});

