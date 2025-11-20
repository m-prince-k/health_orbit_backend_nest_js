import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {


  constructor(private readonly mailer: MailerService) { }

  async sendOtpEmail(data: {
    email: string;
    name: string;
    otp: number;
    validityminutes: number;
  }) {
    try {
      const info = await this.mailer.sendMail({
        to: data.email,
        subject: 'Your One-Time Password (OTP)',
        template: 'login-otp',
        context: {
          name: data.name,
          otp: data.otp,
          validityminutes: data.validityminutes,
        },
      });
      const previewUrl = nodemailer.getTestMessageUrl(info as any);
      if (previewUrl) {
        console.log('OTP email preview URL (Ethereal):', previewUrl);
      }
      return previewUrl;
    } catch (error) {
      console.error('Failed to send OTP email', { email: data.email, error });
      throw new Error('Could not send OTP email. Please try again later.');
    }
  }

  async templatePublishedNotify(email: string, name: string) {
    try {
      const info = await this.mailer.sendMail({
        to: email,
        subject: 'Template Published',
        template: 'template-published',
        context: {
          name: name,
        },
      });
      const previewUrl = nodemailer.getTestMessageUrl(info as any);
      if (previewUrl) {
        console.log('Template published email preview URL (Ethereal):', previewUrl);
      }
    } catch (error) {
      console.error('Failed to send template published email', { email, name, error });
      throw new Error('Could not send template published email. Please try again later.');
    }
  }

  async sendTemplateRequest(data: { email: string; name: string; filePath: string | null; }) {
      try {
      const info = await this.mailer.sendMail({
        to: data.email,
        subject: 'New Template Request',
        template: 'template-request',
        context: {
          name: data.name,
          filePath: data.filePath,
        },
      });
      const previewUrl = nodemailer.getTestMessageUrl(info as any);
      if (previewUrl) {
        console.log('Template request email preview URL (Ethereal):', previewUrl);
      }
    } catch (error) {
      console.error('Failed to send new template request email', { email: data.email, name: data.name, filePath: data.filePath, error });
      throw new Error('Could not send new template request email. Please try again later.');
    }
  }

  async sendLoginOtpEmail(data: {
    email: string;
    name: string;
    otp: number;
    validityminutes: number;
  }): Promise<void> {
    try {
      const info = await this.mailer.sendMail({
        to: data.email,
        subject: 'Login OTP',
        template: 'login-otp',
        context: {
          name: data.name,
          otp: data.otp,
          validityminutes: data.validityminutes,
        },
      });
      const previewUrl = nodemailer.getTestMessageUrl(info as any);
      if (previewUrl) {
        console.log('Login OTP email preview URL (Ethereal):', previewUrl);
      }
    } catch (error) {
      console.error('Failed to send login OTP email', { email: data.email, error });
      throw new Error('Could not send login OTP email. Please try again later.');
    }
  }

  async sendResetPasswordOtp(email: string, data: {
    name: string;
    otp: number;
    validityminutes: number;
  }) {
    try {
      const info = await this.mailer.sendMail({
        to: email,
        subject: 'Reset Password OTP',
        template: 'reset-password-otp',
        context: {
          name: data.name,
          otp: data.otp,
          validityminutes: data.validityminutes,
        },
      });
      const previewUrl = nodemailer.getTestMessageUrl(info as any);
      if (previewUrl) {
        console.log('Reset password OTP email preview URL (Ethereal):', previewUrl);
      }
      return previewUrl;
    } catch (error) {
      console.error('Failed to send reset password OTP email', { email, error });
      throw new Error('Could not send reset password OTP email. Please try again later.');
    }
  }
}