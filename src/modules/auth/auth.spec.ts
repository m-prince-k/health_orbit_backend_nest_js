import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { UnauthorizedException, BadRequestException, ForbiddenException } from '@nestjs/common';

import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { EmailVerificationService } from './services/email-verification.service';
import { MailService } from './services/mail.service';
import { User } from '../../entities/user.entity';

const makeUser = (overrides: Partial<User & { validatePassword?: any; requiresAlwaysOtp?: any; asCustomJson?: any } > = {}): any => ({
  id: 1,
  email: 'test@example.com',
  full_name: 'Test User',
  role_id: User.ROLE_DOCTOR,
  is_suspended: false,
  always_require_otp: 0,
  email_otp: 0,
  email_expires_at: undefined,
  email_otp_verified: false,
  asCustomJson: jest.fn().mockReturnValue({ id: 1 }),
  validatePassword: jest.fn().mockResolvedValue(true),
  requiresAlwaysOtp: jest.fn().mockReturnValue(false),
  ...overrides,
});

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let emailVerificationService: jest.Mocked<EmailVerificationService>;
  let mailService: jest.Mocked<MailService>;
  let userRepository: jest.Mocked<Repository<User>>;

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      findOne: jest.fn(),
    } as any;

    jwtService = {
      sign: jest.fn().mockReturnValue('signed-jwt'),
    } as any;

    emailVerificationService = {
      sendOtp: jest.fn().mockResolvedValue({ message: 'otp sent', statusCode: 200 }),
      sendLoginOtp: jest.fn().mockResolvedValue({
        message:
          "Your One-Time Password (OTP) has been sent. If you don't see it in your inbox, please check your junk or spam folder. Thank you!",
        statusCode: 401,
        verified: false,
      }),
    } as any;

    mailService = {
      sendResetPasswordOtp: jest.fn().mockResolvedValue('preview-url'),
    } as any;

    userRepository = {
      save: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: EmailVerificationService, useValue: emailVerificationService },
        { provide: MailService, useValue: mailService },
        { provide: getRepositoryToken(User), useValue: userRepository },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    delete process.env.OTP_ENABLE;
    delete process.env.OTP_ENABLE_REGISTER;
  });

  describe('validateUser', () => {
    it('returns user when credentials are valid', async () => {
      const user = makeUser();
      usersService.findByEmail.mockResolvedValue(user);
      const result = await service.validateUser('test@example.com', 'pass');
      expect(result).toBe(user);
      expect(user.validatePassword).toHaveBeenCalledWith('pass');
    });

    it('returns null when user not found or password invalid', async () => {
      usersService.findByEmail.mockResolvedValue(null as any);
      const result = await service.validateUser('no@example.com', 'x');
      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException for invalid credentials', async () => {
      jest.spyOn(service, 'validateUser' as any).mockResolvedValue(null);
      await expect(service.login({ email: 'x', password: 'y' } as any)).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('throws ForbiddenException if user is suspended', async () => {
      const user = makeUser({ is_suspended: true });
      jest.spyOn(service, 'validateUser' as any).mockResolvedValue(user);
      await expect(service.login({ email: 'x', password: 'y' } as any)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('returns success without OTP when global OTP disabled', async () => {
      process.env.OTP_ENABLE = 'false';
      const user = makeUser();
      jest.spyOn(service, 'validateUser' as any).mockResolvedValue(user);
      const result = await service.login({ email: 'x', password: 'y' } as any);
      expect(result).toMatchObject({ success: true, verified: true, token: 'signed-jwt' });
      expect(jwtService.sign).toHaveBeenCalled();
      expect(emailVerificationService.sendOtp).not.toHaveBeenCalled();
    });

    it('calls sendLoginOtp when user requiresAlwaysOtp', async () => {
      process.env.OTP_ENABLE = 'true';
      const user = makeUser({ requiresAlwaysOtp: jest.fn().mockReturnValue(true) });
      jest.spyOn(service, 'validateUser' as any).mockResolvedValue(user);
      const result = await service.login({ email: 'x', password: 'y' } as any);
      expect(emailVerificationService.sendLoginOtp).toHaveBeenCalledWith(user);
      expect(result).toEqual({ message: 'Your One-Time Password (OTP) has been sent. If you don\'t see it in your inbox, please check your junk or spam folder. Thank you!', statusCode: 401, verified: false });
    });

    it('calls sendOtp when global OTP enabled and non-admin', async () => {
      process.env.OTP_ENABLE = 'true';
      const user = makeUser({ role_id: User.ROLE_DOCTOR });
      jest.spyOn(service, 'validateUser' as any).mockResolvedValue(user);
      const result = await service.login({ email: 'x', password: 'y' } as any);
      expect(emailVerificationService.sendOtp).toHaveBeenCalledWith(user);
      expect(result).toEqual({ message: 'otp sent', statusCode: 200 });
    });

    it('skips OTP when global enabled but user is admin', async () => {
      process.env.OTP_ENABLE = 'true';
      const user = makeUser({ role_id: User.ROLE_ADMIN });
      jest.spyOn(service, 'validateUser' as any).mockResolvedValue(user);
      const result = await service.login({ email: 'x', password: 'y' } as any);
      expect(result).toMatchObject({ success: true, verified: true, token: 'signed-jwt' });
      expect(emailVerificationService.sendOtp).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('throws if email already exists', async () => {
      usersService.findByEmail.mockResolvedValue(makeUser());
      await expect(service.register({ email: 'e', password: 'p' } as any)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('returns success when OTP disabled or not doctor', async () => {
      usersService.findByEmail.mockResolvedValue(null as any);
      const user = makeUser({ role_id: User.ROLE_SALES });
      usersService.create.mockResolvedValue(user);
      process.env.OTP_ENABLE_REGISTER = 'false';
      const res = await service.register({ email: 'e', password: 'p' } as any);
      expect(res).toMatchObject({ message: 'Account created successfully', token: 'signed-jwt' });
      expect(emailVerificationService.sendOtp).not.toHaveBeenCalled();
    });

    it('sends OTP when enabled and user is doctor', async () => {
      usersService.findByEmail.mockResolvedValue(null as any);
      const user = makeUser({ role_id: User.ROLE_DOCTOR });
      usersService.create.mockResolvedValue(user);
      process.env.OTP_ENABLE_REGISTER = 'true';
      const res = await service.register({ email: 'e', password: 'p' } as any);
      expect(emailVerificationService.sendOtp).toHaveBeenCalledWith(user);
      expect(res).toEqual({ message: 'otp sent', statusCode: 200 });
    });
  });

  describe('refreshToken', () => {
    it('signs and returns access token', async () => {
      const user = makeUser();
      const res = await service.refreshToken(user);
      expect(res).toEqual({ access_token: 'signed-jwt' });
      expect(jwtService.sign).toHaveBeenCalled();
    });
  });

  describe('changePassword', () => {
    it('throws if user not found', async () => {
      usersService.findOne.mockResolvedValue(null as any);
      await expect(service.changePassword(1, 'old', 'new')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws if old password incorrect', async () => {
      const user = makeUser({ validatePassword: jest.fn().mockResolvedValueOnce(false) });
      usersService.findOne.mockResolvedValue(user);
      await expect(service.changePassword(1, 'old', 'new')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws if new password same as old', async () => {
      const user = makeUser({
        validatePassword: jest.fn()
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(true),
      });
      usersService.findOne.mockResolvedValue(user);
      await expect(service.changePassword(1, 'old', 'old')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('succeeds and saves user', async () => {
      const user = makeUser({
        validatePassword: jest.fn()
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(false),
      });
      usersService.findOne.mockResolvedValue(user);
      userRepository.save.mockResolvedValue(user);
      const res = await service.changePassword(1, 'old', 'new');
      expect(res).toEqual({ message: 'Password changed successfully' });
      expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({ password: 'new' }));
    });
  });

  describe('forgotPassword', () => {
    it('throws if email not registered', async () => {
      usersService.findByEmail.mockResolvedValue(null as any);
      await expect(service.forgotPassword('no@x.com', 'captcha')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('generates otp, saves user and sends email', async () => {
      jest.spyOn(global.Math, 'random').mockReturnValue(0.123456);
      const user = makeUser();
      usersService.findByEmail.mockResolvedValue(user);
      userRepository.save.mockResolvedValue(user);
      const res = await service.forgotPassword('test@example.com', 'captcha');
      expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({ email_otp: expect.any(Number), email_expires_at: expect.any(Date) }));
      expect(mailService.sendResetPasswordOtp).toHaveBeenCalled();
      expect(res).toMatchObject({ statusCode: 200, link: 'preview-url' });
      (global.Math.random as any).mockRestore?.();
    });
  });

  describe('resetPassword', () => {
    it('throws if user not found', async () => {
      usersService.findByEmail.mockResolvedValue(null as any);
      await expect(service.resetPassword('no@x.com', 'p')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('resets password and clears otp fields', async () => {
      const user = makeUser({ email_otp: 123456, email_expires_at: new Date(), email_otp_verified: true });
      usersService.findByEmail.mockResolvedValue(user);
      userRepository.save.mockResolvedValue(user);
      const res = await service.resetPassword('test@example.com', 'new');
      expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({ password: 'new', email_otp: null, email_expires_at: null, email_otp_verified: false }));
      expect(res).toEqual({ message: 'Password reset successfully' });
    });
  });

  describe('logout', () => {
    it('updates user fields and saves when user exists', async () => {
      const user = makeUser();
      usersService.findOne.mockResolvedValue(user);
      userRepository.save.mockResolvedValue(user);
      const res = await service.logout(1);
      expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({ email_otp: 0, email_expires_at: '', email_otp_verified: false }));
      expect(res).toEqual({ message: 'Logged out successfully' });
    });

    it('returns undefined when user not found', async () => {
      usersService.findOne.mockResolvedValue(null as any);
      const res = await service.logout(999);
      expect(res).toBeUndefined();
    });
  });
});
