import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientService } from './patient.service';
import { PatientController } from './patient.controller';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { User } from 'src/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PatientPersonalDetails,User])],
  controllers: [PatientController],
  providers: [PatientService],  
  exports: [PatientService],
})
export class PatientModule {}
