import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User } from '../../entities/user.entity';
import { DoctorSpecialization } from '../../entities/doctor-specialization.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, DoctorSpecialization])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}