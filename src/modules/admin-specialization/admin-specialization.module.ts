import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { SpecializationController } from './specialization.controller';
import { SpecializationService } from './specialization.service';
import { Specialization } from 'src/entities/specialization.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Specialization]), forwardRef(() => AuthModule)],
  providers: [SpecializationService],
  controllers: [SpecializationController],
  exports: [SpecializationService],
})
export class AdminSpecializationModule {}
