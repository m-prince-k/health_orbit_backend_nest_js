import { Module, forwardRef } from '@nestjs/common';
import { FeedbackReviewService } from './feedback.service';
import { FeedbackReviewController } from './feedback.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { FeedbackReview } from 'src/entities/feedback-review.entity';
import { User } from 'src/entities/user.entity';
import { Session } from 'src/entities/session.entity';
 
import { Transcription } from 'src/entities/transcription.entity';
import { PatientsFile } from 'src/entities/patients-file.entity';



@Module({
  imports: [TypeOrmModule.forFeature([FeedbackReview,User,Session,PatientsFile,Transcription]), forwardRef(() => AuthModule)],
  providers: [FeedbackReviewService], 
  controllers: [FeedbackReviewController],
  exports:[FeedbackReviewService],
})
export class AdminFeedbackReviewModule {}
