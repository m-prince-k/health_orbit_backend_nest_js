import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FeedbackReviewService } from './feedback.service';
import { FeedbackReviewIndexDto, CreateFeedbackReviewDto } from './dto/feedbackreview.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from 'src/entities/user.entity';

@Controller('feedback-reviews')
@ApiTags('Admin Feedback Reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class FeedbackReviewController {
  constructor(private readonly service: FeedbackReviewService) {}

  @Get()
  @ApiOperation({ summary: 'List feedback reviews' })
  @ApiResponse({ status: 200, description: 'Feedback reviews fetched successfully' })
  async index(@Query() q: FeedbackReviewIndexDto) {
    return this.service.index(q);
  }

  @Post()
  @ApiOperation({ summary: 'Create feedback review' })
  @ApiBody({ type: CreateFeedbackReviewDto })
  @ApiResponse({ status: 200, description: 'Feedback review created successfully' })
  async store(@CurrentUser() user: User, @Body() dto: CreateFeedbackReviewDto) {
    return this.service.store({
      userId: user.id,
      rating: dto.rating,
      review: dto.review,
      sessionId: dto.session_id,
    });
  }
}
