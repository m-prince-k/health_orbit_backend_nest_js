import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PreviewTemplateParamDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  templateId: number;
}
