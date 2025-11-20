import { Injectable, NotFoundException, InternalServerErrorException, HttpStatus, Logger, BadRequestException, HttpException, ForbiddenException } from '@nestjs/common';
import { AiModelConfiguration } from 'src/entities/ai-model-configuration.entity';
import { Consultation } from 'src/entities/consultation.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { PatientsFile } from 'src/entities/patients-file.entity';
import { Session } from 'src/entities/session.entity';   
import { Transcription } from 'src/entities/transcription.entity';
import { User } from 'src/entities/user.entity';
import { Between, Brackets, DataSource, Raw, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { AxiosError } from 'axios';
import * as fs from 'fs';
import { join } from 'path';
import {
  AddPatientDto,
  GenerateTranscriptDirectDto,
  GenerateSummaryDto,
  GenerateTranscriptFullDto,
  FetchUserDto,
  UpdateSummaryDto,
  OptimizeTranscriptDto,
  UpdatePatientDto,
  GetFileDataUsingTaskIdDto,
  RemovePatientDto,
  PatientSearchQueryDto,
  SeparateConsultationDto,
} from './dto/patient.dto';







// Type definitions
export type AuthUser = User;
export type PatientFiles = PatientsFile;
export type PatientSession = Session;

// Enums
export enum PatientFileState {
  TRANSCRIPT_IN_PROGRESS = 1,
  TRANSCRIPT_CREATED = 3,
}

export enum SessionType {
  NEW_SESSION = 'new_session',
}

export enum TranscriptionProgressStatus {
  PATIENT_ADD = 1,
}

export enum Patient {
  PROGRESS_STATUS_PATIENTADD = 1,
}





export interface PastMedicalHistoryDto {
  [key: string]: any;
}





@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(PatientPersonalDetails)
    private readonly patientDetails: Repository<PatientPersonalDetails>,
    @InjectRepository(Consultation)
    private readonly consultations: Repository<Consultation>,
    @InjectRepository(Session)
    private readonly sessions: Repository<Session>,
    @InjectRepository(PatientsFile)
    private readonly filesRepo: Repository<PatientsFile>,
    @InjectRepository(Transcription)
    private readonly transcriptionRepo: Repository<Transcription>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly httpService: HttpService,
  ) { }

  private readonly logger = new Logger(PatientService.name);

    async createPatient(requestData: AddPatientDto, loggedInUser: User) {
    try {
      let lookoutId: number | null = null;
      let lookoutAttribute: string;

      // Determine organisation or individual
      if (loggedInUser.created_by && loggedInUser.created_by.isOrganisation()) {
        lookoutId = Number(loggedInUser?.created_by?.id);
        lookoutAttribute = 'organisation_id';
      } else {
        lookoutId = Number(loggedInUser.id);
        lookoutAttribute = 'created_by_id';
      }

      const organisationModelId = lookoutAttribute === 'organisation_id' ? lookoutId : null;

      // Add patient record
      const newPatient = this.patientDetails.create({
        ...requestData,
        organisation_id: Number(organisationModelId),
        created_by_id: Number(lookoutId),
      });

      const savedPatient = await this.patientDetails.save(newPatient);

      if (!savedPatient) {
        throw new HttpException(
          'Unable to add patient details',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      // TODO: Add Firebase notification service if needed
      // await this.firebaseNotificationService.sendNotification(
      //   savedPatient,
      //   {},
      //   'addpatient',
      // );

      return {
        success: true,
        message: 'Patient details added successfully',
        data: savedPatient,
        status: HttpStatus.OK,
      };
    } catch (error) {
      console.error('Unexpected error in addSeparatePatient:', error);
      throw new HttpException(
        'Unexpected server error occurred',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    // try {
    //   const patient = await this.patientDetails.create(dto);
    //   let created = await this.patientDetails.save(patient);
    //   if (created) {
    //     return { message: 'Patient created successfully', statusCode: HttpStatus.OK, data: created }
    //   }
    // } catch (error) {
    //   throw error;
    // }
  }

  async generateTranscriptDirect(dto: GenerateTranscriptDirectDto, user: AuthUser) {
    try {

      let patient = await this.directSaveTranscriptData(dto, Number(user.id));
      if (patient) {
        return { message: `Generate transcript direct created successfully by ${dto.task_id}`, statusCode: HttpStatus.OK, data: patient }
      }
    } catch (error) {
      throw error;
    }
  }

  async uploadFileDirect(task_id: string, file: Express.Multer.File) {
    try {
      const patientFile = await this.filesRepo.findOne({ where: { recording_id: task_id } });

      if (!patientFile) {
        throw new NotFoundException('Patient file not found for the given task_id');
      }

      // 2️⃣ Simulate “convertFile()” logic (from your Laravel Patient model)
      const convertedFile = await this.convertFile(file);

      if (!convertedFile) {
        throw new BadRequestException('Invalid file format');
      }

      // 3️⃣ Update DB record
      patientFile.audio_file = convertedFile.file_name;
      patientFile.base_path = convertedFile.base_path;
      patientFile.disk = convertedFile.disk;
      patientFile.size = String(convertedFile.size);

      await this.filesRepo.save(patientFile);

      // 4️⃣ Return JSON response
      return {
        message: 'Patient file updated successfully',
        data: patientFile,
        status: 200,
      };

    } catch (error) {

      throw error;
    }
  }


  async getFileDataUsingTaskId(dto: GetFileDataUsingTaskIdDto, res: any) {
    try {
      const { task_id, fallback = false } = dto;

      // 1️⃣ Find patient file by task_id
      const patientFile = await this.filesRepo.findOne({
        where: { task_id: String(task_id) },
        relations: ['session', 'patient', 'consultation'],
      });


      if (!patientFile) {
        return res.status(404).json({ status: false, message: 'Patient file not found for task_id' });
      }

      // 2️⃣ Find transcription by patient_file_id
      const transcription = await this.transcriptionRepo.findOne({
        where: { patient_file_id: Number(patientFile?.id) },
        relations: ['session', 'patient', 'consultation'],
      });


      if (!transcription) {
        return res.status(404).json({ status: false, message: 'Transcription not found for patient_file_id' });
      }

      // 3️⃣ Find the related patient
      const patient = await this.patientDetails.findOne({
        where: { patient_id: String(patientFile.patient_id) },
      });


      if (!patient) {
        return res.status(404).json({ status: false, message: 'Patient not found for id' });
      }

      // 4️⃣ Simulate calling "Patient::createTranscript"

      //$patientFile,

      const response = await this.createTranscript(
        patientFile,
        transcription?.language_code,
        patientFile.id,
        transcription?.conversation_type,
        task_id,
        transcription?.created_by_id,
        patientFile.patient_id,
        fallback,
      );




      // // 5️⃣ Handle non-OK responses
      // if (response?.status && response.status !== 200) {
      //   return {
      //     message: response.message || 'Failed to create transcript',
      //     status: response.status,
      //   };
      // }

      return response;
    } catch (error) {

      throw error;
    }
  }



  async createTranscript(
    file: PatientFiles,
    languageCode: string | undefined,
    fileId: number,
    conversationType: any,
    taskId: string,
    createdById?: number,
    patientModelId?: number,
    fallback = false,
  ) {
    try {


      let transcription = await this.transcriptionRepo.findOne({
        where: { patient_file_id: file.id },
      });



      // Use existing language if available
      let language = transcription?.language_code ? transcription.language_code : languageCode;

      // Early return if already processed & older than 20h
      if (transcription && transcription.createdAt) {
        const createdAt = new Date(transcription.createdAt);
        const diffHours = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
        if (diffHours > 20) {
          return {
            message: 'Transcript generated successfully',
            data: transcription,
            status: HttpStatus.OK,
          };
        }
      }



      // New transcription if not exists
      if (!transcription) {
        transcription = await this.transcriptionRepo.create({
          created_by_id: createdById,
          patient_file_id: file.id,
        });
      }


      // Determine API endpoint and handler
      // TODO: Add speechToTextService if needed
      const defaultModel: any = null; // await this.speechToTextService.getDefaultModelConfig(AiModelConfiguration.CATEGORY_S2T);


      let url = '';
      let handlerFn: any;

      if (fallback) {
        url = `${process.env.GOOGLE_FLASH_URL}/task-status/${taskId}`;
        handlerFn = (data: any) => this.handleGoogleFlashResponse(data);

      } else if (defaultModel) {


        switch (defaultModel.type) {
          case 'HYPER_AI_S2T': // AiModelConfiguration.TYPE_HYPER_AI_S2T

            url = `${process.env.HYPER_AI_API_URL}/api/healthorbit/v1/status/${taskId}?user_id=1`;
            handlerFn = await this.getGeneratedResponseFromMicroService(taskId);
            break;

          case 'HO_AI_GOOGLE_CHIRP': // AiModelConfiguration.TYPE_HO_AI_GOOGLE_CHIRP

            url = `${process.env.GOOGLE_FLASH_URL}/task-status/${taskId}`;
            handlerFn = await this.handleGoogleFlashResponse(taskId);
            break;

          default:

            throw new HttpException(
              'Unknown model configuration for transcription.',
              HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
      }

      // // Ensure that a valid URL and handler are resolved before proceeding
      if (!url || !handlerFn) {
        throw new HttpException(
          'No valid transcription handler resolved. Check model configuration or fallback flag.',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      if (['pending', 'processing'].includes(handlerFn.status)) {
        return { message: 'Transcription still processing', status: HttpStatus.ACCEPTED };
      }

      // let output = await this.processTranscript(handlerFn, handlerFn.language, transcription);

      if (!handlerFn.transcription || handlerFn.status_code !== HttpStatus.OK) {
        throw new HttpException(
          'Speech-to-text service failed to process audio',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }



      let wholeTextJoin = await handlerFn.transcription?.map((item: any) => item.data.map((item: any) => item.text)).join('');

      transcription.transcription = wholeTextJoin;

      transcription.session_model_id = file.session_model_id ?? undefined;
      transcription.patient_file_id = fileId;
      transcription.patient_model_id = patientModelId != null ? Number(patientModelId) : (undefined as any); //this is as a patient_id

      transcription.conversation_type = conversationType;
      transcription.citation_segments = JSON.stringify(handlerFn.transcription);
      transcription.state_id = Patient.PROGRESS_STATUS_PATIENTADD as any;

      const translated = await this.translateText(handlerFn.transcription, 'en')
      if (translated.data) {
        transcription.translated_transcript = translated.data;
      }


      if (handlerFn.output_language && handlerFn.output_language !== 'en') {
        const translated = await this.translateText(handlerFn.transcription, 'en')
        if (translated.data) {
          transcription.translated_transcript = translated.data;
        }
      }
      await this.transcriptionRepo.save(transcription);



      //       // 🔹 Update file state
      file.state_id = PatientFileState.TRANSCRIPT_CREATED;
      await this.filesRepo.save(file);

      console.log(transcription, "transcription ------------------->>>>>>>>>>>");


      return {
        message: 'Transcript generated successfully',
        data: transcription,
        status: HttpStatus.OK,
      };
    } catch (error) {
      this.logger.error(`createTranscript failed for task ${taskId}`, error.stack);
      throw new HttpException(
        error.message || 'Unexpected error while generating transcript',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  handleGoogleFlashResponse(response: any): Record<string, any> {
    try {
      const finalResponse = {
        citation: response?.result?.citation,
        text: response?.result?.transcript,
        language_code: response?.result?.language_code,
      };

      return {
        ...finalResponse,
        response: JSON.stringify(finalResponse, null, 2),
        status_code: HttpStatus.OK,
      };
    } catch (error) {
      this.logger.error('Error occurred while handling Google Flash response', {
        message: error.message,
        stack: error.stack,
      });

      return {
        status_code: HttpStatus.BAD_REQUEST,
      };
    }
  }

  async getGeneratedResponseFromMicroService(taskId: string) {
    const endpoint = `${process.env.HYPER_AI_API_URL}/api/healthorbit/v1/status/${taskId}?user_id=1`;
    const headers = {
      Authorization: 'U2FsdGVkX18pL9ZQOSoNS9xomj45Tv7msBHEp6XH3/U=',
    };

    let data: any;

    try {
      const response$ = await this.httpService
        .get(endpoint, { headers })
        .pipe(timeout(120000)); // 120 sec

      const response: any = await lastValueFrom(response$);
      data = response.data;


      // ✅ if status=completed but empty transcription array
      if (data?.status === 'completed' && Array.isArray(data.transcription) && data?.transcription?.length > 0) {
        const patientFile = await this.filesRepo.findOne({
        where: { task_id: taskId },
      });
        if (patientFile) {
          patientFile.state_id = PatientFileState.TRANSCRIPT_IN_PROGRESS;
          // Note: retry property doesn't exist in PatientFiles entity
          await this.filesRepo.save(patientFile);
        }
        // ✅ If OK, return data to caller
        data.status = await data?.status;
        data.status_code = 200;
        return data;
      } else if (response.status !== 200 && response.status !== 201) {
        const errorMessage =
          response?.data || response?.statusText || 'Unknown error occurred';
        this.logger.error(`Transcription service error: ${taskId} <> ${errorMessage}`);

        return {
          message: `Transcription service returned an error: ${errorMessage}`,
          status: HttpStatus.INTERNAL_SERVER_ERROR,
        };
      } // ⏳ Handle "processing" state
      else if (data?.status === 'processing') {
        this.logger.error(
          `Transcription service returned a null response. ${taskId} <>`,
        );
        return {
          message:
            'The transcription process is currently in progress. Please wait until it is completed.',
          status: HttpStatus.FOUND,
        };
      }
    } catch (error) {
      const message =
        (error as AxiosError)?.message || 'Unknown HTTP error occurred';
      this.logger.error(`HTTP request failed: ${taskId} <> ${message}`);
    }

    // ❌ Non-successful API response
    if (!data) {
      this.logger.error(
        `Transcription service returned an empty or invalid response for task ${taskId}`,
      );
      return {
        message: 'Transcription service returned an invalid response.',
        status: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }

    if (data?.status === 'processing') {
      this.logger.warn(`Task ${taskId} still processing...`);
      return {
        message:
          'The transcription process is currently in progress. Please wait until it is completed.',
        status: HttpStatus.FOUND,
      };
    }

    if (!data.transcription || data.transcription.length === 0) {
      this.logger.error(`Transcription service returned null response: ${taskId}`);
      return {
        message: 'Transcription service returned a null response.',
        status: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }

    // ✅ Parse transcription
    try {
      const finalResponse = this.parseRawData(data.transcription);

      return {
        ...finalResponse,
        response: JSON.stringify(finalResponse, null, 2),
        status_code: HttpStatus.OK,
      };
    } catch (error) {
      this.logger.error('Error parsing transcription', {
        message: error.message,
        stack: error.stack,
      });

      return {
        status_code: HttpStatus.BAD_REQUEST,
      };
    }
  }
  private parseRawData(rawData: any): Record<string, any> {
    // Implement your parsing logic here
    return { parsed: rawData };
  }


  async translateText(
    text: string,
    targetLanguage = 'en',
  ): Promise<{ status: number; data: string | null }> {
    const apiUrl = 'https://translation.googleapis.com/language/translate/v2';
    const key = process.env.TRANSLATION_KEY; // equivalent of config('customkeys.translation_key')

    try {
      const response: any = await firstValueFrom(
        this.httpService.post(apiUrl, null, {
          params: {
            key,
            q: text,
            target: targetLanguage,
          },
        }),
      );

      const translatedText =
        response.data?.data?.translations?.[0]?.translatedText || null;

      return {
        status: HttpStatus.OK,
        data: translatedText,
      };
    } catch (error) {
      this.logger.error(
        `Translation failed: ${error.message}`,
        error.stack,
      );
      return {
        status: HttpStatus.BAD_REQUEST,
        data: 'Unexpected Error Occurred',
      };
    }
  }


  // 

  //uploadFileDirect

  // async add(dto: PatientPersonalDetailsDto, user: AuthUser): Promise<any> {
  //   try {
  //        const { lookoutId, lookoutAttribute } = this.resolveScope(user);
  //     console.log(lookoutId, lookoutAttribute,"lookoutId, lookoutAttribute");

  //   let patient = await this.patientDetails.findOneBy({
  //     patientId: dto.patientId,
  //     [lookoutAttribute]: lookoutId,
  //   });

  //   console.log(lookoutAttribute,"patient");

  //    let checkForConsultation = dto.sessionType !== SessionType.NEW_SESSION;

  //   if (!patient) {

  //        const organisationModelId = lookoutAttribute === 'organisationId' ? lookoutId : null;
  //     patient = await this.patientDetails.create(dto);
  //     if (!patient) throw new NotFoundException('Not enough details to add patient');
  //     checkForConsultation = false;
  //   }

  //   if (dto.patientType && patient.id!=null) {
  //     await this.patientDetails.update(patient.id, { patientType: dto.patientType });
  //   }

  //   const currentConsultation = await this.getTodayConsultation(patient.id,user.id);



  //   let consultationId: number | string;

  //   if (checkForConsultation) {
  //     if (!currentConsultation) {
  //       const position = await this.nextPosition(patient.id);
  //       let data={ patientId: patient?.id, sessionType: dto.sessionType, position:position };
  //       const created = await this.consultations.create(data);
  //       consultationId = created.id;
  //     } else {
  //       consultationId = currentConsultation.id;
  //       if (currentConsultation.latestSession && !currentConsultation.latestSession.transcription) {
  //         await this.deleteSessionById(currentConsultation.latestSession.id);
  //       }
  //     }
  //   } else {
  //     const position = await this.nextPosition(patient.id);
  //     let data = {	patientId:patient.id, type:dto.session_type, position:position};
  //     const created = await this.consultations.create(data);
  //     consultationId = created.id;
  //     if (currentConsultation?.latestSession && !currentConsultation.latestSession.transcription) {
  //       await this.deleteSessionById(currentConsultation.latestSession.id);
  //     }
  //   }

  //   return this.sessions.create({
  //     consultationModelId:consultationId,
  //     symptoms: dto.symptoms,
  //     sessionType: Number(dto.sessionType),
  //   });
  //   } catch (error) {
  //     throw error;
  //   }

  // }

  async fetchConversation(dto: any, loggedInUser: User) {
    try {
      let lookoutId: number;
      let lookoutAttribute: 'organisation_id' | 'created_by_id';

      if (loggedInUser.created_by && loggedInUser.created_by.isOrganisation()) {
        lookoutId = loggedInUser.created_by.id;
        lookoutAttribute = 'organisation_id';
      } else {
        lookoutId = loggedInUser.id;
        lookoutAttribute = 'created_by_id';
      }

      const patient = await this.patientDetails.findOne({
        where: {
          patient_id: dto.patientId,
          [lookoutAttribute]: lookoutId,
        },
        relations: ['consultations', 'consultations.sessions'],
        order: { id: 'DESC' },
      });

      if (!patient)
        return { message: 'Patient not found', status: 404 }

      return { ...patient, sessionType: dto.sessionType };
    } catch (error) {
      console.log(error)
      this.logger.error('fetchConversation failed', error.stack);
      throw error;
    }
  }

  async fetchPatientSessions(consultationId: number, loggedInUser: AuthUser): Promise<PatientSession[]> {
    try {
      const sessions = await this.sessions.find({
        where: { consultation_model_id: consultationId, created_by_id: Number(loggedInUser.id) },
        relations: ['transcriptions', 'created_by', 'patient'],
        order: { createdAt: 'DESC' },
      });
      return sessions as PatientSession[];
      console.log(sessions, "sessions")
    } catch (error) {
      this.logger.error('fetchPatientSessions failed', error.stack);
      throw error;
    }
  }

  async addSeparatePatient(request: any, loggedInUser: AuthUser) {
    try {
      const newPatient = this.patientDetails.create({
        ...request,
        organisation_id: loggedInUser.created_by?.id,
        created_by_id: loggedInUser.id,
      });

      const saved = await this.patientDetails.save(newPatient);

      const fcmToken = await this.userRepo.findOne({ select: ['fcm_token'] as any, where: { id: Number(loggedInUser.id) } });

      return {
        ...saved,
        fcmToken: (fcmToken?.fcm_token as string | null) || null,
      };
    } catch (error) {
      this.logger.error('addSeparatePatient failed', error.stack);
      throw error;
    }
  }

  async patientSeparateConsultation(dto: SeparateConsultationDto, user: AuthUser): Promise<any> {
    try {
      const { lookoutId, lookoutAttribute } = this.resolveScope(user);
      console.log(lookoutAttribute, "lookoutId,lookoutAttribute");


      const patient = await this.patientDetails.findOne({
        where: {
          uuid: dto.uuid,
          [lookoutAttribute]: lookoutId,
        },
        order: { id: 'DESC' },
      });

      if (!patient) {
        return { status: 404, message: 'Patient not found' }
      }
      return { status: 200, data: patient }
    } catch (error) {
      this.logger.error('patientSeparateConsultation failed', error.stack);
      throw error;
    }

  }

  async fetchPatientById(id: number | string): Promise<any> {
    try {
      const data = await this.patientDetails.findOne({ where: { id: Number(id) } });
      return {status:200,data:data};
    } catch (error) {
      this.logger.error('fetchPatientById failed', error.stack);
      throw error;
    }
  }

  async updatePatientById(all: UpdatePatientDto): Promise<any> {
    try {
    
      let checkPatientExists = await this.patientDetails.findOne({ where: { id: Number(all.id) } });
      if (!checkPatientExists){
        return {status:404,message:'Patient not found'}
      }

      const data = await this.patientDetails.update(Number(all.id),all as any);
      if (!data) return {status:500,message:'Unable to update patient'};
      return {status:200,data:data};
    } catch (error) {
      this.logger.error('updatePatientById failed', error.stack);
      throw error;
    }
  }

  async removePatient(validated: RemovePatientDto): Promise<void> {
    try {
      const data = await this.patientDetails.delete(validated.id);
      if (!data) throw new InternalServerErrorException('Unable to remove patient');
      // TODO: Add Firebase notification service if needed
      // await this.firebaseNotificationService.sendNotification(data as Record<string, any>, {}, 'deletePatient');
    } catch (error) {
      this.logger.error('removePatient failed', error.stack);
      throw error;
    }
  }

  async createPastMedicalHistory(validated: PastMedicalHistoryDto): Promise<any> {
    try {
      // TODO: Add adminSettingService if needed
      // const setting = await this.adminSettingService.show('create_medical_history' as any);
      const setting: any = null;
      if (!setting || (setting as any)?.data?.value !== '1') 
        return {status:403,message:'Medical history creation is disabled'};
      const ok = await this.patientDetails.create(validated);
      if (!ok) return {status:500,message:'Unable to create patient history'};
      return {status:200,message:'Patient history created successfully'};
    } catch (error) {
      this.logger.error('createPastMedicalHistory failed', error.stack);
      throw error;
    }
  }

  private resolveScope(user: AuthUser): { lookoutId: number | string; lookoutAttribute: 'organisation_id' | 'created_by_id' } {
    if (user?.created_by && user.created_by.isOrganisation()) {
      return { lookoutId: user.created_by.id, lookoutAttribute: 'organisation_id' };
    }
    return { lookoutId: user.id, lookoutAttribute: 'created_by_id' };
  }

  private scopeObject(attr: 'organisation_id' | 'created_by_id', id: number | string) {
    return attr === 'organisation_id' ? { organisation_id: id } : { created_by_id: id };
  }

  private async nextPosition(patientId: number): Promise<number> {
    const last = await this.consultations.findOne({ where: { patient_model_id: patientId }, order: { position: 'DESC' } });
    const lastPos = last?.position ?? 0;
    return lastPos + 1;
  }
  
  private searchableKeys(request: PatientSearchQueryDto) {
    return {
      searchKey: request.search_key,
      orderBy: request.order_by ?? 'id',
      order: request.order ?? 'desc',
      perPage: request.per_page ?? 9999999,
      createdById: request.created_by_id,
      currentPage: request.page ?? 1,
    };
  }

  private exclude<T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
    const clone = { ...obj } as any;
    for (const k of keys) delete clone[k];
    return clone;
  }

  async getTodayConsultation(patientId: number, authUserId: number | string) {
    // 1️⃣ Fetch the patient
    const patient = await this.patientDetails.findOne({ where: { id: patientId } });
    if (!patient) return false;

    // 2️⃣ Calculate start & end of today
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    // 3️⃣ Fetch consultation matching conditions
    let whereCondition = {
      patient_model_id: Number(patient.id),
      created_by_id: Number(authUserId),
      createdAt: Between(startOfToday, endOfToday)
    }
    const consultation = await this.consultations.findOne({
      where: whereCondition,
      order: { createdAt: 'DESC' }, // same as ->latest()
      relations: ['patientDetails'], // optional
    });
    console.log(consultation, "consultation")

    // 4️⃣ Return consultation or false
    return consultation || false;
  }

  async deleteSessionById(session_model_id: number): Promise<boolean> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 🔹 1. Get all patient files related to this session
      const files = await queryRunner.manager
        .createQueryBuilder()
        .select('patients_files.audio_file', 'audio_file')
        .from('patients_files', 'patients_files')
        .innerJoin('sessions', 'sessions', 'patients_files.session_model_id = sessions.id')
        .where('sessions.id = :id', { id: session_model_id })
        .getRawMany();

      // 🔹 2. Delete files from storage (filesystem)
      for (const file of files) {
        if (file.audio_file) {
          const audioFilePath = join(__dirname, '..', '..', 'storage', file.audio_file);
          await this.safeDelete(audioFilePath);

          const originalFilename = file.audio_file.replace('_converted.mp3', '_original.mp3');
          const originalFilePath = join(__dirname, '..', '..', 'storage', 'original', originalFilename);
          await this.safeDelete(originalFilePath);
        }
      }

      // 🔹 3. Delete related transcriptions
      await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from('transcriptions')
        .where('session_model_id = :id', { id: session_model_id })
        .execute();

      // 🔹 4. Delete related patient files
      await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from('patients_files')
        .where('session_model_id = :id', { id: session_model_id })
        .execute();

      // 🔹 5. Delete session
      await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from('sessions')
        .where('id = :id', { id: session_model_id })
        .execute();

      await queryRunner.commitTransaction();
      return true;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // Helper function to safely delete a file
  private async safeDelete(filePath: string) {
    try {
      await fs.promises.unlink(filePath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.error(`Error deleting file: ${filePath}`, err);
      }
    }
  }


  async fetchAllPatient(request: any, loggedInUser: User) {
    const { search_key, patient_type, time_filter, start_date, end_date, page = 1 } = request;

    // Base query with relations
    const query = this.patientDetails
      .createQueryBuilder('patient')
      .where('patient.created_by_id = :userId', { userId: loggedInUser.id })
      .orderBy('patient.createdAt', 'DESC');

    // 🔍 Handle search key (text or date)
    const searchKey = (search_key || '').trim();

    let newFormat: string | null = null;
    if (this.isValidDate(searchKey)) {
      const parsedDate = this.tryParseDate(searchKey);
      if (parsedDate) newFormat = parsedDate.toISOString().split('T')[0];
    }

    // 🧠 Dynamic Filtering
    if (searchKey && !patient_type) {
      const patientType = this.checkPatientType(searchKey);

      query.andWhere('patient.name LIKE :key', { key: `%${searchKey}%` })
        .orWhere('patient.patient_id LIKE :key', { key: `%${searchKey}%` });
    } else if (patient_type && !searchKey) {
      const patientType = this.checkPatientType(patient_type);
      query.andWhere('patient.patient_type = :type', { type: patientType });
    } else if (searchKey && patient_type) {
      const patientType = this.checkPatientType(patient_type || searchKey);
      query.andWhere('patient.patient_type = :type', { type: patientType });
      query.andWhere('patient.name LIKE :key', { key: `%${searchKey}%` })
        .orWhere('patient.patient_id LIKE :key', { key: `%${searchKey}%` });
    }

    // 🕒 Time-Based Filters
    if (time_filter) {
      const now = new Date();
      switch (time_filter) {
        case 'yesterday':
          const yesterday = new Date(now);
          yesterday.setDate(yesterday.getDate() - 1);
          query.andWhere('DATE(patient.created_at) = :yesterday', {
            yesterday: yesterday.toISOString().split('T')[0],
          });
          break;
        case 'last_week':
          const weekStart = new Date(now);
          weekStart.setDate(weekStart.getDate() - 7);
          const weekEnd = new Date(now);
          query.andWhere('patient.created_at BETWEEN :start AND :end', {
            start: weekStart,
            end: weekEnd,
          });
          break;
        case 'last_month':
          const monthStart = new Date(now);
          monthStart.setMonth(monthStart.getMonth() - 1);
          const monthEnd = new Date(now);
          query.andWhere('patient.created_at BETWEEN :start AND :end', {
            start: monthStart,
            end: monthEnd,
          });
          break;
        case 'custom':
          if (start_date && end_date) {
            query.andWhere('patient.created_at BETWEEN :start AND :end', {
              start: new Date(start_date),
              end: new Date(end_date),
            });
          }
          break;
      }
    }

    // 📄 Pagination
    const take = 12;
    const skip = (page - 1) * take;

    try {
      const [data, total] = await query.take(take).skip(skip).getManyAndCount();

      return {
        data,
        pagination: {
          total,
          perPage: take,
          currentPage: Number(page),
          totalPages: Math.ceil(total / take),
        },
      };
    } catch (error) {
      this.logger.error('fetchAllPatient failed', error.stack);
      throw error;
    }
  }

  // Helper to detect valid date strings
  private isValidDate(value: string): boolean {
    return /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(value);
  }

  // Helper to parse multiple date formats
  private tryParseDate(value: string): Date | null {
    // Use native Date parsing and validate result. If invalid, return null.
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  // Example placeholder for patient type logic
  private checkPatientType(value: string): string {
    // Your logic here: for example, map "inpatient"/"outpatient"
    if (['ip', 'inpatient'].includes(value.toLowerCase())) return 'inpatient';
    if (['op', 'outpatient'].includes(value.toLowerCase())) return 'outpatient';
    return value;
  }


  async fetchPatient(request: PatientSearchQueryDto, loggedInUser: User) {
    let lookoutId: number;
    let lookoutAttribute: 'organisation_id' | 'created_by_id';

    // Determine the lookup attribute based on organisation or individual
    if (loggedInUser.created_by && loggedInUser.created_by.isOrganisation()) {
      lookoutId = loggedInUser.created_by.id;
      lookoutAttribute = 'organisation_id';
    } else {
      lookoutId = loggedInUser.id;
      lookoutAttribute = 'created_by_id';
    }

    const key = request.search_key || null;
    const perPage = request.per_page ? Number(request.per_page) : 200;
    const currentPage = request.page ? Number(request.page) : 1;

    // Build base query
    const query = this.patientDetails
      .createQueryBuilder('patient')
      .where(`patient.${lookoutAttribute} = :lookoutId`, { lookoutId })
      .orderBy('patient.createdAt', 'DESC');

    // If searchKey exists, add filters for name or patient_id
    if (key && key.trim() !== '') {
      query.andWhere(
        '(patient.name LIKE :key OR patient.patient_id LIKE :key)',
        { key: `%${key}%` },
      );
    }

    // Pagination
    query.skip((currentPage - 1) * perPage).take(perPage);

    // Execute query
    try {
      const [data, total] = await query.getManyAndCount();

      return {
        data,
        pagination: {
          total,
          perPage,
          currentPage,
          totalPages: Math.ceil(total / perPage),
        },
      };
    } catch (error) {
      this.logger.error('fetchPatient failed', error.stack);
      throw error;
    }
  }

  async directSaveTranscriptData(dto: any, userId: number): Promise<boolean> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let consultationModelID: number | null = null;
      let sessionModelId: number | null = null;
      let sessionModel: PatientSession | null = null;
      let user = await this.userRepo.findOne({ where: { id: userId } });
      // --- Laravel: if (!$request->filled('last_consultation_id')) ---
      if (!dto.last_consultation_id) {
        // Replace this stub with your own logic
        let consultationData = await this.patientSeprateConsultation({ uuid: dto.uuid, session_type: dto.session_type, symptoms: dto.symptoms, }, user);


        consultationModelID = consultationData.consultation_model_id;
        sessionModelId = consultationData.session_model_id;
      } else {
        consultationModelID = dto.last_consultation_id ?? null;
        sessionModelId = dto.session_model_id ?? null;
      }

      console.log(consultationModelID, "consultationModelID ------------------->>>>>>>>>>>");

      if (consultationModelID && dto.is_starting_new_transcription_session) {
        sessionModel = this.sessions.create({
          consultation_model_id: consultationModelID,
          session_type: String(dto.session_type),
          symptoms: dto.symptoms,
          created_by_id: Number(userId),
          session_id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          session_state: 0,
        });
        sessionModel = await queryRunner.manager.save(sessionModel);
      }




      let file: PatientFiles | null = null;

      if (dto.is_starting_new_transcription_session) {
        file = this.filesRepo.create();
      } else {
        file = await this.filesRepo.findOne({
          where: { session_model_id: Number(sessionModelId) },
        });
        if (!file) file = this.filesRepo.create();
      }




      // // --- Laravel: get patient_model_id from Consultation ---
      const patientRecord = await this.consultations.findOne({
        where: { id: Number(consultationModelID) },
        select: ['patient_model_id'],
      });


      const sessionId: number | undefined = sessionModel ? sessionModel.id : undefined;


      if (!file) {
        file = this.filesRepo.create();
      }
      (file as any).audio_file = undefined;
      (file as any).session_model_id =
        dto.is_starting_new_transcription_session == 1
          ? (sessionId ?? undefined)
          : (sessionModelId ?? undefined);
      (file as any).base_path = undefined;
      (file as any).disk = undefined;
      (file as any).size = undefined;
      (file as any).patient_id = patientRecord?.patient_model_id ?? undefined;
      file.created_by_id = String(userId);
      file.state_id = PatientFileState.TRANSCRIPT_IN_PROGRESS;
      (file as any).task_id = dto.task_id != null ? String(dto.task_id) : undefined;

      await queryRunner.manager.save(file);

      // // --- Laravel: new Transcription() ---
      const transcription = this.transcriptionRepo.create({
        session_model_id: file.session_model_id ?? undefined,
        patient_file_id: file.id,
        patient_model_id: patientRecord?.patient_model_id != null ? String(patientRecord.patient_model_id) : (undefined as any),
        language_code: dto.language_code ?? 'en',
        conversation_type: dto.conversation_type,
        state_id: TranscriptionProgressStatus.PATIENT_ADD,
        created_by_id: userId,
      });
      await queryRunner.manager.save(transcription);

      await queryRunner.commitTransaction();

      this.logger.log('Transcript post-processing completed successfully', {
        file_id: file.id,
        transcription_id: transcription.id,
        user_id: userId,
      });

      return true;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error('Transcript post-processing failed', {
        error: error.message,
        file: error.fileName,
        line: error.lineNumber,
        user_id: userId,
        dto,
      });

      throw error;
    } finally {
      await queryRunner.release();
    }
  }


  async patientSeprateConsultation(dto: any, user: any): Promise<any> {
    try {
      // --- Determine organisation context (like Laravel's createdBy + isOrganisation check)
      let lookoutId: number;
      let lookoutAttribute: 'organisation_id' | 'created_by_id';

      if (user.created_by && user.created_by.isOrganisation()) {
        lookoutId = user.created_by.id;
        lookoutAttribute = 'organisation_id';
      } else {
        lookoutId = user.id;
        lookoutAttribute = 'created_by_id';
      }

      // --- Find Patient by UUID and ownership ---
      const patientModel = await this.patientDetails.findOne({
        where: {
          uuid: dto.uuid,
          [lookoutAttribute]: lookoutId,
        },
        order: { id: 'DESC' },
      });

      if (!patientModel) {
        throw new NotFoundException('Patient id does not exist');
      }

      // --- Check if consultation should be reused or new ---
      const isExistingConsultation = dto.session_type !== SessionType.NEW_SESSION;



      let consultationModelID: number | null = null;

      if (isExistingConsultation) {
        // Check for today's consultation
        const currentConsultationModel = await this.consultations.findOne({
          where: {
            patient_model_id: patientModel.id,
            createdAt: Raw(alias => `DATE(${alias}) = CURDATE()`),
          },
          relations: ['sessions', 'sessions.transcriptions'],
          order: { createdAt: 'DESC' },
        });


        if (!currentConsultationModel) {
          const position = await this.nextPosition(Number(patientModel.id));

          const newConsultation = this.consultations.create({
            patient_model_id: Number(patientModel.id),
            position: position,
            created_by_id: Number(user.id),
          });
          const savedConsultation = await this.consultations.save(newConsultation);
          consultationModelID = savedConsultation.id;
        } else {
          consultationModelID = currentConsultationModel.id;

          // Delete latest session if it has no transcriptions
          const sessions = currentConsultationModel.sessions ?? [];
          const latest = sessions
            .slice()
            .sort((a: any, b: any) => {
              const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
              const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
              return bt - at;
            })[0];

          if (latest && (!latest.transcriptions || latest.transcriptions.length === 0)) {
            await this.sessions.remove(latest);
          }
        }
      } else {
        // New consultation session
        const position = await this.nextPosition(Number(patientModel.id));

        const newConsultation = this.consultations.create({
          patient_model_id: Number(patientModel.id),
          position: position,
          created_by_id: Number(user.id),
        });
        const savedConsultation = await this.consultations.save(newConsultation);
        consultationModelID = savedConsultation.id;
      }

      // --- Always create new session ---
      const newSession = this.sessions.create({
        consultation_model_id: Number(consultationModelID),
        symptoms: dto.symptoms ?? null,
        session_type: String(dto.session_type),
        created_by_id: Number(user.id),
        session_id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        session_state: 0,
      });
      const sessionModel = await this.sessions.save(newSession);

      return {
        consultation_model_id: sessionModel.consultation_model_id,
        session_model_id: sessionModel.id,
      };
    } catch (error) {
      this.logger.error('Error in patientSeprateConsultation', {
        error: error.message,
        stack: error.stack,
        dto,
      });
      throw error;
    }
  }


  // 🔹 Mimic convertFile logic — customize as per your app’s logic
  private async convertFile(file: Express.Multer.File) {
    const allowedExts = ['.mp3', '.wav', '.m4a'];
    const fileExt = file.originalname.split('.').pop()?.toLowerCase();

    if (!allowedExts.includes(`.${fileExt}`)) {
      await fs.promises.unlink(join(process.cwd(), file.path)); // delete uploaded invalid file
      return null;
    }

    return {
      file_name: file.filename,
      base_path: 'uploads/audio',
      disk: 'local',
      size: file.size,
    };
  }


  async processTranscript(transcript: any, language: string, transcriptionEntity: any) {
    try {

      // ✅ Check for successful response
      if (transcript?.status_code === HttpStatus.OK) {

        const responseJson = transcript.transcription;
        const fetchedTextOnly = await transcript.transcription.map((item: any) => item.data.map((item: any) => item.text)).join('');



        const detectedLang = responseJson.language_code ?? null;

        console.log(detectedLang, "detectedLang text ________________________------------------->>>>>>> ")
        const citations = responseJson.citation;

        console.log(citations, "citations text ________________________------------------->>>>>>> ")

        let textArray: any[] = [];
        let isAutoDetected = false;

        // ✅ If the detected language is not English → translate
        if (detectedLang && !['english', 'en', 'en-US'].includes(detectedLang)) {
          const translatedText = await this.translateUploadedFile(responseJson.text);

          if (translatedText.status_code === HttpStatus.OK) {
            const responseTranslated = JSON.parse(translatedText.response || '{}');
            const translatedResponse = responseJson.text;
            const newText = responseTranslated?.choices?.[0]?.message?.content || responseJson.text;

            if (newText) {
              transcriptionEntity.translated_transcript = translatedResponse;
            }

            const getTranslatedCitation = await this.translateCitations(JSON.stringify(textArray), 'en');
            if (getTranslatedCitation) {
              transcriptionEntity.translated_citations = JSON.stringify(textArray);
              textArray = JSON.parse(getTranslatedCitation);
            }
            isAutoDetected = true;
          }
        }

        // ✅ If requested language is not English → translate
        if (language !== 'en') {
          if (responseJson.text.length > 4500) {
            const chunks = this.splitTranscript(responseJson.text);
            let translatedText = '';
            const separator = '||UNIQUE_SEPARATOR||';

            for (const chunk of await chunks) {
              const translatedChunk = await this.getTranslatedResponse(chunk, language);
              translatedText += translatedChunk?.data ? translatedChunk.data + separator : '';
            }

            translatedText = translatedText.replace(new RegExp(separator, 'g'), '');
            transcriptionEntity.translated_transcript = translatedText;
          } else {
            const translatedResponse = await this.getTranslatedResponse(responseJson.text, language);

            if (
              translatedResponse &&
              translatedResponse.status === HttpStatus.OK &&
              translatedResponse.data
            ) {
              transcriptionEntity.translated_transcript = translatedResponse.data;
            }
          }

          // ✅ Translate citations in chunks of 8
          const chunkedArray = this.chunkArray(citations, 8);
          const getTranslatedCitation: any[] = [];
          let initialKey = 0;

          for (const chunk of chunkedArray) {
            try {
              if (language) {
                const texts = chunk.map((item: any) => item.text);
                const separator = '4125478';
                const converted = texts.join(separator);

                const translatedString = await this.getTranslatedResponse(converted, language);
                const stringArray = translatedString?.data?.split(separator) || [];

                chunk.forEach((item: any, key: any) => {
                  getTranslatedCitation.push({
                    start: item.start,
                    text: stringArray[key],
                  });
                  initialKey++;
                });
              }
            } catch (error) {
              this.logger.error(`Error translating citation chunk: ${error.message}`);
            }
          }

          const citationJson = JSON.stringify(getTranslatedCitation, null, 2);
          if (citationJson) {
            transcriptionEntity.translated_citations = citationJson;
          }
        }

        return transcriptionEntity;
      }
    } catch (error) {
      this.logger.error(`Error processing transcript: ${error.message}`);
      throw error;
    }
  }


  async splitTranscript(transcript: string, maxChunkSize = 2000): Promise<string[]> {
    if (!transcript || transcript.trim() === '') return [];

    // Split sentences by punctuation followed by space + capital letter
    const sentences = transcript.split(/([.!?])\s+(?=[A-Z])/);

    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (trimmedSentence.length === 0) continue;

      if (currentChunk.length + trimmedSentence.length > maxChunkSize) {
        chunks.push(currentChunk.trim());
        currentChunk = trimmedSentence;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + trimmedSentence;
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }


  async translateUploadedFile(inputText: string): Promise<{ status_code: number; response: any }> {
    const apiKey = process.env.TRANSCRIPT_API_KEY; // or use ConfigService
    const apiUrl = 'https://api.openai.com/v1/chat/completions';

    this.logger.log({ inputText });

    try {
      const payload = {
        model: 'gpt-4o-mini',
        temperature: 0.01,
        messages: [
          {
            role: 'user',
            content: inputText,
          },
          {
            role: 'user',
            content:
              "You are a professional translator and you will be given a body of text. Your job is to translate the text into English. You shall translate all text provided. Respond only with the translated English as plain text. Exclude any response that isn’t the direct translation. IMPORTANT: ONLY RETURN TRANSLATED TEXT AND NOTHING ELSE.",
          },
        ],
      };

      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      };

      const response: any = await firstValueFrom(this.httpService.post(apiUrl, payload, { headers }));

      return {
        status_code: HttpStatus.OK,
        response: response.data,
      };
    } catch (error) {
      this.logger.error(`Error translating uploaded file: ${error.message}`);
      throw error;
    }
  }


  private chunkArray<T>(arr: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size));
    }
    return chunks;
  }

  async getTranslatedResponse(
    text: string,
    targetLanguage = 'en',
  ): Promise<{ status: number; data: string | null }> {
    const apiUrl = 'https://translation.googleapis.com/language/translate/v2';
    const key = process.env.TRANSLATION_KEY; // equivalent of config('customkeys.translation_key')

    try {
      const response: any = await firstValueFrom(
        this.httpService.post(apiUrl, null, {
          params: {
            key,
            q: text,
            target: targetLanguage,
          },
        }),
      );

      const translatedText =
        response.data?.data?.translations?.[0]?.translatedText || null;

      return {
        status: HttpStatus.OK,
        data: translatedText,
      };
    } catch (error) {
      this.logger.error(
        `Translation failed: ${error.message}`,
        error.stack,
      );
      return {
        status: HttpStatus.BAD_REQUEST,
        data: 'Unexpected Error Occurred',
      };
    }
  }


  async fetchAllPatientsMobile(request: PatientSearchQueryDto, loggedInUser: User) {
    const { search_key, patient_type } = request;

    // Base query with relations
    const query = this.patientDetails
      .createQueryBuilder('patient_personal_details')
      .where('patient_personal_details.created_by_id = :userId', { userId: loggedInUser.id })
      .orderBy('patient_personal_details.createdAt', 'DESC');

    // Normalize and trim search key
    const searchKey = (search_key || '').trim();

    // 🔁 Map searchKey → patient_type (like Laravel’s $mapping)
    const patientType = this.checkPatientType(searchKey);

    // 🧩 CASE 1 — searchKey only
    if (searchKey && !patient_type) {
      query.andWhere('patient_personal_details.name LIKE :key', { key: `%${searchKey}%` })
        .orWhere('patient_personal_details.patient_type = :type', { type: patientType })
        .orWhere('patient_personal_details.patient_id LIKE :key', { key: `%${searchKey}%` });
    }

    // 🧩 CASE 2 — patient_type only
    if (patient_type && !searchKey) {
      const patientType = this.checkPatientType(patient_type);
      if (patientType) {
        query.andWhere('patient_personal_details.patient_type = :type', { type: patientType });
      }
    }

    // 🧩 CASE 3 — both searchKey & patient_type
    if (searchKey && patient_type) {
      const patientType = this.checkPatientType(patient_type);
      query.andWhere('patient_personal_details.patient_type = :type', { type: patientType });

      query.andWhere('patient_personal_details.name LIKE :key', { key: `%${searchKey}%` })
        .orWhere('patient_personal_details.patient_id LIKE :key', { key: `%${searchKey}%` });
    }

    try {
      return query.getMany();
    } catch (error) {
      this.logger.error('fetchAllPatientsMobile failed', error.stack);
      throw error;
    }
  }


  /**
   * Translate citation objects (array of `{ text, start }`) to the target language.
   */
  async translateCitations(
    text: string,
    language: string,
    chunkSize = 3,
  ): Promise<string | false> {
    try {
      if (language && language.trim() !== '') {
        const data = JSON.parse(text); // Decode JSON string
        const texts = data.map((item: any) => item.text);

        // Break text array into chunks
        const chunks = this.chunkArray(texts, chunkSize);
        const translatedTexts: string[] = [];

        for (const chunk of chunks) {
          const separator = '||UNIQUE_SEPARATOR||';
          const converted = chunk.join(separator);
          const response = await this.getTranslatedResponse(converted, language);

          if (response?.data) {
            const parts = response.data.split(separator);
            translatedTexts.push(...parts);
          }
        }

        // Reassign translated texts back to original objects
        data.forEach((item: any, index: number) => {
          item.text = translatedTexts[index] || item.text;
        });

        return JSON.stringify(data, null, 2); // Pretty JSON output
      }
    } catch (error) {
      this.logger.error(`translateCitations error: ${error.message}`);
      return false;
    }

    return false;
  }


  async patientActivityMobile(request: any, loggedInUserId: AuthUser) {
    const searchKey = (request.search_key || '').trim();
    const status = request.status || null;
    const orderBy = request.order_by || 'id';
    const order = (request.order || 'ASC').toUpperCase() as 'ASC' | 'DESC';
    const page = parseInt(request.page, 10) || 1;
    const perPage = parseInt(request.per_page, 10) || 10;

    // Mapping for patient_type
    const mapping: Record<string, string> = {
      'out-patient': 'OUT_PATIENT',
      'in-patient': 'IN_PATIENT',
      'out patient': 'OUT_PATIENT',
      'in patient': 'IN_PATIENT',
      out: 'OUT_PATIENT',
      in: 'IN_PATIENT',
      'Out Patient': 'OUT_PATIENT',
      'In Patient': 'IN_PATIENT',
    };

    const patientType = mapping[searchKey] || null;

    // Base query
    const query = this.transcriptionRepo
      .createQueryBuilder('transcriptions')
      .leftJoinAndSelect('transcriptions.session', 'session')
      .leftJoinAndSelect('session.consultation', 'consultation')
      .leftJoinAndSelect('consultation.patient_model', 'patient')
      .where('transcriptions.created_by_id = :loggedInUserId', { loggedInUserId })
      .andWhere('transcriptions.state_id = :stateId', { stateId: 2 });
  
    // Filter logic
    if (searchKey && !status) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('patient_personal_details.patient_id LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.name LIKE :key', { key: `%${searchKey}%` })
            .orWhere('CAST(patient_personal_details.age AS CHAR) LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.gender LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.blood LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.height LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.weight LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.location LIKE :key', { key: `%${searchKey}%` });

          if (patientType) {
            qb.orWhere('patient_personal_details.patient_type = :patientType', { patientType });
          }
        }),
      );
    } else if (status && !searchKey) {
      query.andWhere('transcriptions.state_id = :status', { status });
    } else if (searchKey && status) {
      query.andWhere('transcriptions.state_id = :status', { status });
      query.andWhere( 
        new Brackets((qb) => {
          qb.where('patient_personal_details.name LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.patient_id LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.height LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.weight LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.age LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.gender LIKE :key', { key: `%${searchKey}%` })
            .orWhere('patient_personal_details.location LIKE :key', { key: `%${searchKey}%` });

          if (patientType) {
            qb.orWhere('patient_personal_details.patient_type = :patientType', { patientType });
          }
        }),
      );
    }

    // Ordering
    query.orderBy(`transcriptions.${orderBy}`, order);

    // Pagination
    query.skip((page - 1) * perPage).take(perPage);

    // Execute query
    try {
      const [data, total] = await query.getManyAndCount();

      return {
        data,
        pagination: {
          total,
          currentPage: page,
          perPage,
          totalPages: Math.ceil(total / perPage),
        },
      };
    } catch (error) {
      this.logger.error('patientActivityMobile failed', error.stack);
      throw error;
    }
  }


  // async asCustomJson(transcriptionId?: number) {
  //   const t = this.transcriptionRepo;

  //   const template = t.prompt_id ? await this.templatesRepo.findOne({ where: { id: t.prompt_id } }) : null;

  //   const file = t.file;
  //   const session = t.session;
  //   const createdBy = t.createdBy;

  //   return {
  //     id: t.id,
  //     patient_name: session?.patientDetail?.full_name ?? null,
  //     patient_id: session?.patientDetail?.patient_id ?? null,
  //     type_id: Number(t.type_id),
  //     prompt_id: Number(t.prompt_id),
  //     prompt: template?.name ?? null,
  //     file_url: file?.audio_file
  //       ? `${process.env.APP_URL}/api/v1/audio-file/${file.audio_file}`
  //       : null,
  //     report_url: t.id
  //       ? `${process.env.APP_URL}/api/v1/download-pdf/${t.id}`
  //       : null,
  //     session_type: session?.session_type ? Number(session.session_type) : null,
  //     session_id: session?.session_id ?? null,
  //     conversation_type: t.conversation_type,
  //     selected_language: t.language_code ?? null,
  //     state_id: t.state_id,
  //     count: t.count,
  //     created_by_id: t.created_by_id,
  //     created_by: createdBy ? createdBy.toJsonWithMetadata?.() ?? '' : '',
  //     summary: t.translated_summary?.length ? t.translated_summary : t.summary,

  //     citation: t.citation_segments,
  //     mcd_codes: t.mcd_codes,
  //     progress_status: t.progress_status,

  //     last_consultation_id: session?.consultation_model_id
  //       ? Number(session.consultation_model_id)
  //       : null,

  //     conversation_type_id: t.conversation_type,

  //     transcript:
  //       t.language_code === 'en'
  //         ? t.transcription ?? null
  //         : t.translated_transcript ?? t.transcription,

  //     citation_response:
  //       t.language_code === 'en'
  //         ? t.citation_segments ?? null
  //         : t.translated_citations ?? t.citation_segments,

  //     optimized_transcript:
  //       t.language_code === 'en'
  //         ? t.optimized_transcript ?? null
  //         : t.translated_optimized_transcript ?? t.optimized_transcript,

  //     optimized_response_json: t.optimized_response_json
  //       ? JSON.stringify(t.optimized_response_json)
  //       : null,

  //     translated_optimized_transcript: t.translated_optimized_transcript,

  //     consultations: session?.getConsultation
  //       ? {
  //         id: session.getConsultation.id ?? null,
  //         title: `Consultation ${session.getConsultation.position ?? ''
  //           }`.trim(),
  //         created_at: session.getConsultation.created_at
  //           ? TimeZoneHelper.convertToUserTimezone(
  //             session.getConsultation.created_at,
  //           )
  //           : null,
  //         sessions: session.getConsultation.sessions
  //           ? session.getConsultation.sessions
  //             .map((s) => ({
  //               id: s.id,
  //               session_id: s.session_id ?? null,
  //               created_at: s.created_at
  //                 ? new Date(s.created_at).toISOString().slice(0, 19).replace('T', ' ')
  //                 : null,
  //               is_summary_generated: !!s.transcription?.summary,
  //               transcription_id: s.transcription?.id ?? null,
  //               file_url_old: s.file?.audio_file
  //                 ? `${process.env.APP_URL}/api/v1/audio-file/${s.file.audio_file}`
  //                 : null,
  //               file_url: s.file
  //                 ? `${process.env.APP_URL}/api/v1/audio-file/${s.file.audio_file
  //                 }`
  //                 : null,
  //             }))
  //             .filter(Boolean)
  //           : [],
  //       }
  //       : null,

  //     created_at: t.created_at
  //       ? TimeZoneHelper.convertToUserTimezone(t.created_at)
  //       : null,
  //     updated_at: t.updated_at
  //       ? TimeZoneHelper.convertToUserTimezone(t.updated_at)
  //       : null,
  //     deleted_at: t.deleted_at
  //       ? TimeZoneHelper.convertToUserTimezone(t.deleted_at)
  //       : null,
  //   };
  // }

  // async getFormattedTranscription(id: number) {
  //   const transcription = await this.transcriptionRepo.findOne({
  //     where: { id },
  //     relations: [
  //       'file',
  //       'session',
  //       'session.patientDetail',
  //       'createdBy',
  //       'session.getConsultation',
  //       'session.getConsultation.sessions',
  //       'session.getConsultation.sessions.file',
  //       'session.getConsultation.sessions.transcription',
  //     ],
  //   });

  //   if (!transcription) throw new NotFoundException('Transcription not found');

  //   const transformer = new TranscriptionTransformer(
  //     transcription,
  //     this.templatesRepo,
  //   );

  //   return transformer.asCustomJson();
  // }

}
function addDays(now: Date, arg1: number) {
  throw new Error('Function not implemented.');
}

// PastMedicalHistoryDto is already exported as interface above

