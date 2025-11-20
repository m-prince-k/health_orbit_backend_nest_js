import { IsNumber, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToCommunityDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  template_id: number;

  @ApiProperty({ type: String })
  @IsString()
  template_type: string;
}
