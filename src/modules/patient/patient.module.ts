import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PatientController } from './patient.controller';
import { PatientService } from './patient.service';
import { PatientPersonalDetails, Consultation, Session, PatientsFile, Transcription, User } from 'src/entities';
import { BullModule } from '@nestjs/bullmq';
import { ReportsService } from './reports.service';
import { ReportsProcessor } from './job/reports.processor';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [
    HttpModule,
    BullModule.registerQueue({
      name: 'reports', // Queue name
    }),
    TypeOrmModule.forFeature([
      PatientPersonalDetails,
      Consultation,
      Session,
      PatientsFile,
      Transcription,
      User,
    ])
  ],
  controllers: [PatientController],
  providers: [PatientService,ReportsService,ReportsProcessor],
  exports: [PatientService],
})
export class PatientModule {}
