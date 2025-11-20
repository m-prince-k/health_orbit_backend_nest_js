import { forwardRef, Module } from '@nestjs/common';
import { FeatureController } from './feature.controller';
import { FeatureService } from './feature.service';
import { AuthModule } from '../auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from 'src/entities/user.entity';
import { Feature } from 'src/entities/feature.entity';
import { FeatureAccess } from 'src/entities/feature-access.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Feature, FeatureAccess, User]), forwardRef(() => AuthModule)], 
  controllers: [FeatureController],
  providers: [FeatureService],
  exports: [FeatureService],
})
export class FeatureModule {}

