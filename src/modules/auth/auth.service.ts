import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../../entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/auth.dto';
import { RegisterDto } from './dto/auth.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { EmailVerificationService } from './services/email-verification.service';
import { MailService } from './services/mail.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly mailService: MailService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (user && (await user.validatePassword(password))) {
      // Return the entity instance to preserve methods like requiresAlwaysOtp(), asCustomJson(), etc.
      // Avoid spreading into a plain object which removes the prototype.
      return user;
    }
    return null;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user is suspended
    if (user.is_suspended) {
      throw new ForbiddenException('Account suspended. Please contact support.');
    }

    const token = this.generateToken(user);
  
    // Check if user requires OTP login every time
    if (user.requiresAlwaysOtp()) {
      return this.emailVerificationService.sendLoginOtp(user);
    }

    // Check global OTP setting (you can add this to environment variables)
    const globalOtpEnabled = process.env.OTP_ENABLE === 'true';
    if (!globalOtpEnabled) {
      return {
        data: {
          user: user.asCustomJson(token),
        },
        message: 'Login successfully',
        success: true,
        token: token,
        verified: true,
        statusCode: 200,
      };
    }

    // For admin users, skip OTP if global OTP is enabled
    if (user.role_id !== User.ROLE_ADMIN) {
      return this.emailVerificationService.sendOtp(user);
    } else {
      return {
        data: {
          user: user.asCustomJson(token),
        },
        message: 'Login successfully',
        success: true,
        token: token,
        verified: true,
        statusCode: 200,
      };
    }
  }

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    const user:any = await this.usersService.create({
      ...registerDto,
      email_verified: 0,
      state_id: User.STATE_ACTIVE,
      type_id: 0,
      total_transcripts: 0,
      share_patient_history: 0,
      always_require_otp: 0,
      is_suspended: false,
      email_otp_verified: false,
      check_visibility: true,
    });

    const token = this.generateToken(user);

    // Check if OTP is enabled for registration
    const otpEnabledForRegister = process.env.OTP_ENABLE_REGISTER === 'true';
    if (!otpEnabledForRegister || user.role_id !== User.ROLE_DOCTOR) {
      return {
        message: 'Account created successfully',
        data: user.asCustomJson(token),
        token: token,
        statusCode: 200,
      };
    }

    // If OTP is enabled and the user is a doctor, send OTP
    return this.emailVerificationService.sendOtp(user);
  }

  async refreshToken(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email || '',
      role_id: user.role_id,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async changePassword(userId: number, oldPassword: string, newPassword: string) {
    const user = await this.usersService.findOne(userId);
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const isOldPasswordValid = await user.validatePassword(oldPassword);
    if (!isOldPasswordValid) {
      throw new BadRequestException('Incorrect old password');
    }

    // Check if new password is same as old password
    const isSamePassword = await user.validatePassword(newPassword);
    if (isSamePassword) {
      throw new BadRequestException('New password cannot be same as old password');
    }

    // Use save to trigger @BeforeUpdate hook on User entity to hash the password
    user.password = newPassword;
    await this.userRepository.save(user);
    return { message: 'Password changed successfully' };
  }

  async forgotPassword(email: string, captchaValue: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new BadRequestException('This email is not registered with Health Orbit');
    }

    // TODO: Implement captcha verification
    // if (!CaptchaVerificationHelper.verifyCaptcha(captchaValue)) {
    //   throw new BadRequestException('Captcha verification failed.');
    // }

    const otp = Math.floor(100000 + Math.random() * 900000);
    const validityMinutes = 10;
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + validityMinutes);

    user.email_otp = otp.toString();
    user.email_expires_at = expiresAt;
    await this.userRepository.save(user);

    // TODO: Send email with OTP
   let output =  await this.mailService.sendResetPasswordOtp(email, {
      name: user.full_name,
      otp: otp,
      validityminutes: validityMinutes,
    });

    return {
      message: "Your One-Time Password (OTP) has been sent at below link. If you don't see it in your inbox, please check your junk or spam folder. Thank you!",
      statusCode: 200,
      link:output
    };
  }

  async resetPassword(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Revoke all tokens (implement token revocation if using token storage)
    // user.tokens().delete();

    // Use save to trigger @BeforeUpdate hook so password gets hashed
    user.password = password;
    user.email_otp = null as any;
    user.email_expires_at = null as any;
    user.email_otp_varified = false as any;
    await this.userRepository.save(user);

    return { message: 'Password reset successfully' };
  }

  async logout(userId: number) {
    const user = await this.usersService.findOne(userId);
    if (user) {
      user.email_otp = null as any;
      user.email_expires_at = null as any;
      user.email_otp_varified = false;
      await this.userRepository.save(user);
      return { message: 'Logged out successfully' };
    }

    // TODO: Implement token revocation
    // user.currentAccessToken().delete();

    
  }

  private generateToken(user: User): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email || '',
      role_id: user.role_id,
    };

    return this.jwtService.sign(payload);
  }
}