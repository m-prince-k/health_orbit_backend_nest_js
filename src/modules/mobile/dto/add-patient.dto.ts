import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AddPatientDto {
  @ApiProperty({ description: 'Patient name' })
  @IsString()
  @IsNotEmpty()
  patient_name!: string;

  @ApiProperty({ description: 'External patient id' })
  @IsString()
  @IsNotEmpty()
  patient_id!: string;

  @ApiProperty({ type: 'string', format: 'binary', description: 'Audio file' })
  audio_file!: any;

  @ApiProperty({ enum: [1, 2], description: 'Type id' })
  @IsInt()
  @IsNotEmpty()
  type_id!: number;

  @ApiProperty({ description: 'Template id (maps to templates.id)' })
  @IsInt()
  @IsNotEmpty()
  prompt_id!: number;

  @ApiPropertyOptional({ description: 'Language id (languages.id)' })
  @IsOptional()
  @IsInt()
  language_id?: number;

  @ApiPropertyOptional({ description: 'Transcript type selection' })
  @IsOptional()
  @IsString()
  transcript_type?: string;

  @ApiPropertyOptional({ description: 'Language code for transcription, e.g. en' })
  @IsOptional()
  @IsString()
  language?: string;
}
