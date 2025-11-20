import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOkResponse, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { PatientService } from './patient.service';
import { AddPatientDto } from './dto/add-patient.dto';
import { UpdatePatientMobileDto, UpdatePatientParamsDto } from './dto/update-patient.dto';
import { GetPatientsQueryDto, GetResponseParamsDto, GenerateSummaryDto, IdParamDto, OptimizeTranscriptDto, SyncDataDto, UpdateSummaryDto } from './dto/misc.dto';
import { errorResponse, successResponse, tryCatch } from '../session/common/api-response';

@ApiTags('Mobile App')
@ApiBearerAuth()
@Controller('api/mobile')
export class PatientController {
  constructor(private readonly service: PatientService) {}

  @Post('patient/add')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add Patient (with audio file upload)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('audio_file'))
  @ApiOkResponse({ description: 'Patient added and transcription started' })
  @ApiResponse({ status: 400, description: 'Invalid file format or bad request' })
  async add(@Body() dto: AddPatientDto, @UploadedFile() file: Express.Multer.File) {
    return tryCatch(async () => {
      const data = await this.service.add(dto, file);
      if (!data) return errorResponse('Failed to add the patient details.', HttpStatus.BAD_REQUEST);
      return successResponse(data, 'Added successfully', true, '', false, HttpStatus.OK);
    }, 'Failed to add the patient details');
  }

  @Post('patient/update/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update patient details' })
  async update(@Param() params: UpdatePatientParamsDto, @Body() dto: UpdatePatientMobileDto) {
    return tryCatch(async () => {
      const data = await this.service.update(params.id, dto);
      if (!data) return errorResponse('No Account Found', HttpStatus.NOT_FOUND);
      return successResponse(data, 'Patient Details Updated successfully', true, '', false, HttpStatus.OK);
    }, 'Failed to update the account.');
  }

  @Delete('patient/delete/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete patient' })
  async delete(@Param() params: IdParamDto) {
    return tryCatch(async () => {
      const ok = await this.service.delete(params.id);
      if (!ok) return errorResponse('No Record Found.', HttpStatus.NOT_FOUND);
      return successResponse(true, 'User deleted successfully', false, '', false, HttpStatus.OK);
    }, 'Unexpected Error Occurred');
  }

  @Post('patients')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retrieve patients (paginated)' })
  async getPatients(@Body() query: GetPatientsQueryDto) {
    return tryCatch(async () => {
      const data = await this.service.getPatients(query);
      return successResponse(data.items, 'Retrieved successfully', true, '', true, HttpStatus.OK);
    }, 'Unexpected Error Occurred');
  }

  @Post('patients/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retrieve a single patient by id' })
  async getPatientById(@Param() params: IdParamDto, @Body() query: GetPatientsQueryDto) {
    return tryCatch(async () => {
      const data = await this.service.getPatients(query, params.id);
      if (!data) return errorResponse('No Account found', HttpStatus.NOT_FOUND);
      return successResponse(data, 'Retrieved successfully', true, '', false, HttpStatus.OK);
    }, 'Unexpected Error Occurred');
  }

  @Get('response/:matchKey/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retrieve response by matchKey and id' })
  async getResponse(@Param() params: GetResponseParamsDto) {
    return tryCatch(async () => {
      const data = await this.service.getResponse(params.matchKey, params.id);
      if (!data) return errorResponse('Not Found', HttpStatus.BAD_REQUEST);
      return successResponse({ reponse: data }, 'Retrieved successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('user/generateSummary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate Summary' })
  async generateSummary(@Body() dto: GenerateSummaryDto) {
    return tryCatch(async () => {
      const ok = await this.service.generateSummary(dto);
      if (!ok) return errorResponse('Failed to generate the summary', HttpStatus.BAD_REQUEST);
      return successResponse({ message: 'Summary generation process has started', data: [] }, 'Summary generation process has started', true, '', false, HttpStatus.OK);
    }, 'Failed to generate the summary');
  }

  @Get('get-report/:id')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Trigger PDF report generation and return download link' })
  async reportsShow(@Param() params: IdParamDto) {
    return tryCatch(async () => {
      const data = await this.service.reportsShow(params.id);
      if (!data) return errorResponse('Unable to generate report', HttpStatus.BAD_REQUEST);
      return successResponse({ download_link: data.download_link }, 'PDF generation in successfully.', true, '', false, HttpStatus.ACCEPTED);
    });
  }

  @Post('user/updateSummary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update Summary' })
  async updateSummary(@Body() dto: UpdateSummaryDto) {
    return tryCatch(async () => {
      const data = await this.service.updateSummary(dto);
      if (!data) return errorResponse('Failed to update the Summary.', HttpStatus.BAD_REQUEST);
      return successResponse(data, 'Summary updated  successfully', true, '', false, HttpStatus.OK);
    }, 'Failed to update the Summary.');
  }

  @Post('optimize-transcript')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Optimize transcript' })
  async optimizeTranscript(@Body() dto: OptimizeTranscriptDto) {
    return tryCatch(async () => {
      const data = await this.service.optimizeTranscript(dto);
      if (!data) return errorResponse('No record found for the transcription id provided', HttpStatus.NOT_FOUND);
      return successResponse(data, 'Optimized successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('mobile/sync-data')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sync session/consultation with audio file' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('audio_file'))
  async syncData(@Body() dto: SyncDataDto, @UploadedFile() file: Express.Multer.File) {
    return tryCatch(async () => {
      const data = await this.service.syncData(dto, file);
      if (!data) return errorResponse('Unable to sync data', HttpStatus.BAD_REQUEST);
      return successResponse(data, 'Synced successfully', true, '', false, HttpStatus.OK);
    });
  }
}
