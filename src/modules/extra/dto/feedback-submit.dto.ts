import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional } from 'class-validator';

export class FeedbackSubmitDto {
  @ApiProperty({
    example: 45,
    description: 'Session ID for which feedback is being submitted',
  })
  @IsNumber()
  sessionId: number;

  @ApiProperty({
    example: 5,
    description: 'Rating provided by the user (1–5 scale)',
  })
  @IsNumber()
  rating: number;

  @ApiPropertyOptional({
    example: 'The consultation experience was very helpful and insightful.',
    description: 'Optional text feedback for the session',
  })
  @IsString()
  @IsOptional()
  comment?: string;
}
