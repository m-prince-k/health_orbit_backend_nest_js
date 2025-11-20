import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class IdDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  id!: number;
}

export class IdWithSlugDto extends IdDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  slug?: string;
}
