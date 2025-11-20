import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class IdParamDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  id!: number;
}

export class GetResponseParamsDto {
  @ApiProperty({ description: 'Match key, e.g., HOS-89' })
  @IsString()
  @IsNotEmpty()
  matchKey!: string;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  id!: number;
}

export class GetPatientsQueryDto {
  @ApiPropertyOptional({ description: 'Search term applied across columns' })
  @IsOptional()
  @IsString()
  search_key?: string;

  @ApiPropertyOptional({ description: 'Specific column to search' })
  @IsOptional()
  @IsString()
  search_column?: string;

  @ApiPropertyOptional({ description: 'Order by column', default: 'id' })
  @IsOptional()
  @IsString()
  order_by?: string = 'id';

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @IsInt()
  per_page?: number = 10;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @IsInt()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Override created_by_id, defaults to auth user' })
  @IsOptional()
  @IsInt()
  created_by_id?: number;
}

export class GenerateSummaryDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  session_model_id!: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  transcription_id!: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  prompt_id!: number;

  @ApiPropertyOptional()
  @IsOptional()
  optimized_transcript?: string;

  @ApiPropertyOptional({ description: 'Comma-separated session ids for multi-session summary' })
  @IsOptional()
  selected_sessions?: string;

  @ApiPropertyOptional()
  @IsOptional()
  is_edited?: string;
}

export class UpdateSummaryDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  patient_id!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  summary!: string;

  @ApiPropertyOptional()
  @IsOptional()
  is_edited?: string;
}

export class OptimizeTranscriptDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  transcription_id!: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  session_model_id!: number;
}

export class SyncDataDto {
  @ApiPropertyOptional({ description: 'Required without last_consultation_id' })
  @IsOptional()
  session_model_id?: number;

  @ApiPropertyOptional({ description: 'Required without session_model_id' })
  @IsOptional()
  last_consultation_id?: number;

  @ApiProperty({ type: 'string', format: 'binary' })
  audio_file!: any;

  @ApiPropertyOptional()
  @IsOptional()
  language_code?: string;
}
