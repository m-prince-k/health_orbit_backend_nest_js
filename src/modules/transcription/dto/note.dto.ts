import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class NoteDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  id!: number;

  @ApiPropertyOptional({ description: 'Doctor note text (for add/delete depending on backend logic)' })
  @IsOptional()
  @IsString()
  note?: string;
}

export class ModifiedTranscriptDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  id!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  transcript!: string;
}
