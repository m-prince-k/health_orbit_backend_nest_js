import { IsArray, IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTemplateDto {
  @ApiProperty({ type: String, example: 'General Checkup Template' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  createdById: number;

  @ApiPropertyOptional({ type: String, example: 'Template used for routine checkups' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ type: String, example: '{"sections": []}' })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    enum: ['global', 'organisation', 'speciality', 'doctor', 'draft', null as any],
    example: 'organisation',
    nullable: true,
  })
  @IsOptional()
  @IsIn(['global', 'organisation', 'speciality', 'doctor', 'draft', null as any])
  template_type?: 'global' | 'organisation' | 'speciality' | 'doctor' | 'draft' | null;

  @ApiPropertyOptional({ type: Boolean, example: false })
  @IsBoolean()
  @IsOptional()
  is_draft?: boolean;

  @ApiPropertyOptional({ type: Boolean, example: false })
  @IsBoolean()
  @IsOptional()
  is_web_extension?: boolean;

  @ApiPropertyOptional({ type: [Number], example: [1, 2], description: 'Organisation IDs' })
  @IsArray()
  @IsOptional()
  organisations?: number[];

  @ApiPropertyOptional({ type: [Number], example: [10, 20], description: 'Speciality IDs' })
  @IsArray()
  @IsOptional()
  specialities?: number[];

  @ApiPropertyOptional({ type: [Number], example: [101, 102], description: 'Visible to user IDs' })
  @IsArray()
  @IsOptional()
  visibility_to?: number[];

  @ApiPropertyOptional({ type: [Number], example: [201, 202], description: 'Restricted to user IDs' })
  @IsArray()
  @IsOptional()
  restricted_to?: number[];
}

export class CustomTemplate {
  @ApiProperty({ type: String, example: 'Custom Template Name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ type: String, example: 'Optional description' })
  @IsString()
  @IsOptional()
  description?: string;
}
