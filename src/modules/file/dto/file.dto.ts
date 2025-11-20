import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class DownloadFileDto {
  @ApiProperty({ description: 'Filename to download', example: 'profile.jpg' })
  @IsString()
  @IsNotEmpty()
  filename!: string;
}

export class AudioFileDto {
  @ApiProperty({ description: 'Audio filename', example: 'audio.mp3' })
  @IsString()
  @IsNotEmpty()
  filename!: string;
}

export class MultiAudioFileDto {
  @ApiProperty({ description: 'Multi-audio filename', example: 'multi-audio.wav' })
  @IsString()
  @IsNotEmpty()
  filename!: string;
}

export class GetUploadedAudioDto {
  @ApiProperty({ description: 'Uploaded audio filename', example: 'temp-audio.mp3' })
  @IsString()
  @IsNotEmpty()
  filename!: string;
}

export class DownloadExtensionPdfDto {
  @ApiProperty({ description: 'Task ID for PDF generation', example: 'task-123' })
  @IsString()
  @IsNotEmpty()
  taskId!: string;
}

export class GetCountryFlagDto {
  @ApiProperty({ description: 'Country code', example: 'usa' })
  @IsString()
  @IsNotEmpty()
  country!: string;
}

