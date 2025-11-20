import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateSpecializationDto {
  @ApiProperty({ description: 'Specialization name' })
  @IsString()
  @IsNotEmpty()
  name!: string;
}

export class UpdateSpecializationDto {
  @ApiProperty({ description: 'Specialization name' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ description: 'State id (0=inactive,1=active,2=deleted)' })
  @IsOptional()
  @IsInt()
  state_id?: number;

  @ApiPropertyOptional({ description: 'Type id' })
  @IsOptional()
  @IsInt()
  type_id?: number;
}

export class GetSpecializationsDto {
  @ApiPropertyOptional({ description: 'Search term to match' })
  @IsOptional()
  @IsString()
  search_key?: string;

  @ApiPropertyOptional({ description: 'Column to search in' })
  @IsOptional()
  @IsString()
  search_column?: string;

  @ApiPropertyOptional({ description: 'Order by column', default: 'id' })
  @IsOptional()
  @IsString()
  order_by?: string = 'id';

  @ApiPropertyOptional({ description: 'Order direction', enum: ['asc', 'desc', ''] })
  @IsOptional()
  @IsString()
  order?: 'asc' | 'desc' | '';

  @ApiPropertyOptional({ description: 'Items per page', default: 9999 })
  @IsOptional()
  @IsInt()
  @Min(1)
  per_page?: number = 9999;

  @ApiPropertyOptional({ description: 'Current page', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;
}
