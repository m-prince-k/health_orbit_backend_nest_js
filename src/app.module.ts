import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { join } from 'path';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';

import { AdminTemplateModule } from './modules/admin-template/admin-template.module';
import { PatientModule } from './modules/patient/patient.module';
import { BullModule } from '@nestjs/bullmq';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';


@Module({
  imports: [
    MailerModule.forRoot({
      transport: {
        host: process.env.MAIL_HOST || 'smtp.ethereal.email',
        port: Number(process.env.MAIL_PORT || 587),
        secure: process.env.MAIL_SECURE === 'true' ? true : false,
        auth: {
          user: process.env.MAIL_USER || 'christ.fahey23@ethereal.email',
          pass: process.env.MAIL_PASS || '1Y63yxr4FVqURtHYdx',
        },
      },
      defaults: {
        from: process.env.MAIL_FROM || '"No Reply" <no-reply@example.com>',
      },
      template: {
        dir: join(process.cwd(), 'src/modules/auth/templates'), 
        adapter: new HandlebarsAdapter(), 
        options: {
          strict: true,
        },
      },
    }),
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT || 6379),
        password: process.env.REDIS_PASSWORD || undefined,
      },
    }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      username: process.env.DB_USERNAME || 'root',
      password: process.env.DB_PASSWORD || '',
      database:  'dev',
      autoLoadEntities: true,
      synchronize: true,
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      namingStrategy: new SnakeNamingStrategy(), // Add this line
    }),
    AuthModule,
    AdminTemplateModule,
    PatientModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

