import { Controller, Post, Get, Put, Delete, Body, Param, Query, Req, UseGuards, UseInterceptors, UploadedFile, BadRequestException, NotFoundException, InternalServerErrorException, Res } from '@nestjs/common';
import { PatientService, AuthUser, PastMedicalHistoryDto } from './patient.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody, ApiQuery } from '@nestjs/swagger';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from 'src/entities/user.entity';
import { AnyFilesInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import {
  AddPatientDto,
  GenerateTranscriptDirectDto,
  UploadFileDirectDto,
  UpdatePatientDto,
  GetPatientsQueryDto,
  GetFileDataUsingTaskIdDto,
  PatientSearchQueryDto,
  PatientPersonalDetailsDto,
  CreatePatientDto,
  SeparateConsultationDto,
  RemovePatientDto,
} from './dto/patient.dto';





@ApiTags('Patient Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('api/patient')
export class PatientController {
  constructor(private readonly patientService: PatientService) { }



  @Post("add-patient/separate")
  @ApiOperation({ summary: 'Create a patient session (add patient if needed)' })
  @ApiResponse({ status: 201, description: 'Patient session created' })
  @ApiResponse({ status: 404, description: 'Not enough details to add patient' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async add(
    @Body() dto: AddPatientDto,
    @Req() req: any) {
    const user = req?.user;

    return this.patientService.createPatient(dto, user);
  }

  //
  @Post("generate-transcript-direct")
  @ApiOperation({ summary: 'generate transcript direct' })
  @ApiResponse({ status: 201, description: 'generate transcript direct' })
  @ApiResponse({ status: 404, description: 'Not enough details to generate transcript' })
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @UseInterceptors(AnyFilesInterceptor())
  async generateTranscriptDirect(
    @Body() dto: GenerateTranscriptDirectDto,
    @Req() req: any) {
    const user = req?.user;

    let data = await this.patientService.generateTranscriptDirect(dto, user);
    return data;
  }

  @Post("upload-file-direct")
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadFileDirectDto })
  @ApiResponse({ status: 200, description: 'Patient file updated successfully' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('audio_file', {
      storage: diskStorage({
        destination: './uploads/audio',
        filename: (req, file, callback) => {
          const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          const ext = extname(file.originalname);
          callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
    }),
  )
  async upoadFileDirect(
    @Body() body: UploadFileDirectDto,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any) {
    const user = req?.user;

    if (!file) {
      throw new BadRequestException('audio_file is required');
    }
    return this.patientService.uploadFileDirect(String(body.task_id), file);
  }


  @Post("transcriptions")
  @ApiOperation({ summary: 'get file data using task id' })
  @ApiResponse({ status: 201, description: 'get file data using task id' })
  @ApiResponse({ status: 404, description: 'Not enough details to get file data using task id' })

  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()

  async getFileDataUsingTaskId(
    @Body() dto: GetFileDataUsingTaskIdDto, @Res() res: Response) {
    try {
      // Step 1: Call service method
      const data:any = await this.patientService.getFileDataUsingTaskId(dto,res);
     
      // // Step 2: Handle not found
      if (!data) {
        throw new NotFoundException('No record found');
      }

       return data;

      // Step 3: Handle custom status (like Laravel did)
      // if (data.status && data.status !== 200) {
      //   throw new BadRequestException({
      //     message: data.message || 'Unexpected error',
      //     status: data.status,
      //   });
      // }

      // Step 4: Return success
      return {
        status: 200,
        message: 'File data fetched successfully',
        data,
      };
    } catch (error) {
      console.error('Error fetching file data:', error);

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Unexpected error occurred');
    }
  }




  // Mirrors add()
  // @Post("add")
  // @ApiOperation({ summary: 'Create a patient session (add patient if needed)' })
  // @ApiResponse({ status: 201, description: 'Patient session created' })
  // @ApiResponse({ status: 404, description: 'Not enough details to add patient' })
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @ApiBearerAuth()
  // async add(
  //   @Body() dto: PatientPersonalDetailsDto, 
  //   @Req() req: any) {
  //   const user = req?.user;

  //   return this.patientService.add(dto, user);
  // }

  //Mirrors fetchConversation()
  @Post('conversation')
  @ApiOperation({ summary: 'Fetch patient conversation' })
  @ApiResponse({ status: 200, description: 'Conversation fetched' })
  async fetchConversation(@Body() dto: PatientPersonalDetailsDto, @Req() req: any) {
    const user = req?.user; 
    return this.patientService.fetchConversation(dto, user);
  }

  // Mirrors fetchPatient()
  @Get('search')
  @ApiOperation({ summary: 'Search patients' })
  @ApiResponse({ status: 200, description: 'Patients fetched' })
  @ApiResponse({ status: 404, description: 'No record found' })
  async fetchPatient(@Query() query: PatientSearchQueryDto, @Req() req: any) {
    const user = req?.user;
    return this.patientService.fetchPatient(query, user as User);
  }



  // Mirrors fetchPatientSessions()
  @Post('sessions')
  @ApiOperation({ summary: 'Fetch patient sessions' })
  @ApiResponse({ status: 200, description: 'Patient sessions fetched' })
  @ApiResponse({ status: 404, description: 'No record found' })
  async fetchPatientSessions(@Body() body: any, @Req() req: any) {
    const user = req?.user;
    return this.patientService.fetchPatientSessions(body, user as AuthUser);
  }

  // Mirrors fetchAllPatient()
  @Get()
  @ApiOperation({ summary: 'Fetch all patients' })
  @ApiResponse({ status: 200, description: 'Patients fetched' })
  async fetchAllPatient(@Query() query: any, @Req() req: any) {
    const user = req?.user;
    return this.patientService.fetchAllPatient(query, user as User);
  }

  // Mirrors fetchAllPatientMobile()
  @Get('mobile')
  @ApiOperation({ summary: 'Fetch all patients (mobile)' })
  @ApiResponse({ status: 200, description: 'Patients fetched' })
  async fetchAllPatientsMobile(@Query() query: PatientSearchQueryDto, @Req() req: any) {
    const user = req?.user;
    return this.patientService.fetchAllPatientsMobile(query, user as User);
  }

  // Mirrors patientActivityMobile()
  @Get('activity/mobile')
  @ApiOperation({ summary: 'Fetch patient activity (mobile)' })
  @ApiResponse({ status: 200, description: 'Activity fetched' })
  async patientActivityMobile(@Query() query: PatientSearchQueryDto, @Req() req: any) {
    const user = req?.user;
    return this.patientService.patientActivityMobile(query, user as AuthUser);
  }
  // Mirrors addSeparatePatient() 
  @Post('separate')
  @ApiOperation({ summary: 'Add a patient separately' })
  @ApiResponse({ status: 201, description: 'Patient added' })
  @ApiResponse({ status: 500, description: 'Unable to add patient details' })
  async addSeparatePatient(@Body() body: CreatePatientDto, @Req() req: any) {
    const user = req?.user;
    return this.patientService.addSeparatePatient(body, user as AuthUser);
  }

  // Mirrors patientSeprateConsultation()
  @Post('separate-consultation')
  @ApiOperation({ summary: 'Create a separate consultation for a patient' })
  @ApiResponse({ status: 201, description: 'Consultation created and session started' })
  @ApiResponse({ status: 404, description: 'Patient id does not exist' })
  async patientSeparateConsultation(
    @Body() body: SeparateConsultationDto,
    @Req() req: any,
  ) {
    const user = req?.user;
    return this.patientService.patientSeparateConsultation(body,  user as AuthUser);
  }

  // Mirrors fetchPatientById()
  @Get(':id')
  @ApiOperation({ summary: 'Fetch patient by ID' })
  @ApiResponse({ status: 200, description: 'Patient fetched' })
  async fetchPatientById(@Param('id') id: string) {
    return this.patientService.fetchPatientById(id);
  }

  // Mirrors updatePatientById()
  @Put(':id')
  @ApiOperation({ summary: 'Update patient by ID' })
  @ApiResponse({ status: 200, description: 'Patient updated' })
  @ApiResponse({ status: 404, description: 'Patient id does not exist' })
  async updatePatientById(@Param('id') id: string, @Body() body: UpdatePatientDto) {
    return this.patientService.updatePatientById({ ...body, id: Number(id) });
  }

  // Mirrors removePatient()
  @Delete()
  @ApiOperation({ summary: 'Remove patient' })
  @ApiResponse({ status: 200, description: 'Patient removed' })
  async removePatient(@Body() body: RemovePatientDto) {
    await this.patientService.removePatient(body);
    return { success: true };
  }

  // Mirrors createPastMedicalHistory()
  @Post('past-medical-history')
  @ApiOperation({ summary: 'Start patient medical history creation process' })
  @ApiResponse({ status: 202, description: 'Process started or disabled' })
  async createPastMedicalHistory(@Body() body: PastMedicalHistoryDto) {
    await this.patientService.createPastMedicalHistory(body);
    return { started: true };
  }
}
