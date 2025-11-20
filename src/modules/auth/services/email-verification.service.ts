import {
  Injectable,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../../../entities/user.entity';
import { MailService } from './mail.service';

@Injectable()
export class EmailVerificationService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly mailService: MailService,
  ) { }

  async verifyOtp(email_otp: string) {
    const code = Number(email_otp);
    if (!Number.isInteger(code) || String(email_otp).length !== 6) {
      throw new BadRequestException('Invalid or malformed OTP');
    }

    const user = await this.userRepository.findOne({ where: { email_otp: code.toString() } });

    if (!user) {
      throw new BadRequestException('Invalid OTP');
    }

    // Check if user is suspended
    if (user.is_suspended) {
      throw new ForbiddenException('Account suspended. Please contact support.');
    }

    if (user.email_expires_at && new Date() > user.email_expires_at) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    try {
        user.email_otp = null as any;
      user.email_expires_at = null as any;
      user.email_otp_varified = false as any;
      user.email_verified_at = new Date();
      await this.userRepository.save(user);

      // Generate token for the user
      const token = this.generateToken(user);

      return {
        message: 'OTP verified successfully',
        statusCode: 200,
        data: {
          user: user.asCustomJson(token),
        },
        token: token,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  async resendOtp(email: string) {
    try {
      
      const validityMinutes = 10;
      const user = await this.userRepository.findOne({ where: { email } });

      if (!user) {
        throw new BadRequestException('Account not found.');
      }

      // Generate a new OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + validityMinutes);

      user.email_otp = otp.toString();
      user.email_expires_at = expiresAt as any;
      await this.userRepository.save(user);

      const data:any = {
        email: user.email,
        name: user.full_name,
        otp: otp,
        validityminutes: validityMinutes,
      };

      // Send email with OTP
      const output = await this.mailService.sendOtpEmail(data);

      return {
        message: "Your One-Time Password (OTP) has been sent as below link. If you don't see it in your inbox, please check your junk or spam folder. Thank you!",
        statusCode: 200,
        link:output
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  async sendOtp(user: User) {
    try {
      const validityMinutes = 10;
      let otp = user.email_otp;

      // Check if the current OTP is expired or not set
      if (user?.email_expires_at) {
        if (!user.email_otp || new Date() > user?.email_expires_at) {
          otp = Math.floor(100000 + Math.random() * 900000).toString();
          const expiresAt = new Date();
          expiresAt.setMinutes(expiresAt.getMinutes() + validityMinutes);

          user.email_otp = otp.toString() ;
          user.email_expires_at = expiresAt;
          await this.userRepository.save(user);
        }
      }

      const data: any = {
        email: user.email,
        name: user.full_name,
        otp: otp,
        validityminutes: validityMinutes,
      };

      await this.mailService.sendOtpEmail(data);

      return {
        message: "Your One-Time Password (OTP) has been sent. If you don't see it in your inbox, please check your junk or spam folder. Thank you!",
        statusCode: 200,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  async sendLoginOtp(user: User) {
    try {
      const validityMinutes = 10;
      let otp = user.email_otp;

      // Check if the current OTP is expired or not set
      if (user?.email_expires_at) {
        if (!user.email_otp || new Date() > user.email_expires_at) {
          otp = Math.floor(100000 + Math.random() * 900000).toString();
          const expiresAt = new Date();
          expiresAt.setMinutes(expiresAt.getMinutes() + validityMinutes);

          user.email_otp = otp.toString() as any;
          user.email_expires_at = expiresAt as any;
          await this.userRepository.save(user);
        }
      }


      const data: any = {
        email: user.email,
        name: user.full_name,
        otp: otp,
        validityminutes: validityMinutes,
      };

      // Use login OTP email template
      await this.mailService.sendLoginOtpEmail(data);

      return {
        message: "Your One-Time Password (OTP) has been sent. If you don't see it in your inbox, please check your junk or spam folder. Thank you!",
        statusCode: 401,
        verified: false,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  private generateToken(user: User): string {
    // This should use the same JWT service as AuthService
    // For now, returning a placeholder
    return 'jwt-token-placeholder';
  }
}
