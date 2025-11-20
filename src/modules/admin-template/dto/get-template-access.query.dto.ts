import { IsInt, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetTemplateAccessQueryDto {
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  search_key?: string;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  requested_template?: string;

  @ApiPropertyOptional({ type: Number })
  @IsInt()
  @IsOptional()
  per_page?: number;
}
