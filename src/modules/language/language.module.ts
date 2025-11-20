import { Module } from '@nestjs/common';
import { LanguageService } from './language.service';
import { LanguageController } from './language.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Language } from '../../entities/language.entity';
import { Transcription } from '../../entities/transcription.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Language, Transcription,PatientPersonalDetails])],
  controllers: [LanguageController],
  providers: [LanguageService],
  exports: [LanguageService],
})
export class LanguageModule {}
