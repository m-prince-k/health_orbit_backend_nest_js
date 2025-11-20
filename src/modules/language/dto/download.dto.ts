import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional } from 'class-validator';

export class DownloadDto {
  @ApiProperty({ description: 'Transcription ID to download PDF for' })
  @IsNotEmpty()
  @IsInt()
  id!: number;

  @ApiProperty({ description: 'Prompt template ID determining PDF template (28 or 29)', required: false })
  @IsOptional()
  @IsInt()
  prompt_id?: number;
}
