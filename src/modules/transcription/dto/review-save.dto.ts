import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class ReviewSaveDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  id!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  data!: string;

  @ApiProperty({ enum: ['review', 'status'] })
  @IsString()
  @IsEnum(['review', 'status'])
  type!: 'review' | 'status';
}
