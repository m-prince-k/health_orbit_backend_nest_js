import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class SuspendUserDto {
  @ApiProperty({
    example: 32,
    description: 'Unique ID of the user being suspended',
  })
  @IsNumber()
  userId: number;

  @ApiProperty({
    example: 'Violation of usage policy or repeated misuse of system features.',
    description: 'Reason why the user is being suspended',
  })
  @IsString()
  reason: string;
}
