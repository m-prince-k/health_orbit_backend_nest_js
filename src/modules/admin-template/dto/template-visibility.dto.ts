import { IsBoolean, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TemplateVisibilityDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  template_id: number;

  @ApiProperty({ type: Boolean })
  @IsBoolean()
  is_active: boolean;
}
