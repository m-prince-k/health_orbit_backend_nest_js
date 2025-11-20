import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class GetLanguageDto {
  @ApiPropertyOptional({ description: 'Search key to filter languages by name' })
  @IsOptional()
  @IsString()
  search_key?: string;
}
