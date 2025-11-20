import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpsertAdminSettingDto {
  @ApiProperty({ description: 'Setting key' })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiPropertyOptional({ description: 'Setting value (nullable string)' })
  @IsOptional()
  @IsString()
  value?: string | null;

  @ApiPropertyOptional({ description: 'Additional metadata for the setting', type: Object })
  @IsOptional()
  meta_data?: any;
}

export class UpdateDailyTranscriptLimitDto {
  @ApiProperty({ description: 'Daily transcript limit (1..100)' })
  @IsInt()
  @Min(1)
  @Max(100)
  limit!: number;

  @ApiPropertyOptional({ description: 'Apply globally to all users' })
  @IsOptional()
  @IsBoolean()
  is_global?: boolean;

  @ApiPropertyOptional({ description: 'Specific user IDs', type: [Number] })
  @IsOptional()
  @IsArray()
  user_ids?: number[];

  @ApiPropertyOptional({ description: 'Per-user limits aligned with user_ids', type: [Number] })
  @IsOptional()
  @IsArray()
  user_limits?: number[];
}

export class GetDailyTranscriptStatsDto {
  @ApiProperty({ description: 'User ID to compute stats for' })
  @IsNotEmpty()
  userId!: number | string;

  @ApiPropertyOptional({ description: 'If true, throws 429 when limit reached' })
  @IsOptional()
  @IsBoolean()
  isCheckRestrictionRoute?: boolean;
}
