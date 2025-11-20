import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumberString, Length } from 'class-validator';

export class VerifyOtpDto {
 @ApiProperty({
    description: '6-digit OTP code',
    example: '123456',
  })
  @IsNumberString()
  @IsNotEmpty()
  @Length(6, 6)
  email_otp: string;
}
