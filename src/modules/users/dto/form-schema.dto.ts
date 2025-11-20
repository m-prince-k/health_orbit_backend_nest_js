// src/users/dto/save-or-update-form-schema.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class FormFieldDto {
  @ApiPropertyOptional({ description: 'Label of the field', example: 'Email' })
  @IsString()
  label: string;

  @ApiPropertyOptional({ description: 'Type of the field', example: 'text' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Additional field metadata', example: '{"required": true}' })
  @IsOptional()
  metadata?: Record<string, any>;
}

export class SaveOrUpdateFormSchemaDto {
  @ApiPropertyOptional({
    description: 'Array of form schema fields to save or update',
    type: [FormFieldDto],
    example: [
      { label: 'Email', type: 'text' },
      { label: 'Age', type: 'number' },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldDto)
  form_schema?: FormFieldDto[];

  @ApiPropertyOptional({
    description: 'List of field labels to remove from the existing schema',
    type: [String],
    example: ['OldField', 'Age'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fields_to_remove?: string[];
}
