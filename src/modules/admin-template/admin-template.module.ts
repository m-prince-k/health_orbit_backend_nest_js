import { Module, forwardRef } from '@nestjs/common';
import { AdminTemplateService } from './admin-template.service';
import { AdminTemplateController } from './admin-template.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Template } from 'src/entities/template.entity';
import { UserTemplateAccess } from 'src/entities/user-template-access.entity';
import { User } from 'src/entities/user.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Template, UserTemplateAccess, User]), forwardRef(() => AuthModule)],
  providers: [AdminTemplateService],
  controllers: [AdminTemplateController],
  exports:[AdminTemplateService]
})
export class AdminTemplateModule {}
