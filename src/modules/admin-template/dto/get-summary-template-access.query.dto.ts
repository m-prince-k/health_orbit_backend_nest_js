import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetSummaryTemplateAccessQueryDto {
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  search_key?: string;
}
