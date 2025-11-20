import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, Max, Min } from 'class-validator';

export class FeedbackReviewIndexDto {
  @ApiPropertyOptional({ description: 'Search term for section' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  per_page?: number = 10;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;
}

export class CreateFeedbackReviewDto {
  @ApiProperty({ description: 'Rating value' })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ description: 'Review text' })
  @IsOptional()
  @IsString()
  review?: string;

  @ApiPropertyOptional({ description: 'Associated session id' })
  @IsOptional()
  @IsInt()
  @Min(1)
  session_id?: number;
}
