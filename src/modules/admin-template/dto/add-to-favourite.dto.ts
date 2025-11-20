import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToFavouriteDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  template_id: number;
}
