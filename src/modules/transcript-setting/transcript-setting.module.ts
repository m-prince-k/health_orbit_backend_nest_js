import { Module } from '@nestjs/common';
import { TranscriptSettingController } from './transcript-setting.controller';
import { TranscriptSettingService } from './transcript-setting.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transcription } from 'src/entities/transcription.entity';
import { User } from 'src/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transcription, User])],
  controllers: [TranscriptSettingController],
  providers: [TranscriptSettingService],
  exports: [TranscriptSettingService],
})
export class TranscriptSettingModule {}

