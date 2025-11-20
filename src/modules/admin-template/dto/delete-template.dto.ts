import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DeleteTemplateDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  template_id: number;
}
