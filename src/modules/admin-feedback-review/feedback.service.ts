import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FeedbackReview } from 'src/entities/feedback-review.entity';
import { Repository, ILike } from 'typeorm';






@Injectable()
export class FeedbackReviewService {
  constructor(
    @InjectRepository(FeedbackReview)
    private readonly repo: Repository<FeedbackReview>,
  ) {}

  async index(params: { search?: string; per_page?: number; page?: number }) {
    const take = Math.max(1, Math.min(100, params.per_page ?? 10));
    const currentPage = Math.max(1, params.page ?? 1);
    const skip = (currentPage - 1) * take;

    const search = params.search?.trim();
    const where = search
      ? [
          { review: ILike(`%${search}%`) },
          { section: ILike(`%${search}%`) },
        ]
      : undefined;

    const [items, total] = await this.repo.findAndCount({
      where,
      take,
      skip,
    });

    const isEmpty = items.length === 0;
    const statusCode = isEmpty ? HttpStatus.NOT_FOUND : HttpStatus.OK;
    const lastPage = Math.max(1, Math.ceil(total / take));

    return {
      data: items,
      message: isEmpty ? 'No records found' : 'Feedback retrieved successfully',
      status: statusCode,
      meta: {
        total,
        per_page: take,
        current_page: currentPage,
        last_page: lastPage,
      },
    };
  }

  async store(payload: { userId: number; rating: number; review?: string; sessionId?: number }) {
    const entity = this.repo.create({
      user_id: payload.userId,
      rating: payload.rating,
      review: payload.review,
      session_id: payload.sessionId,
    });
    const saved = await this.repo.save(entity);

    return { data: saved, message: 'Thank you for your feedback!', status: HttpStatus.OK };
  }
}
