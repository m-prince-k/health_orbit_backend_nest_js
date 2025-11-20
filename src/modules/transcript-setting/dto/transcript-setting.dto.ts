import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsBoolean, IsInt, IsIn, Min, Max } from 'class-validator';

export class UpdateTranscriptionSettingsDto {
  @ApiProperty({ description: 'Enable transcription retention', example: true })
  @IsBoolean()
  @IsNotEmpty()
  transcription_retention_enabled!: boolean;

  @ApiProperty({ description: 'Number of days to retain transcriptions', example: 30, minimum: 1, maximum: 3650 })
  @IsInt()
  @Min(1)
  @Max(3650)
  @IsNotEmpty()
  transcription_retention_days!: number;

  @ApiProperty({ description: 'Cleanup type', enum: ['audio_only', 'transcript_only', 'both'], example: 'both' })
  @IsIn(['audio_only', 'transcript_only', 'both'])
  @IsNotEmpty()
  transcription_cleanup_type!: 'audio_only' | 'transcript_only' | 'both';
}

export class ToggleTranscriptionSettingsDto {
  @ApiProperty({ description: 'Enable transcription retention', example: true })
  @IsBoolean()
  @IsNotEmpty()
  transcription_retention_enabled!: boolean;
}

export class GetUserSettingsDto {
  @ApiProperty({ description: 'User ID', example: 1 })
  @IsInt()
  @IsNotEmpty()
  userId!: number;
}

export class UpdateUserSettingsDto {
  @ApiProperty({ description: 'User ID', example: 1 })
  @IsInt()
  @IsNotEmpty()
  userId!: number;

  @ApiProperty({ description: 'Enable transcription retention', example: true })
  @IsBoolean()
  @IsNotEmpty()
  transcription_retention_enabled!: boolean;

  @ApiProperty({ description: 'Number of days to retain transcriptions', example: 30, minimum: 1, maximum: 3650 })
  @IsInt()
  @Min(1)
  @Max(3650)
  @IsNotEmpty()
  transcription_retention_days!: number;

  @ApiProperty({ description: 'Cleanup type', enum: ['audio_only', 'transcript_only', 'both'], example: 'both' })
  @IsIn(['audio_only', 'transcript_only', 'both'])
  @IsNotEmpty()
  transcription_cleanup_type!: 'audio_only' | 'transcript_only' | 'both';
}

