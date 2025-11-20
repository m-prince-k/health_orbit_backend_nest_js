import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsNumber, IsOptional, MinLength, IsNotEmpty } from 'class-validator';

export class UpdateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
    required: false,
  })
  @IsString()
  @IsOptional()
  full_name?: string;

  @ApiProperty({
    description: 'User password',
    example: 'password123',
    minLength: 12,
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(12)
  password?: string;

  @ApiProperty({
    description: 'User role ID',
    example: 2,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  role_id?: number;

  @ApiProperty({
    description: 'Contact number',
    example: '+1234567890',
    required: false,
  })
  @IsString()
  @IsOptional()
  contact_no?: string;

  @ApiProperty({
    description: 'User address',
    example: '123 Main St',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    description: 'User country',
    example: 'USA',
    required: false,
  })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiProperty({
    description: 'Country code',
    example: '+1',
    required: false,
  })
  @IsString()
  @IsOptional()
  country_code?: string;

  @ApiProperty({
    description: 'Zip code',
    example: '12345',
    required: false,
  })
  @IsString()
  @IsOptional()
  zipcode?: string;

  @ApiProperty({
    description: 'User specialization',
    example: 'Cardiology',
    required: false,
  })
  @IsString()
  @IsOptional()
  specialization?: string;

  @ApiProperty({
    description: 'User timezone',
    example: 'UTC',
    required: false,
  })
  @IsString()
  @IsOptional()
  timezone?: string;

  @ApiProperty({
    description: 'About me',
    example: 'Experienced doctor',
    required: false,
  })
  @IsString()
  @IsOptional()
  about_me?: string;

  @ApiProperty({
    description: 'User language',
    example: 'en',
    required: false,
  })
  @IsString()
  @IsOptional()
  language?: string;
}


export class LoginWithOtpDto {
  @ApiProperty({
    description: 'User ID',
    example: 1,
  })
  @IsNumber()
  @IsNotEmpty()
  user_id: number;
}

export class LoginWithOtpToggleDto {
  @ApiProperty({
    description: 'User ID',
    example: 1,
  })
  @IsNumber()
  @IsNotEmpty()
  user_id: number;
}
