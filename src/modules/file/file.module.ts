import { Module } from '@nestjs/common';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { FileManagerService } from './service/file-manager.service';
import { ConfigModule } from '@nestjs/config';
import configuration from 'src/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/entities/user.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { PatientsFile } from 'src/entities/patients-file.entity'; 
import { Transcription } from 'src/entities/transcription.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, PatientPersonalDetails, PatientsFile, Transcription])],
  controllers: [FileController],
  providers: [FileService, FileManagerService],
  exports: [FileService],
})
export class FileModule {}

