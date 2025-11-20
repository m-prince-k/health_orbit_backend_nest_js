import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class UserDto {

    @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
  })
  @IsString()
  @IsNotEmpty()
  full_name: string;

  @ApiProperty({
    description: 'User password',
    example: 'password123',
    minLength: 12,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(12)
  password: string;

  @ApiProperty({
    description: 'User role ID',
    example: 2,
  })
  @IsNumber()
  @IsNotEmpty()
  role_id: number;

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
}

export class ChangePassword {

    @ApiProperty({
        description: 'Current password',
        example: 'oldpassword123',
    })
    @IsString()
    @IsNotEmpty()
    oldPassword: string;

    @ApiProperty({
        description: 'New password',
        example: 'newpassword123',
        minLength: 8,
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(8)
    newPassword: string;
}

export class sentOtp {
    @ApiProperty({ description: 'The name of the user', example: 'John@yopmail.com' })
    @IsNotEmpty({ message: 'Email is required' })
    @IsEmail({}, { message: 'Invalid email format' })
    email: string;
}

export class LoginDto {
    @ApiProperty({ description: 'The name of the user', example: 'prince@anviam.com' })
    @IsNotEmpty({ message: 'Email is required' })
    @IsEmail({}, { message: 'Invalid email format' })
    email: string;

    @ApiProperty({ description: 'The name of the user', example: '123456' })
    @IsNotEmpty({ message: 'Password is required' })
    @IsString()
//     @MinLength(8)
//     @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {message:'Password must contain uppercase, lowercase, number, and special character',
// })
    password: string;

    @ApiProperty({ description: 'The name of the user', example: '*******' })
    @IsOptional()
    @IsString()
    captcha_value: string;
}

export class RegisterDto {
    @ApiProperty({ description: 'The name of the user', example: 'John@yopmail.com' })
    @IsNotEmpty({ message: 'Email is required' })
    @IsEmail({}, { message: 'Invalid email format' })
    email: string;

    @ApiProperty({ description: 'The name of the user', example: '123456' })
    @IsNotEmpty({ message: 'Password is required' })
    @IsString()
    @MinLength(8)
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {message:'Password must contain uppercase, lowercase, number, and special character',
})
    password: string;
}