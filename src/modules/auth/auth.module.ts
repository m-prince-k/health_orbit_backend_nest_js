import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailerModule } from '@nestjs-modules/mailer';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { User } from '../../entities/user.entity';
import { UsersModule } from '../users/users.module';
import { EmailVerificationService } from './services/email-verification.service';
import { MailService } from './services/mail.service';
import { PatientModule } from '../patient/patient.module';
import { AdminTemplateModule } from '../admin-template/admin-template.module';
import { AdminPromptModule } from '../admin-prompt/admin-prompt.module';
import { AdminFeedbackReviewModule } from '../admin-feedback-review/feedback.module';
import { AdminSettingModule } from '../admin-setting/admin-setting.module';
import { AdminSpecializationModule } from '../admin-specialization/admin-specialization.module';
import { SessionModule } from '../session/session.module';
import { LanguageModule } from '../language/language.module';
import { TranscriptionModule } from '../transcription/transcription.module';
import { FeatureModule } from '../feature/feature.module';
import { FileModule } from '../file/file.module';
import { TranscriptSettingModule } from '../transcript-setting/transcript-setting.module';
@Module({
  imports: [
    MailerModule,
    TypeOrmModule.forFeature([User]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret:'f85a63760a47f1c890b9e0327e10c21f',
        //secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn:'1h'
          //expiresIn: configService.get<string>('JWT_EXPIRES_IN', '24h'),
        },
      }),
      inject: [ConfigService],
    }),
    UsersModule,
    PatientModule,
    AdminPromptModule,
    AdminFeedbackReviewModule,
    AdminSettingModule,  
    AdminSpecializationModule,
    SessionModule,
    LanguageModule,
    TranscriptionModule,
    PatientModule,
    FeatureModule,
    FileModule,
    TranscriptSettingModule,
    forwardRef(() => AdminTemplateModule),
    PassportModule.register({defaultStrategy:'bearer'})
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, LocalStrategy, EmailVerificationService, MailService],
  exports: [AuthService, EmailVerificationService, MailService],
})
export class AuthModule {}