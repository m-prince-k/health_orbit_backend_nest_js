import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsInt, IsArray, ValidateNested, IsBoolean, MaxLength, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFeatureDto {
  @ApiProperty({ description: 'Feature name', example: 'patient.create' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ description: 'Route URI', example: '/api/patients' })
  @IsOptional()
  @IsString()
  route?: string;

  @ApiPropertyOptional({ description: 'Feature description' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateFeatureDto {
  @ApiPropertyOptional({ description: 'Feature name', example: 'patient.create' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ description: 'Route URI', example: '/api/patients' })
  @IsOptional()
  @IsString()
  route?: string;

  @ApiPropertyOptional({ description: 'Feature description' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class FeatureAccessItemDto {
  @ApiProperty({ description: 'Feature ID', example: 1 })
  @IsInt()
  feature_id!: number;

  @ApiProperty({ description: 'Enable state', example: 1 })
  @IsInt()
  @IsIn([0, 1])
  enable!: number;
}

export class AssignFeatureToUserDto {
  @ApiProperty({ description: 'User ID', example: 1 })
  @IsInt()
  user_id!: number;

  @ApiProperty({ description: 'Array of feature access items', type: [FeatureAccessItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FeatureAccessItemDto)
  features!: FeatureAccessItemDto[];
}

export class CheckFeatureAccessDto {
  @ApiProperty({ description: 'User ID', example: 1 })
  @IsInt()
  @IsNotEmpty()
  user_id!: number;

  @ApiProperty({ description: 'Feature ID', example: 1 })
  @IsString()
  @IsNotEmpty()
  feature_id!: string;
}

export class FeatureListDto {
  @ApiPropertyOptional({ description: 'Search key' })
  @IsOptional()
  @IsString()
  search_key?: string;

  @ApiPropertyOptional({ description: 'Search column', default: 'name' })
  @IsOptional()
  @IsString()
  search_column?: string;

  @ApiPropertyOptional({ description: 'Order by column', default: 'id' })
  @IsOptional()
  @IsString()
  order_by?: string = 'id';

  @ApiPropertyOptional({ description: 'Order direction', enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'asc';

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @IsInt()
  per_page?: number = 10;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @IsInt()
  page?: number = 1;
}

export class ToggleFeatureAccessDto {
  @ApiProperty({ description: 'User ID', example: 1 })
  @IsInt()
  @IsNotEmpty()
  user_id: number;

  @ApiProperty({ description: 'Feature ID', example: 1 })
  @IsInt()
  @IsNotEmpty()
  feature_id: number;

  @ApiProperty({ description: 'State ID (0=inactive, 1=active)', example: 1 })
  @IsInt()
  @IsIn([0, 1])
  @IsNotEmpty()
  state_id: number;
}

export class FeatureAccessDto {
  @ApiPropertyOptional({ description: 'User ID', example: 1 })
  @IsOptional()
  @IsInt()
  user_id?: number;

  @ApiPropertyOptional({ description: 'Feature ID', example: 1 })
  @IsOptional()
  @IsInt()
  feature_id?: number;

  @ApiPropertyOptional({ description: 'State ID', example: 1 })
  @IsOptional()
  @IsInt()
  state_id?: number;
}

