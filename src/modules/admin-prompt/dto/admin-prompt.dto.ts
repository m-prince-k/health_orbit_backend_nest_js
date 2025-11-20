import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, IsIn, IsEnum, IsISO8601, Max, Min, IsNumberString } from 'class-validator';

export class AdminPromptListDto {
  @ApiPropertyOptional({ description: 'Search term to match', type: String })
  @IsOptional()
  @IsString()
  search_key?: string;

  @ApiPropertyOptional({ description: 'Column to search in', type: String })
  @IsOptional()
  @IsString()
  search_column?: string;

  @ApiPropertyOptional({ description: 'Order by column', default: 'id' })
  @IsOptional()
  @IsString()
  order_by?: string = 'id';

  @ApiPropertyOptional({ description: 'ASC/DESC', enum: ['ASC', 'DESC', ''] })
  @IsOptional()
  @IsIn(['ASC', 'DESC', ''])
  order?: 'ASC' | 'DESC' | '';

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  per_page?: number = 10;

  @ApiPropertyOptional({ description: 'Current page number', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Prompt type filter' })
  @IsOptional()
  @IsInt()
  type?: number;
}

export class CreatePromptDto {
  @ApiProperty({ description: 'Unique prompt key' })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiProperty({ description: 'Prompt value', })
  @IsString()
  @IsNotEmpty()
  value!: string;

  @ApiProperty({ description: 'Prompt type id' })
  @IsInt()
  @Min(1)
  type: number;
}

export class UpdatePromptDto {
  @ApiPropertyOptional({ description: 'Unique prompt key' })
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional({ description: 'Prompt value' })
  @IsOptional()
  @IsString()
  value?: string;

  @ApiPropertyOptional({ description: 'Prompt type id' })
  @IsOptional()
  @IsInt()
  @Min(1)
  type?: number;

  @ApiPropertyOptional({ description: 'State id (0=inactive,1=active)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1)
  state_id?: number;
}
