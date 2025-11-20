import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SaveNewCodesDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  patient_id!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ enum: ['cpt', 'icd'] })
  @IsString()
  @IsEnum(['cpt', 'icd'])
  type!: 'cpt' | 'icd';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
