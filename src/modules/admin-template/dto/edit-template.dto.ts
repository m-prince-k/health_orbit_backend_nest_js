import { IsArray, IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EditTemplateDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  template_id: number;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({ enum: ['global', 'organisation', 'speciality', 'doctor', null as any], nullable: true })
  @IsOptional()
  @IsIn(['global', 'organisation', 'speciality', 'doctor', null as any])
  template_type?: 'global' | 'organisation' | 'speciality' | 'doctor' | null;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  template_preview_data?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @IsBoolean()
  @IsOptional()
  is_web_extension?: boolean;

  @ApiPropertyOptional({ enum: ['to_do', 'in_progress', 'ready_to_publish', 'published'] })
  @IsIn(['to_do', 'in_progress', 'ready_to_publish', 'published'])
  @IsOptional()
  status?: 'to_do' | 'in_progress' | 'ready_to_publish' | 'published';

  @ApiPropertyOptional({ type: Boolean })
  @IsBoolean()
  @IsOptional()
  is_draft?: boolean;

  @ApiPropertyOptional({ type: [Number] })
  @IsArray()
  @IsOptional()
  specialities?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsArray()
  @IsOptional()
  organisations?: number[];

  @ApiPropertyOptional({ enum: ['restricted', 'all'] })
  @IsIn(['restricted', 'all'])
  @IsOptional()
  visibility_type?: 'restricted' | 'all';

  @ApiPropertyOptional({ type: [Number] })
  @IsArray()
  @IsOptional()
  visibility_to?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsArray()
  @IsOptional()
  restricted_to?: number[];
}
