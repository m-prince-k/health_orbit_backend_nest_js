import { Module, forwardRef } from '@nestjs/common';
import { ExtraController } from './extra.controller';
import { ExtraService } from './extra.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Country } from 'src/entities/country.entity';
//import { Extra } from './extra.entity';
import { AuthModule } from '../auth/auth.module';
import { User } from 'src/entities/user.entity';
import { VersionChange } from 'src/entities/version-change.entity';
import { Template } from   'src/entities/template.entity';
import { DoctorSpecialization } from 'src/entities/doctor-specialization.entity';
import { Transcription } from 'src/entities/transcription.entity';
import { FeedbackReview } from 'src/entities/feedback-review.entity';
import { Session } from 'src/entities/session.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Country, User, VersionChange, Template, DoctorSpecialization,Transcription, FeedbackReview, Session]), forwardRef(() => AuthModule)], 
  exports: [ExtraService],
  controllers: [ExtraController],
  providers: [ExtraService],
})
export class ExtraModule {}
