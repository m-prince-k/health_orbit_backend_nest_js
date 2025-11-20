import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { HttpStatus, HttpException, InternalServerErrorException } from '@nestjs/common';
import { FeatureService, FeatureState } from './feature.service';
import { Feature } from 'src/entities/feature.entity';
import { FeatureAccess } from 'src/entities/feature-access.entity';
import { User } from 'src/entities/user.entity';

describe('FeatureService', () => {
  let service: FeatureService;
  let featureRepo: jest.Mocked<Repository<Feature>>;
  let featureAccessRepo: jest.Mocked<Repository<FeatureAccess>>;
  let userRepo: jest.Mocked<Repository<User>>;

  const mockFeature: Feature = {
    id: 1,
    name: 'test.feature',
    route: '/test',
    description: 'Test feature',
    state_id: FeatureState.ACTIVE,  
    created_by_id: 1,
    created_at: new Date(),
    updated_at: new Date(),
    featureAccess: [] as unknown as FeatureAccess[],
  } as unknown as Feature;

  const mockFeatureAccess: FeatureAccess = {
    id: 1,
    feature_id: 1,
    user_id: 1,
    state_id: FeatureAccess.STATE_ACTIVE,
    created_by_id: 1,
    created_at: new Date(),
    updated_at: new Date(),
  } as FeatureAccess;

  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  } as unknown as SelectQueryBuilder<Feature>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeatureService,
        {
          provide: getRepositoryToken(Feature),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
            query: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(FeatureAccess),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<FeatureService>(FeatureService);
    featureRepo = module.get(getRepositoryToken(Feature));
    featureAccessRepo = module.get(getRepositoryToken(FeatureAccess));
    userRepo = module.get(getRepositoryToken(User));

    jest.clearAllMocks();
  });

  describe('getUserFeature', () => {
    it('should return all features as active when user has no custom access', async () => {
      const userId = 1;
      const allFeatures = [
        { ...mockFeature, id: 1, name: 'feature1' },
        { ...mockFeature, id: 2, name: 'feature2' },
      ];

      featureAccessRepo.find.mockResolvedValue([]);
      featureRepo.find.mockResolvedValue(allFeatures as Feature[]);

      const result = await service.getUserFeature(userId);

      expect(featureAccessRepo.find).toHaveBeenCalledWith({ where: { user_id: userId } });
      expect(featureRepo.find).toHaveBeenCalled();
      expect(result).toEqual({
        feature1: FeatureAccess.STATE_ACTIVE,
        feature2: FeatureAccess.STATE_ACTIVE,
      });
    });

    it('should return user-specific feature access when custom access exists', async () => {
      const userId = 1;
      const userFeatures = [
        { ...mockFeatureAccess, feature_id: 1, state_id: FeatureAccess.STATE_ACTIVE },
        { ...mockFeatureAccess, feature_id: 2, state_id: FeatureAccess.STATE_INACTIVE },
      ];

      featureAccessRepo.find.mockResolvedValue(userFeatures as FeatureAccess[]);

      const result = await service.getUserFeature(userId);

      expect(featureAccessRepo.find).toHaveBeenCalledWith({ where: { user_id: userId } });
      expect(featureRepo.find).not.toHaveBeenCalled();
      expect(result).toEqual({
        1: FeatureAccess.STATE_ACTIVE,
        2: FeatureAccess.STATE_INACTIVE,
      });
    });

    it('should handle empty feature access array', async () => {
      const userId = 1;
      const allFeatures = [{ ...mockFeature, name: 'feature1' }];

      featureAccessRepo.find.mockResolvedValue([]);
      featureRepo.find.mockResolvedValue(allFeatures as Feature[]);

      const result = await service.getUserFeature(userId);

      expect(result).toEqual({
        feature1: FeatureAccess.STATE_ACTIVE,
      });
    });

    it('should handle null userFeatures', async () => {
      const userId = 1;
      const allFeatures = [{ ...mockFeature, name: 'feature1' }];

      featureAccessRepo.find.mockResolvedValue(null as any);
      featureRepo.find.mockResolvedValue(allFeatures as Feature[]);

      const result = await service.getUserFeature(userId);

      expect(result).toEqual({
        feature1: FeatureAccess.STATE_ACTIVE,
      });
    });
  });

  describe('addFeature', () => {
    it('should return error when no routes found', async () => {
      const dto = { name: 'test', route: 'transcript' };

      (featureRepo.query as jest.Mock).mockResolvedValue([]);

      const result = await service.addFeature(dto);

      expect(featureRepo.query).toHaveBeenCalledWith('SELECT * FROM features WHERE route = ?', ['transcript']);
      expect(result.data).toBe('No routes found');
      expect(result.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it('should return error when feature already exists', async () => {
      const dto = { name: 'test', route: 'transcript' };
      const routes = [{ name: 'test.feature', route: 'transcript' }];
      const existingFeatures = [{ name: 'test.feature' }];

      (featureRepo.query as jest.Mock)
        .mockResolvedValueOnce(routes)
        .mockResolvedValueOnce(existingFeatures);

      const result = await service.addFeature(dto);

      expect(result.data).toBe('Feature test.feature already exists');
      expect(result.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it('should add feature successfully', async () => {
      const dto = { name: 'test', route: 'transcript', description: 'Test description' };
      const routes = [{ name: 'test.feature', route: 'transcript' }];
      const createdFeature = { ...mockFeature, name: 'test.feature', route: 'transcript' };

      (featureRepo.query as jest.Mock)
        .mockResolvedValueOnce(routes)
        .mockResolvedValueOnce([]);
      featureRepo.create.mockReturnValue(createdFeature as Feature);
      featureRepo.save.mockResolvedValue(createdFeature as Feature);

      const result = await service.addFeature(dto);

      expect(featureRepo.create).toHaveBeenCalledWith({
        name: 'test.feature',
        route: 'transcript',
        description: 'Test description',
      });
      expect(featureRepo.save).toHaveBeenCalled();
      expect(result.data).toBe('Feature added successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should use default route when route not provided', async () => {
      const dto = { name: 'test' };
      const routes = [{ name: 'test.feature', route: 'transcript' }];

      (featureRepo.query as jest.Mock)
        .mockResolvedValueOnce(routes)
        .mockResolvedValueOnce([]);
      featureRepo.create.mockReturnValue(mockFeature as Feature);
      featureRepo.save.mockResolvedValue(mockFeature as Feature);

      await service.addFeature(dto);

      expect(featureRepo.query).toHaveBeenCalledWith('SELECT * FROM features WHERE route = ?', ['transcript']);
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const dto = { name: 'test', route: 'transcript' };

      (featureRepo.query as jest.Mock).mockRejectedValue(new Error('Database error'));

      await expect(service.addFeature(dto)).rejects.toThrow(InternalServerErrorException);
    });

    it('should rethrow HttpException', async () => {
      const dto = { name: 'test', route: 'transcript' };
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      (featureRepo.query as jest.Mock).mockRejectedValue(httpException);

      await expect(service.addFeature(dto)).rejects.toThrow(httpException);
    });
  });

  describe('assignFeatureToUser', () => {
    it('should assign features to user successfully', async () => {
      const userId = 1;
      const createdById = 2;
      const features = [
        { feature_id: 1, enable: 1 },
        { feature_id: 2, enable: 0 },
      ];

      featureAccessRepo.delete.mockResolvedValue({ affected: 1 } as any);
      featureRepo.findOne
        .mockResolvedValueOnce({ ...mockFeature, id: 1 } as Feature)
        .mockResolvedValueOnce({ ...mockFeature, id: 2 } as Feature);
      featureAccessRepo.save.mockResolvedValue([
        { ...mockFeatureAccess, feature_id: 1, state_id: 1 },
        { ...mockFeatureAccess, feature_id: 2, state_id: 0 },
      ] as any);

      const result = await service.assignFeatureToUser(userId, features as any, createdById);

      expect(featureAccessRepo.delete).toHaveBeenCalledWith({ user_id: userId });
      expect(featureRepo.findOne).toHaveBeenCalledTimes(2);
      expect(featureAccessRepo.save).toHaveBeenCalled();
      expect(result.message).toBe('Feature assigned successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should throw error when userId is invalid', async () => {
      const userId = 0;
      const createdById = 2;
      const features = [{ feature_id: 1, enable: 1 }];

      await expect(service.assignFeatureToUser(userId, features as any, createdById)).rejects.toThrow(
        new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when userId is NaN', async () => {
      const userId = NaN;
      const createdById = 2;
      const features = [{ feature_id: 1, enable: 1 }];

      await expect(service.assignFeatureToUser(userId, features as any, createdById)).rejects.toThrow(
        new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when createdById is invalid', async () => {
      const userId = 1;
      const createdById = -1;
      const features = [{ feature_id: 1, enable: 1 }];

      await expect(service.assignFeatureToUser(userId, features as any, createdById)).rejects.toThrow(
        new HttpException('Invalid created by ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature does not exist', async () => {
      const userId = 1;
      const createdById = 2;
      const features = [{ feature_id: 999, enable: 1 }];

      featureAccessRepo.delete.mockResolvedValue({ affected: 1 } as any);
      featureRepo.findOne.mockResolvedValue(null);

      await expect(service.assignFeatureToUser(userId, features as any, createdById)).rejects.toThrow(
        new HttpException('Feature with ID 999 does not exist', HttpStatus.BAD_REQUEST),
      );
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const userId = 1;
      const createdById = 2;
      const features = [{ feature_id: 1, enable: 1 }];

      featureAccessRepo.delete.mockRejectedValue(new Error('Database error'));

      await expect(service.assignFeatureToUser(userId, features as any, createdById)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should rethrow HttpException', async () => {
      const userId = 1;
      const createdById = 2;
      const features = [{ feature_id: 1, enable: 1 }];
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      featureAccessRepo.delete.mockRejectedValue(httpException);

      await expect(service.assignFeatureToUser(userId, features as any, createdById)).rejects.toThrow(httpException);
    });
  });

  describe('checkFeatureAccess', () => {
    it('should return true when access exists', async () => {
      const dto = { user_id: 1, feature_id: '1' };

      featureAccessRepo.findOne.mockResolvedValue(mockFeatureAccess);

      const result = await service.checkFeatureAccess(dto);

      expect(featureAccessRepo.findOne).toHaveBeenCalledWith({
        where: { user_id: dto.user_id, feature_id: 1 },
      });
      expect(result.access).toBe(true);
    });

    it('should return false when access does not exist', async () => {
      const dto = { user_id: 1, feature_id: '1' };

      featureAccessRepo.findOne.mockResolvedValue(null);

      const result = await service.checkFeatureAccess(dto);

      expect(result.access).toBe(false);
    });

    it('should throw error when user_id is invalid', async () => {
      const dto = { user_id: 0, feature_id: '1' };

      await expect(service.checkFeatureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when user_id is NaN', async () => {
      const dto = { user_id: NaN, feature_id: '1' };

      await expect(service.checkFeatureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature_id is invalid', async () => {
      const dto = { user_id: 1, feature_id: 'invalid' };

      await expect(service.checkFeatureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const dto = { user_id: 1, feature_id: '1' };

      featureAccessRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.checkFeatureAccess(dto)).rejects.toThrow(InternalServerErrorException);
    });

    it('should rethrow HttpException', async () => {
      const dto = { user_id: 1, feature_id: '1' };
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      featureAccessRepo.findOne.mockRejectedValue(httpException);

      await expect(service.checkFeatureAccess(dto)).rejects.toThrow(httpException);
    });
  });

  describe('featureList', () => {
    it('should return single feature when id is provided', async () => {
      const dto = {};
      const id = 1;
      const feature = [{ ...mockFeature }];

      (featureRepo.query as jest.Mock).mockResolvedValue(feature);

      const result = await service.featureList(dto, id);

      expect(featureRepo.query).toHaveBeenCalledWith('SELECT * FROM features WHERE id = ?', [id]);
      expect(result.data).toEqual(feature);
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should throw error when feature not found by id', async () => {
      const dto = {};
      const id = 999;

      (featureRepo.query as jest.Mock).mockResolvedValue(null);

      await expect(service.featureList(dto, id)).rejects.toThrow(
        new HttpException('No Feature found associated with this id.', HttpStatus.NOT_FOUND),
      );
    });

    it('should return paginated list of features', async () => {
      const dto = {
        search_key: 'test',
        search_column: 'name',
        order_by: 'name',
        order: 'asc' as const,
        page: 1,
        per_page: 10,
      };
      const features = [mockFeature];
      const total = 1;

      (featureRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getManyAndCount as jest.Mock).mockResolvedValue([features, total]);

      const result = await service.featureList(dto);

      expect(featureRepo.createQueryBuilder).toHaveBeenCalledWith('feature');
      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('feature.name', 'asc');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result.data).toEqual(features);
      expect(result.meta).toEqual({
        total: 1,
        per_page: 10,
        current_page: 1,
        last_page: 1,
      });
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should use default pagination values', async () => {
      const dto = {};
      const features = [mockFeature];
      const total = 1;

      (featureRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getManyAndCount as jest.Mock).mockResolvedValue([features, total]);

      const result = await service.featureList(dto);

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result.meta?.per_page).toBe(10);
      expect(result.meta?.current_page).toBe(1);
    });

    it('should handle custom pagination', async () => {
      const dto = {
        page: 2,
        per_page: 5,
      };
      const features = [mockFeature];
      const total = 10;

      (featureRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getManyAndCount as jest.Mock).mockResolvedValue([features, total]);

      const result = await service.featureList(dto);

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
      expect(result.meta?.current_page).toBe(2);
      expect(result.meta?.last_page).toBe(2);
    });

    it('should handle search without searchColumn', async () => {
      const dto = {
        search_key: 'test',
      };
      const features = [mockFeature];
      const total = 1;

      (featureRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getManyAndCount as jest.Mock).mockResolvedValue([features, total]);

      await service.featureList(dto);

      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
    });

    it('should handle errors and throw HttpException', async () => {
      const dto = {};

      (featureRepo.createQueryBuilder as jest.Mock).mockRejectedValue(new Error('Database error'));

      await expect(service.featureList(dto)).rejects.toThrow(HttpException);
    });

    it('should rethrow HttpException', async () => {
      const dto = {};
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      (featureRepo.createQueryBuilder as jest.Mock).mockRejectedValue(httpException);

      await expect(service.featureList(dto)).rejects.toThrow(httpException);
    });
  });

  describe('toggleFeatureAccess', () => {
    it('should update existing access successfully', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 1 };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureAccessRepo.findOne.mockResolvedValue(mockFeatureAccess);
      featureAccessRepo.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.toggleFeatureAccess(dto);

      expect(featureRepo.findOne).toHaveBeenCalledWith({ where: { id: dto.feature_id } });
      expect(featureAccessRepo.findOne).toHaveBeenCalledWith({
        where: { user_id: dto.user_id, feature_id: dto.feature_id },
      });
      expect(featureAccessRepo.update).toHaveBeenCalledWith(mockFeatureAccess.id, {
        state_id: 1,
      });
      expect(result.message).toBe('Access updated successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should create new access when it does not exist', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 0 };
      const newAccess = { ...mockFeatureAccess, state_id: 0 };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureAccessRepo.findOne.mockResolvedValue(null);
      featureAccessRepo.create.mockReturnValue(newAccess as FeatureAccess);
      featureAccessRepo.save.mockResolvedValue(newAccess as FeatureAccess);

      const result = await service.toggleFeatureAccess(dto);

      expect(featureAccessRepo.create).toHaveBeenCalledWith({
        user_id: dto.user_id,
        feature_id: dto.feature_id,
        state_id: 0,
      });
      expect(featureAccessRepo.save).toHaveBeenCalled();
      expect(result.message).toBe('Access updated successfully');
    });

    it('should throw error when user_id is invalid', async () => {
      const dto = { user_id: 0, feature_id: 1, state_id: 1 };

      await expect(service.toggleFeatureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature_id is invalid', async () => {
      const dto = { user_id: 1, feature_id: 0, state_id: 1 };

      await expect(service.toggleFeatureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature does not exist', async () => {
      const dto = { user_id: 1, feature_id: 999, state_id: 1 };

      featureRepo.findOne.mockResolvedValue(null);

      await expect(service.toggleFeatureAccess(dto)).rejects.toThrow(
        new HttpException('Feature with ID 999 does not exist', HttpStatus.BAD_REQUEST),
      );
    });

    it('should handle state_id as false', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 0 };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureAccessRepo.findOne.mockResolvedValue(mockFeatureAccess);
      featureAccessRepo.update.mockResolvedValue({ affected: 1 } as any);

      await service.toggleFeatureAccess(dto);

      expect(featureAccessRepo.update).toHaveBeenCalledWith(mockFeatureAccess.id, {
        state_id: 0,
      });
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 1 };

      featureRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.toggleFeatureAccess(dto)).rejects.toThrow(InternalServerErrorException);
    });

    it('should rethrow HttpException', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 1 };
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      featureRepo.findOne.mockRejectedValue(httpException);

      await expect(service.toggleFeatureAccess(dto)).rejects.toThrow(httpException);
    });
  });

  describe('featureAccess', () => {
    it('should update existing access when state_id provided', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 1 };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureAccessRepo.findOne.mockResolvedValue(mockFeatureAccess);
      featureAccessRepo.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.featureAccess(dto);

      expect(featureAccessRepo.update).toHaveBeenCalledWith(mockFeatureAccess.id, {
        state_id: 1,
      });
      expect(result.message).toBe('Access updated successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should create new access when it does not exist', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 0 };
      const newAccess = { ...mockFeatureAccess, state_id: 0 };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureAccessRepo.findOne.mockResolvedValue(null);
      featureAccessRepo.create.mockReturnValue(newAccess as FeatureAccess);
      featureAccessRepo.save.mockResolvedValue(newAccess as FeatureAccess);

      const result = await service.featureAccess(dto);

      expect(featureAccessRepo.create).toHaveBeenCalledWith({
        user_id: dto.user_id,
        feature_id: dto.feature_id,
        state_id: 0,
      });
      expect(result.message).toBe('Access updated successfully');
    });

    it('should not update when state_id is undefined and access exists', async () => {
      const dto = { user_id: 1, feature_id: 1 };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureAccessRepo.findOne.mockResolvedValue(mockFeatureAccess);

      const result = await service.featureAccess(dto);

      expect(featureAccessRepo.update).not.toHaveBeenCalled();
      expect(result.message).toBe('Access updated successfully');
    });

    it('should throw error when user_id is invalid', async () => {
      const dto = { user_id: 0, feature_id: 1, state_id: 1 };

      await expect(service.featureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature_id is invalid', async () => {
      const dto = { user_id: 1, feature_id: 0, state_id: 1 };

      await expect(service.featureAccess(dto)).rejects.toThrow(
        new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature does not exist', async () => {
      const dto = { user_id: 1, feature_id: 999, state_id: 1 };

      featureRepo.findOne.mockResolvedValue(null);

      await expect(service.featureAccess(dto)).rejects.toThrow(
        new HttpException('Feature with ID 999 does not exist', HttpStatus.BAD_REQUEST),
      );
    });

    it('should return success when user_id and feature_id are not provided', async () => {
      const dto = {};

      const result = await service.featureAccess(dto);

      expect(result.message).toBe('Access updated successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 1 };

      featureRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.featureAccess(dto)).rejects.toThrow(InternalServerErrorException);
    });

    it('should rethrow HttpException', async () => {
      const dto = { user_id: 1, feature_id: 1, state_id: 1 };
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      featureRepo.findOne.mockRejectedValue(httpException);

      await expect(service.featureAccess(dto)).rejects.toThrow(httpException);
    });
  });

  describe('updateFeature', () => {
    it('should update feature successfully', async () => {
      const id = 1;
      const dto = { name: 'Updated Feature', description: 'Updated description' };
      const updatedFeature = { ...mockFeature, ...dto };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureRepo.save.mockResolvedValue(updatedFeature as Feature);

      const result = await service.updateFeature(id, dto);

      expect(featureRepo.findOne).toHaveBeenCalledWith({ where: { id } });
      expect(featureRepo.save).toHaveBeenCalled();
      expect(result.message).toBe('Feature updated successfully');
      expect(result.status).toBe(HttpStatus.OK);
      expect(result.data).toEqual(updatedFeature);
    });

    it('should update only name when provided', async () => {
      const id = 1;
      const dto = { name: 'Updated Name' };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureRepo.save.mockResolvedValue({ ...mockFeature, name: dto.name } as Feature);

      const result = await service.updateFeature(id, dto);

      expect(result.data?.name).toBe(dto.name);
    });

    it('should update only route when provided', async () => {
      const id = 1;
      const dto = { route: '/updated-route' };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureRepo.save.mockResolvedValue({ ...mockFeature, route: dto.route } as Feature);

      const result = await service.updateFeature(id, dto);

      expect(result.data?.route).toBe(dto.route);
    });

    it('should update only description when provided', async () => {
      const id = 1;
      const dto = { description: 'Updated description' };

      featureRepo.findOne.mockResolvedValue(mockFeature);
      featureRepo.save.mockResolvedValue({ ...mockFeature, description: dto.description } as Feature);

      const result = await service.updateFeature(id, dto);

      expect(result.data?.description).toBe(dto.description);
    });

    it('should throw error when id is invalid', async () => {
      const id = 0;
      const dto = { name: 'Updated' };

      await expect(service.updateFeature(id, dto)).rejects.toThrow(
        new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when id is NaN', async () => {
      const id = NaN;
      const dto = { name: 'Updated' };

      await expect(service.updateFeature(id, dto)).rejects.toThrow(
        new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when feature not found', async () => {
      const id = 999;
      const dto = { name: 'Updated' };

      featureRepo.findOne.mockResolvedValue(null);

      await expect(service.updateFeature(id, dto)).rejects.toThrow(
        new HttpException('No Feature found associated with this id.', HttpStatus.NOT_FOUND),
      );
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const id = 1;
      const dto = { name: 'Updated' };

      featureRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.updateFeature(id, dto)).rejects.toThrow(InternalServerErrorException);
    });

    it('should rethrow HttpException', async () => {
      const id = 1;
      const dto = { name: 'Updated' };
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      featureRepo.findOne.mockRejectedValue(httpException);

      await expect(service.updateFeature(id, dto)).rejects.toThrow(httpException);
    });
  });

  describe('add', () => {
    it('should add feature successfully without createdById', async () => {
      const dto = { name: 'New Feature', route: '/new', description: 'New feature description' };
      const createdFeature = { ...mockFeature, ...dto };

      featureRepo.create.mockReturnValue(createdFeature as Feature);
      featureRepo.save.mockResolvedValue(createdFeature as Feature);

      const result = await service.add(dto);

      expect(featureRepo.create).toHaveBeenCalledWith({
        name: dto.name,
        route: dto.route,
        description: dto.description,
        created_by_id: undefined,
        state_id: 1,
      });
      expect(featureRepo.save).toHaveBeenCalled();
      expect(result.data).toEqual(createdFeature);
      expect(result.message).toBe('Feature added successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should add feature successfully with createdById', async () => {
      const dto = { name: 'New Feature', route: '/new' };
      const createdById = 5;
      const createdFeature = { ...mockFeature, ...dto, created_by_id: createdById };

      featureRepo.create.mockReturnValue(createdFeature as Feature);
      featureRepo.save.mockResolvedValue(createdFeature as Feature);

      const result = await service.add(dto, createdById);

      expect(featureRepo.create).toHaveBeenCalledWith({
        name: dto.name,
        route: dto.route,
        description: undefined,
        created_by_id: createdById,
        state_id: 1,
      });
      expect(result.data).toEqual(createdFeature);
    });

    it('should throw error when name is empty', async () => {
      const dto = { name: '' };

      await expect(service.add(dto)).rejects.toThrow(
        new HttpException('Feature name is required', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when name is only whitespace', async () => {
      const dto = { name: '   ' };

      await expect(service.add(dto)).rejects.toThrow(
        new HttpException('Feature name is required', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when createdById is invalid', async () => {
      const dto = { name: 'New Feature' };
      const createdById = -1;

      await expect(service.add(dto, createdById)).rejects.toThrow(
        new HttpException('Invalid created by ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should throw error when createdById is NaN', async () => {
      const dto = { name: 'New Feature' };
      const createdById = NaN;

      await expect(service.add(dto, createdById)).rejects.toThrow(
        new HttpException('Invalid created by ID', HttpStatus.BAD_REQUEST),
      );
    });

    it('should handle errors and throw InternalServerErrorException', async () => {
      const dto = { name: 'New Feature' };

      (featureRepo.create as jest.Mock).mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.add(dto)).rejects.toThrow(InternalServerErrorException);
    });

    it('should rethrow HttpException', async () => {
      const dto = { name: 'New Feature' };
      const httpException = new HttpException('Custom error', HttpStatus.BAD_REQUEST);

      (featureRepo.create as jest.Mock).mockImplementation(() => {
        throw httpException;
      });

      await expect(service.add(dto)).rejects.toThrow(httpException);
    });
  });
});

