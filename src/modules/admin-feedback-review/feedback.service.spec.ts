import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { FeedbackReviewService } from './feedback.service';
import { FeedbackReview } from 'src/entities/feedback-review.entity';

describe('FeedbackReviewService', () => {
  let service: FeedbackReviewService;
  let repository: jest.Mocked<Repository<FeedbackReview>>;

  const mockFeedbackReview: FeedbackReview = {
    id: 1,
    user_id: 1,
    rating: 5,
    review: 'Great service!',
    section: 'transcription',
    session_id: 123,
    status_id: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as FeedbackReview;

  const mockRepository = {
    findAndCount: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackReviewService,
        {
          provide: getRepositoryToken(FeedbackReview),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<FeedbackReviewService>(FeedbackReviewService);
    repository = module.get(getRepositoryToken(FeedbackReview));

    // Reset mocks before each test
    jest.clearAllMocks();
  });

  describe('index', () => {
    it('should return feedback reviews with default pagination when no params provided', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({});

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 10,
        skip: 0,
      });

      expect(result).toEqual({
        data: mockItems,
        message: 'Feedback retrieved successfully',
        status: HttpStatus.OK,
        meta: {
          total: mockTotal,
          per_page: 10,
          current_page: 1,
          last_page: 1,
        },
      });
    });

    it('should return feedback reviews with custom pagination', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 25;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        per_page: 5,
        page: 2,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 5,
        skip: 5,
      });

      expect(result).toEqual({
        data: mockItems,
        message: 'Feedback retrieved successfully',
        status: HttpStatus.OK,
        meta: {
          total: mockTotal,
          per_page: 5,
          current_page: 2,
          last_page: 5,
        },
      });
    });

    it('should search by review field when search parameter is provided', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        search: 'Great',
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: [
          { review: expect.any(Object) },
          { section: expect.any(Object) },
        ],
        take: 10,
        skip: 0,
      });

      expect(result.data).toEqual(mockItems);
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should search by section field when search parameter is provided', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        search: 'transcription',
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: [
          { review: expect.any(Object) },
          { section: expect.any(Object) },
        ],
        take: 10,
        skip: 0,
      });

      expect(result.data).toEqual(mockItems);
    });

    it('should trim search parameter whitespace', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      await service.index({
        search: '  Great  ',
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: [
          { review: expect.any(Object) },
          { section: expect.any(Object) },
        ],
        take: 10,
        skip: 0,
      });
    });

    it('should return empty results message when no items found', async () => {
      const mockItems: FeedbackReview[] = [];
      const mockTotal = 0;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({});

      expect(result).toEqual({
        data: mockItems,
        message: 'No records found',
        status: HttpStatus.NOT_FOUND,
        meta: {
          total: mockTotal,
          per_page: 10,
          current_page: 1,
          last_page: 1,
        },
      });
    });

    it('should enforce minimum per_page value of 1', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        per_page: 0,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 1,
        skip: 0,
      });

      expect(result.meta.per_page).toBe(1);
    });

    it('should enforce maximum per_page value of 100', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        per_page: 200,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 100,
        skip: 0,
      });

      expect(result.meta.per_page).toBe(100);
    });

    it('should enforce minimum page value of 1', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        page: 0,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 10,
        skip: 0,
      });

      expect(result.meta.current_page).toBe(1);
    });

    it('should handle negative page values', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        page: -5,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 10,
        skip: 0,
      });

      expect(result.meta.current_page).toBe(1);
    });

    it('should calculate last_page correctly for multiple pages', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 25;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        per_page: 10,
        page: 1,
      });

      expect(result.meta.last_page).toBe(3); // Math.ceil(25/10) = 3
    });

    it('should handle last_page minimum value of 1', async () => {
      const mockItems: FeedbackReview[] = [];
      const mockTotal = 0;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({});

      expect(result.meta.last_page).toBe(1);
    });

    it('should combine search and pagination parameters', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 15;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        search: 'test',
        per_page: 5,
        page: 2,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: [
          { review: expect.any(Object) },
          { section: expect.any(Object) },
        ],
        take: 5,
        skip: 5,
      });

      expect(result.meta).toEqual({
        total: 15,
        per_page: 5,
        current_page: 2,
        last_page: 3,
      });
    });

    it('should handle empty search string', async () => {
      const mockItems = [mockFeedbackReview];
      const mockTotal = 1;

      repository.findAndCount.mockResolvedValue([mockItems, mockTotal]);

      const result = await service.index({
        search: '',
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: undefined,
        take: 10,
        skip: 0,
      });

      expect(result.data).toEqual(mockItems);
    });
  });

  describe('store', () => {
    it('should create and save feedback review with all fields', async () => {
      const payload = {
        userId: 1,
        rating: 5,
        review: 'Excellent service!',
        sessionId: 123,
      };

      const createdEntity = {
        ...mockFeedbackReview,
        user_id: payload.userId,
        rating: payload.rating,
        review: payload.review,
        session_id: payload.sessionId,
      };

      repository.create.mockReturnValue(createdEntity as FeedbackReview);
      repository.save.mockResolvedValue(createdEntity as FeedbackReview);

      const result = await service.store(payload);

      expect(repository.create).toHaveBeenCalledWith({
        user_id: payload.userId,
        rating: payload.rating,
        review: payload.review,
        session_id: payload.sessionId,
      });

      expect(repository.save).toHaveBeenCalledWith(createdEntity);
      expect(result).toEqual({
        data: createdEntity,
        message: 'Thank you for your feedback!',
        status: HttpStatus.OK,
      });
    });

    it('should create feedback review with minimal required fields', async () => {
      const payload = {
        userId: 2,
        rating: 4,
      };

      const createdEntity = {
        ...mockFeedbackReview,
        user_id: payload.userId,
        rating: payload.rating,
        review: undefined,
        session_id: undefined,
      };

      repository.create.mockReturnValue(createdEntity as unknown as FeedbackReview);
      repository.save.mockResolvedValue(createdEntity as unknown as FeedbackReview);

      const result = await service.store(payload);

      expect(repository.create).toHaveBeenCalledWith({
        user_id: payload.userId,
        rating: payload.rating,
        review: undefined,
        session_id: undefined,
      });

      expect(repository.save).toHaveBeenCalledWith(createdEntity);
      expect(result.status).toBe(HttpStatus.OK);
      expect(result.message).toBe('Thank you for your feedback!');
    });

    it('should create feedback review with only userId and rating', async () => {
      const payload = {
        userId: 3,
        rating: 3,
      };

      const createdEntity = {
        id: 2,
        user_id: payload.userId,
        rating: payload.rating,
        review: undefined,
        session_id: 0,
        status_id: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as FeedbackReview;

      repository.create.mockReturnValue(createdEntity as unknown as FeedbackReview);
      repository.save.mockResolvedValue(createdEntity as unknown as FeedbackReview);

      const result = await service.store(payload);

      expect(result.data).toEqual(createdEntity);
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should create feedback review with optional review field only', async () => {
      const payload = {
        userId: 4,
        rating: 5,
        review: 'Great experience!',
      };

      const createdEntity = {
        ...mockFeedbackReview,
        user_id: payload.userId,
        rating: payload.rating,
        review: payload.review,
        session_id: 0,
      };

      repository.create.mockReturnValue(createdEntity as unknown as FeedbackReview);
      repository.save.mockResolvedValue(createdEntity as unknown as FeedbackReview);

      const result = await service.store(payload);

      expect(repository.create).toHaveBeenCalledWith({
        user_id: payload.userId,
        rating: payload.rating,
        review: payload.review,
        session_id: undefined,
      });

      expect(result.data.review).toBe(payload.review);
    });

    it('should create feedback review with optional sessionId field only', async () => {
      const payload = {
        userId: 5,
        rating: 4,
        sessionId: 456,
      };

      const createdEntity = {
        ...mockFeedbackReview,
        user_id: payload.userId,
        rating: payload.rating,
        review: undefined,
        session_id: payload.sessionId,
      };

      repository.create.mockReturnValue(createdEntity as FeedbackReview);
      repository.save.mockResolvedValue(createdEntity as FeedbackReview);

      const result = await service.store(payload);

      expect(repository.create).toHaveBeenCalledWith({
        user_id: payload.userId,
        rating: payload.rating,
        review: undefined,
        session_id: payload.sessionId,
      });

      expect(result.data.session_id).toBe(payload.sessionId);
    });

    it('should handle different rating values', async () => {
      const ratings = [1, 2, 3, 4, 5];

      for (const rating of ratings) {
        const payload = {
          userId: 6,
          rating,
        };

        const createdEntity = {
          ...mockFeedbackReview,
          user_id: payload.userId,
          rating: payload.rating,
        };

        repository.create.mockReturnValue(createdEntity as FeedbackReview);
        repository.save.mockResolvedValue(createdEntity as FeedbackReview);

        const result = await service.store(payload);

        expect(result.data.rating).toBe(rating);
        expect(result.status).toBe(HttpStatus.OK);
      }
    });

    it('should handle repository save errors', async () => {
      const payload = {
        userId: 7,
        rating: 5,
      };

      const createdEntity = {
        ...mockFeedbackReview,
        user_id: payload.userId,
        rating: payload.rating,
      };

      repository.create.mockReturnValue(createdEntity as FeedbackReview);
      repository.save.mockRejectedValue(new Error('Database error'));

      await expect(service.store(payload)).rejects.toThrow('Database error');
    });

    it('should handle repository create errors', async () => {
      const payload = {
        userId: 8,
        rating: 5,
      };

      repository.create.mockImplementation(() => {
        throw new Error('Create error');
      });

      await expect(service.store(payload)).rejects.toThrow('Create error');
    });
  });
});

