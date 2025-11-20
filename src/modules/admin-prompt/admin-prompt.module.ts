import { Module, forwardRef } from '@nestjs/common';
import { AdminPromptService } from './admin-prompt.service';
import { AdminPromptController } from './admin-prompt.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { User } from 'src/entities/user.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { Prompt } from 'src/entities/prompt.entity';


@Module({
  imports: [TypeOrmModule.forFeature([Prompt, User, PatientPersonalDetails]), forwardRef(() => AuthModule)],
  providers: [AdminPromptService],
  controllers: [AdminPromptController],
  exports:[AdminPromptService],
})
export class AdminPromptModule {}
