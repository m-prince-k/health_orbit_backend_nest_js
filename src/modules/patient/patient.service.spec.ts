import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, DataSource, SelectQueryBuilder } from 'typeorm';
import { HttpStatus, HttpException, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { PatientService, PatientFileState, SessionType, TranscriptionProgressStatus, Patient, AuthUser } from './patient.service';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { Consultation } from 'src/entities/consultation.entity';
import { Session } from 'src/entities/session.entity';
import { PatientsFile } from 'src/entities/patients-file.entity';
import { Transcription } from 'src/entities/transcription.entity';
import { User } from 'src/entities/user.entity';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import * as fs from 'fs';
import { join } from 'path';

// Mock fs module
jest.mock('fs', () => ({
  promises: {
    unlink: jest.fn(),
  },
}));

describe('PatientService', () => {
  let service: PatientService;
  let patientDetailsRepo: jest.Mocked<Repository<PatientPersonalDetails>>;
  let consultationsRepo: jest.Mocked<Repository<Consultation>>;
  let sessionsRepo: jest.Mocked<Repository<Session>>;
  let filesRepo: jest.Mocked<Repository<PatientsFile>>;
  let transcriptionRepo: jest.Mocked<Repository<Transcription>>;
  let userRepo: jest.Mocked<Repository<User>>;
  let dataSource: jest.Mocked<DataSource>;
  let httpService: jest.Mocked<HttpService>;
  let mockQueryRunner: any;

  const mockUser: User = {
    id: 1,
    email: 'test@example.com',
    full_name: 'Test User',
    created_by: null,
    created_by_id: null,
  } as unknown as User;

  const mockOrganisationUser: User = {
    id: 2,
    email: 'org@example.com',
    full_name: 'Org User',
    created_by: {
      id: 10,
      isOrganisation: jest.fn().mockReturnValue(true),
    } as any,
    created_by_id: 10,
  } as unknown as User;

  const mockPatient: PatientPersonalDetails = {
    id: 1,
    patient_id: 'PAT-001',
    name: 'John Doe',
    age: 30,
    gender: 'Male',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PatientPersonalDetails;

  const mockConsultation: Consultation = {
    id: 1,
    patient_model_id: 1,
    position: 1,
    created_by_id: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Consultation;

  const mockSession: Session = {
    id: 1,
    consultation_model_id: 1,
    session_type: 'consultation',
    created_by_id: 1,
    session_id: 'session-123',
    session_state: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Session;

  const mockPatientFile: PatientsFile = {
    id: 1,
    task_id: 'task-123',
    recording_id: 'rec-123',
    session_model_id: 1,
    patient_id: 1,
    audio_file: 'audio.mp3',
    base_path: 'uploads/audio',
    disk: 'local',
    size: '1024',
    state_id: PatientFileState.TRANSCRIPT_IN_PROGRESS,
    created_by_id: '1',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PatientsFile;

  const mockTranscription: Transcription = {
    id: 1,
    patient_file_id: 1,
    patient_model_id: '1',
    session_model_id: 1,
    transcription: 'Test transcription',
    language_code: 'en',
    conversation_type: 1,
    state_id: 1,
    created_by_id: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as Transcription;

  beforeEach(async () => {
    // Mock QueryRunner
    mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        createQueryBuilder: jest.fn(),
        save: jest.fn(),
      },
    };

    // Mock DataSource
    const mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    // Mock QueryBuilder
    const mockQueryBuilder = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      execute: jest.fn(),
      getRawMany: jest.fn(),
    };

    mockQueryRunner.manager.createQueryBuilder.mockReturnValue(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientService,
        {
          provide: getRepositoryToken(PatientPersonalDetails),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            createQueryBuilder: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Consultation),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Session),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            remove: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PatientsFile),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Transcription),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
            post: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PatientService>(PatientService);
    patientDetailsRepo = module.get(getRepositoryToken(PatientPersonalDetails));
    consultationsRepo = module.get(getRepositoryToken(Consultation));
    sessionsRepo = module.get(getRepositoryToken(Session));
    filesRepo = module.get(getRepositoryToken(PatientsFile));
    transcriptionRepo = module.get(getRepositoryToken(Transcription));
    userRepo = module.get(getRepositoryToken(User));
    dataSource = module.get(DataSource);
    httpService = module.get(HttpService);

    // Set environment variables
    process.env.GOOGLE_FLASH_URL = 'http://google-flash.test';
    process.env.HYPER_AI_API_URL = 'http://hyper-ai.test';
    process.env.TRANSLATION_KEY = 'test-key';
    process.env.TRANSCRIPT_API_KEY = 'test-api-key';

    jest.clearAllMocks();
  });

  describe('createPatient', () => {
    it('should create patient successfully for individual user', async () => {
      const requestData = {
        name: 'John Doe',
        patient_id: 'PAT-001',
        audio_file: 'audio.mp3',
        type_id: 1,
        prompt_id: 1,
      };

      const savedPatient = { ...mockPatient, ...requestData };

      patientDetailsRepo.create.mockReturnValue(savedPatient as PatientPersonalDetails);
      patientDetailsRepo.save.mockResolvedValue(savedPatient as PatientPersonalDetails);

      const result = await service.createPatient(requestData as any, mockUser);

      expect(patientDetailsRepo.create).toHaveBeenCalled();
      expect(patientDetailsRepo.save).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.message).toBe('Patient details added successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should create patient successfully for organisation user', async () => {
      const requestData = {
        name: 'John Doe',
        patient_id: 'PAT-001',
      };

      const savedPatient = { ...mockPatient, ...requestData, organisation_id: 10 };

      patientDetailsRepo.create.mockReturnValue(savedPatient as PatientPersonalDetails);
      patientDetailsRepo.save.mockResolvedValue(savedPatient as PatientPersonalDetails);

      const result = await service.createPatient(requestData as any, mockOrganisationUser);

      expect(result.success).toBe(true);
    });

    it('should throw HttpException when patient save fails', async () => {
      const requestData = {
        name: 'John Doe',
        patient_id: 'PAT-001',
      };

      patientDetailsRepo.create.mockReturnValue(mockPatient as PatientPersonalDetails);
      patientDetailsRepo.save.mockResolvedValue(null as any);

      await expect(service.createPatient(requestData as any, mockUser)).rejects.toThrow(HttpException);
    });

    it('should handle errors and throw HttpException', async () => {
      const requestData = {
        name: 'John Doe',
        patient_id: 'PAT-001',
      };

      patientDetailsRepo.create.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.createPatient(requestData as any, mockUser)).rejects.toThrow(HttpException);
    });
  });

  describe('generateTranscriptDirect', () => {
    it('should generate transcript direct successfully', async () => {
      const dto = {
        task_id: 'task-123',
        uuid: 'uuid-123',
        session_type: 'consultation',
        conversation_type: 1,
        is_starting_new_transcription_session: 1,
      };

      jest.spyOn(service, 'directSaveTranscriptData').mockResolvedValue(true);

      const result = await service.generateTranscriptDirect(dto as any, mockUser);

      expect(result.message).toContain('Generate transcript direct created successfully');
      expect(result.statusCode).toBe(HttpStatus.OK);
    });

    it('should throw error when directSaveTranscriptData fails', async () => {
      const dto = {
        task_id: 'task-123',
        uuid: 'uuid-123',
        session_type: 'consultation',
        conversation_type: 1,
        is_starting_new_transcription_session: 1,
      };

      jest.spyOn(service, 'directSaveTranscriptData').mockRejectedValue(new Error('Save failed'));

      await expect(service.generateTranscriptDirect(dto as any, mockUser)).rejects.toThrow();
    });
  });

  describe('uploadFileDirect', () => {
    it('should upload file successfully', async () => {
      const taskId = 'task-123';
      const file = {
        originalname: 'test.mp3',
        filename: 'test-converted.mp3',
        path: '/tmp/test.mp3',
        size: 1024,
      } as Express.Multer.File;

      filesRepo.findOne.mockResolvedValue(mockPatientFile);
      jest.spyOn(service as any, 'convertFile').mockResolvedValue({
        file_name: 'test-converted.mp3',
        base_path: 'uploads/audio',
        disk: 'local',
        size: 1024,
      });
      filesRepo.save.mockResolvedValue(mockPatientFile);

      const result = await service.uploadFileDirect(taskId, file);

      expect(filesRepo.findOne).toHaveBeenCalledWith({ where: { recording_id: taskId } });
      expect(result.message).toBe('Patient file updated successfully');
      expect(result.status).toBe(200);
    });

    it('should throw NotFoundException when patient file not found', async () => {
      const taskId = 'task-123';
      const file = {} as Express.Multer.File;

      filesRepo.findOne.mockResolvedValue(null);

      await expect(service.uploadFileDirect(taskId, file)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when file conversion fails', async () => {
      const taskId = 'task-123';
      const file = {
        originalname: 'test.invalid',
      } as Express.Multer.File;

      filesRepo.findOne.mockResolvedValue(mockPatientFile);
      jest.spyOn(service as any, 'convertFile').mockResolvedValue(null);

      await expect(service.uploadFileDirect(taskId, file)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getFileDataUsingTaskId', () => {
    it('should return 404 when patient file not found', async () => {
      const dto = { task_id: 'task-123', fallback: false };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      filesRepo.findOne.mockResolvedValue(null);

      await service.getFileDataUsingTaskId(dto, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: false,
        message: 'Patient file not found for task_id',
      });
    });

    it('should return 404 when transcription not found', async () => {
      const dto = { task_id: 'task-123', fallback: false };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      filesRepo.findOne.mockResolvedValue(mockPatientFile);
      transcriptionRepo.findOne.mockResolvedValue(null);

      await service.getFileDataUsingTaskId(dto, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: false,
        message: 'Transcription not found for patient_file_id',
      });
    });

    it('should return 404 when patient not found', async () => {
      const dto = { task_id: 'task-123', fallback: false };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      filesRepo.findOne.mockResolvedValue(mockPatientFile);
      transcriptionRepo.findOne.mockResolvedValue(mockTranscription);
      patientDetailsRepo.findOne.mockResolvedValue(null);

      await service.getFileDataUsingTaskId(dto, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: false,
        message: 'Patient not found for id',
      });
    });

    it('should call createTranscript successfully', async () => {
      const dto = { task_id: 'task-123', fallback: false };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      filesRepo.findOne.mockResolvedValue(mockPatientFile);
      transcriptionRepo.findOne.mockResolvedValue(mockTranscription);
      patientDetailsRepo.findOne.mockResolvedValue(mockPatient);

      jest.spyOn(service, 'createTranscript').mockResolvedValue({
        message: 'Transcript generated successfully',
        data: mockTranscription,
        status: HttpStatus.OK,
      });

      const result = await service.getFileDataUsingTaskId(dto, res);

      expect(service.createTranscript).toHaveBeenCalled();
      expect(result).toHaveProperty('message');
    });
  });

  describe('createTranscript', () => {
    it('should return existing transcript if older than 20 hours', async () => {
      const oldDate = new Date();
      oldDate.setHours(oldDate.getHours() - 21);
      const oldTranscription = {
        ...mockTranscription,
        createdAt: oldDate,
      };

      transcriptionRepo.findOne.mockResolvedValue(oldTranscription as Transcription);

      const result = await service.createTranscript(
        mockPatientFile,
        'en',
        1,
        1,
        'task-123',
        1,
        1,
        false,
      );

      expect(result.message).toBe('Transcript generated successfully');
      expect(result.data).toEqual(oldTranscription);
    });

    it('should create new transcription if not exists', async () => {
      transcriptionRepo.findOne.mockResolvedValue(null);
      transcriptionRepo.create.mockReturnValue(mockTranscription as Transcription);
      transcriptionRepo.save.mockResolvedValue(mockTranscription as Transcription);
      filesRepo.save.mockResolvedValue(mockPatientFile);

      httpService.get.mockReturnValue(
        of({
          data: {
            status: 'completed',
            transcription: [
              {
                data: [{ text: 'Test transcription' }],
              },
            ],
            output_language: 'en',
          },
        }) as any,
      );

      httpService.post.mockReturnValue(
        of({
          data: {
            data: {
              translations: [{ translatedText: 'Translated text' }],
            },
          },
        }) as any,
      );

      const result = await service.createTranscript(
        mockPatientFile,
        'en',
        1,
        1,
        'task-123',
        1,
        1,
        false,
      );

      expect(transcriptionRepo.create).toHaveBeenCalled();
      expect(result.message).toBe('Transcript generated successfully');
    });

    it('should throw HttpException when no handler resolved', async () => {
      transcriptionRepo.findOne.mockResolvedValue(null);
      transcriptionRepo.create.mockReturnValue(mockTranscription as Transcription);

      await expect(
        service.createTranscript(mockPatientFile, 'en', 1, 1, 'task-123', 1, 1, false),
      ).rejects.toThrow(HttpException);
    });
  });

  describe('handleGoogleFlashResponse', () => {
    it('should handle Google Flash response successfully', () => {
      const response = {
        result: {
          citation: [{ text: 'citation1', start: 0 }],
          transcript: 'Test transcript',
          language_code: 'en',
        },
      };

      const result = service.handleGoogleFlashResponse(response);

      expect(result.status_code).toBe(HttpStatus.OK);
      expect(result.text).toBe('Test transcript');
      expect(result.language_code).toBe('en');
    });

    it('should return BAD_REQUEST on error', () => {
      const invalidResponse = null;

      const result = service.handleGoogleFlashResponse(invalidResponse);

      expect(result.status_code).toBe(HttpStatus.BAD_REQUEST);
    });
  });

  describe('getGeneratedResponseFromMicroService', () => {
    it('should return data when status is completed', async () => {
      const taskId = 'task-123';
      const responseData = {
        status: 'completed',
        transcription: [
          {
            data: [{ text: 'Test' }],
          },
        ],
      };

      httpService.get.mockReturnValue(
        of({
          status: 200,
          data: responseData,
        }) as any,
      );

      filesRepo.findOne.mockResolvedValue(mockPatientFile);
      filesRepo.save.mockResolvedValue(mockPatientFile);

      const result = await service.getGeneratedResponseFromMicroService(taskId);

      expect(result.status_code).toBe(200);
      expect(result.status).toBe('completed');
    });

    it('should return processing status when status is processing', async () => {
      const taskId = 'task-123';
      const responseData = {
        status: 'processing',
      };

      httpService.get.mockReturnValue(
        of({
          status: 200,
          data: responseData,
        }) as any,
      );

      const result = await service.getGeneratedResponseFromMicroService(taskId);

      expect(result.status).toBe(HttpStatus.FOUND);
      expect(result.message).toContain('currently in progress');
    });

    it('should handle HTTP errors', async () => {
      const taskId = 'task-123';

      httpService.get.mockReturnValue(throwError(() => new Error('Network error')));

      const result = await service.getGeneratedResponseFromMicroService(taskId);

      expect(result).toBeDefined();
    });
  });

  describe('translateText', () => {
    it('should translate text successfully', async () => {
      const text = 'Hello';
      const targetLanguage = 'es';

      httpService.post.mockReturnValue(
        of({
          data: {
            data: {
              translations: [{ translatedText: 'Hola' }],
            },
          },
        }) as any,
      );

      const result = await service.translateText(text, targetLanguage);

      expect(result.status).toBe(HttpStatus.OK);
      expect(result.data).toBe('Hola');
    });

    it('should return error on translation failure', async () => {
      const text = 'Hello';
      const targetLanguage = 'es';

      httpService.post.mockReturnValue(throwError(() => new Error('Translation failed')));

      const result = await service.translateText(text, targetLanguage);

      expect(result.status).toBe(HttpStatus.BAD_REQUEST);
      expect(result.data).toBe('Unexpected Error Occurred');
    });
  });

  describe('fetchConversation', () => {
    it('should fetch conversation successfully for individual user', async () => {
      const dto = { patientId: 'PAT-001', sessionType: 'consultation' };
      const patientWithConsultations = {
        ...mockPatient,
        consultations: [mockConsultation],
      };

      patientDetailsRepo.findOne.mockResolvedValue(patientWithConsultations as PatientPersonalDetails);

      const result = await service.fetchConversation(dto, mockUser);

      expect(result).toHaveProperty('sessionType');
      expect(patientDetailsRepo.findOne).toHaveBeenCalled();
    });

    it('should return 404 when patient not found', async () => {
      const dto = { patientId: 'PAT-999', sessionType: 'consultation' };

      patientDetailsRepo.findOne.mockResolvedValue(null);

      const result = await service.fetchConversation(dto, mockUser);

      expect(result.message).toBe('Patient not found');
      expect(result.status).toBe(404);
    });
  });

  describe('fetchPatientSessions', () => {
    it('should fetch patient sessions successfully', async () => {
      const consultationId = 1;
      const sessions = [mockSession];

      sessionsRepo.find.mockResolvedValue(sessions as Session[]);

      const result = await service.fetchPatientSessions(consultationId, mockUser);

      expect(result).toEqual(sessions);
      expect(sessionsRepo.find).toHaveBeenCalled();
    });
  });

  describe('addSeparatePatient', () => {
    it('should add separate patient successfully', async () => {
      const request = {
        name: 'John Doe',
        patient_id: 'PAT-001',
      };

      const savedPatient = { ...mockPatient, ...request };
      const fcmToken = { fcm_token: 'token-123' };

      patientDetailsRepo.create.mockReturnValue(savedPatient as PatientPersonalDetails);
      patientDetailsRepo.save.mockResolvedValue(savedPatient as PatientPersonalDetails);
      userRepo.findOne.mockResolvedValue(fcmToken as any);

      const result = await service.addSeparatePatient(request, mockUser);

      expect(result).toHaveProperty('fcmToken');
      expect(result.fcmToken).toBe('token-123');
    });
  });

  describe('patientSeparateConsultation', () => {
    it('should return patient successfully', async () => {
      const dto = { uuid: 'uuid-123' };

      patientDetailsRepo.findOne.mockResolvedValue(mockPatient);

      const result = await service.patientSeparateConsultation(dto, mockUser);

      expect(result.status).toBe(200);
      expect(result.data).toEqual(mockPatient);
    });

    it('should return 404 when patient not found', async () => {
      const dto = { uuid: 'uuid-999' };

      patientDetailsRepo.findOne.mockResolvedValue(null);

      const result = await service.patientSeparateConsultation(dto, mockUser);

      expect(result.status).toBe(404);
      expect(result.message).toBe('Patient not found');
    });
  });

  describe('fetchPatientById', () => {
    it('should fetch patient by id successfully', async () => {
      const id = 1;

      patientDetailsRepo.findOne.mockResolvedValue(mockPatient);

      const result = await service.fetchPatientById(id);

      expect(result.status).toBe(200);
      expect(result.data).toEqual(mockPatient);
    });
  });

  describe('updatePatientById', () => {
    it('should update patient successfully', async () => {
      const dto = {
        id: 1,
        name: 'Updated Name',
      };

      patientDetailsRepo.findOne.mockResolvedValue(mockPatient);
      patientDetailsRepo.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.updatePatientById(dto);

      expect(result.status).toBe(200);
    });

    it('should return 404 when patient not found', async () => {
      const dto = { id: 999 };

      patientDetailsRepo.findOne.mockResolvedValue(null);

      const result = await service.updatePatientById(dto);

      expect(result.status).toBe(404);
      expect(result.message).toBe('Patient not found');
    });
  });

  describe('removePatient', () => {
    it('should remove patient successfully', async () => {
      const dto = { id: 1 };

      patientDetailsRepo.delete.mockResolvedValue({ affected: 1 } as any);

      await service.removePatient(dto);

      expect(patientDetailsRepo.delete).toHaveBeenCalledWith(dto.id);
    });

    it('should throw InternalServerErrorException when delete fails', async () => {
      const dto = { id: 1 };

      patientDetailsRepo.delete.mockResolvedValue({ affected: 0 } as any);

      await expect(service.removePatient(dto)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('createPastMedicalHistory', () => {
    it('should return 403 when setting is disabled', async () => {
      const validated = { key: 'value' };

      const result = await service.createPastMedicalHistory(validated);

      expect(result.status).toBe(403);
      expect(result.message).toBe('Medical history creation is disabled');
    });
  });

  describe('fetchAllPatient', () => {
    it('should fetch all patients with pagination', async () => {
      const request = {
        page: 1,
        search_key: 'John',
      };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockPatient], 1]),
      };

      patientDetailsRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.fetchAllPatient(request, mockUser);

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
    });
  });

  describe('fetchPatient', () => {
    it('should fetch patients with search key', async () => {
      const request = {
        search_key: 'John',
        page: 1,
        per_page: 10,
      };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockPatient], 1]),
      };

      patientDetailsRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.fetchPatient(request, mockUser);

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
    });
  });

  describe('splitTranscript', () => {
    it('should split transcript into chunks', async () => {
      const transcript = 'Sentence one. Sentence two. Sentence three.';
      const chunks = await service.splitTranscript(transcript, 20);

      expect(chunks.length).toBeGreaterThan(0);
    });

    it('should return empty array for empty transcript', async () => {
      const chunks = await service.splitTranscript('', 20);

      expect(chunks).toEqual([]);
    });
  });

  describe('translateCitations', () => {
    it('should translate citations successfully', async () => {
      const text = JSON.stringify([
        { text: 'Hello', start: 0 },
        { text: 'World', start: 5 },
      ]);
      const language = 'es';

      httpService.post.mockReturnValue(
        of({
          data: {
            data: {
              translations: [{ translatedText: 'Hola||UNIQUE_SEPARATOR||Mundo' }],
            },
          },
        }) as any,
      );

      const result = await service.translateCitations(text, language);

      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    it('should return false on error', async () => {
      const text = 'invalid json';
      const language = 'es';

      const result = await service.translateCitations(text, language);

      expect(result).toBe(false);
    });
  });

  describe('patientActivityMobile', () => {
    it('should fetch patient activity with search key', async () => {
      const request = {
        search_key: 'John',
        page: 1,
        per_page: 10,
      };

      const mockQueryBuilder = {
        createQueryBuilder: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockTranscription], 1]),
      };

      transcriptionRepo.createQueryBuilder = jest.fn().mockReturnValue(mockQueryBuilder);

      const result = await service.patientActivityMobile(request, mockUser.id);

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
    });
  });

  describe('deleteSessionById', () => {
    it('should delete session and related data successfully', async () => {
      const sessionId = 1;

      mockQueryRunner.manager.createQueryBuilder().getRawMany.mockResolvedValue([
        { audio_file: 'test.mp3' },
      ]);
      (fs.promises.unlink as jest.Mock).mockResolvedValue(undefined);
      mockQueryRunner.manager.createQueryBuilder().execute.mockResolvedValue({ affected: 1 });

      const result = await service.deleteSessionById(sessionId);

      expect(result).toBe(true);
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('should rollback transaction on error', async () => {
      const sessionId = 1;

      mockQueryRunner.manager.createQueryBuilder().getRawMany.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.deleteSessionById(sessionId)).rejects.toThrow();
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });
});

