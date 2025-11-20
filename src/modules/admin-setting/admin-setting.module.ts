import { Module, forwardRef } from '@nestjs/common';     
import { AdminSettingController } from './admin-setting.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';

import { AdminSettingService } from './admin-setting.service';
import { AdminSetting } from 'src/entities/admin-setting.entity';
import { User } from 'src/entities/user.entity';
import { Patient } from 'src/entities/patient.entity';
import { Transcription } from 'src/entities/transcription.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AdminSetting,Transcription]), forwardRef(() => AuthModule)],
  providers: [AdminSettingService],
  controllers: [AdminSettingController],
  exports:[AdminSettingService],
})
export class AdminSettingModule {}
