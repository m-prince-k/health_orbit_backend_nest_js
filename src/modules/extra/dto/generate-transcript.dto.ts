import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class GenerateTranscriptDto {
  @ApiProperty({
    example: 101,
    description: 'Unique ID of the patient for whom transcript is generated',
  })
  @IsNumber()
  patientId: number;

  @ApiProperty({
    example: 'Routine health check-up consultation transcript generation.',
    description: 'Description or context for the transcript creation',
  })
  @IsString()
  description: string;
}
