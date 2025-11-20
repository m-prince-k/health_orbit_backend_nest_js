import { Module } from '@nestjs/common';
import { TranscriptionService } from './transcription.service';
import { TranscriptionController } from './transcription.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Template } from 'src/entities/template.entity';
import { Session } from 'src/entities/session.entity';
import { User } from 'src/entities/user.entity';
import { CodeReview } from 'src/entities/code-review.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { Transcription } from 'src/entities/transcription.entity';


@Module({
  imports: [TypeOrmModule.forFeature([Template,Session,User,CodeReview,PatientPersonalDetails,Transcription])],
  controllers: [TranscriptionController],
  providers: [TranscriptionService],
  exports: [TranscriptionService],
})
export class TranscriptionModule {}
