import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiResponse, ApiTags, ApiBody } from '@nestjs/swagger';
import { TranscriptionService } from './transcription.service';
import { ReviewSaveDto } from './dto/review-save.dto';
import { SaveNewCodesDto } from './dto/save-new-codes.dto';
import { IdDto, IdWithSlugDto } from './dto/id.dto';
import { ModifiedTranscriptDto, NoteDto } from './dto/note.dto';
import { Response } from 'express';
import { errorResponse, successResponse, tryCatch } from '../session/common/api-response';

@ApiTags('Transcription')
@ApiBearerAuth()
@Controller('api')
export class TranscriptionController {
  constructor(private readonly service: TranscriptionService) {}

  @Post('review-save')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update review/status for code review' })
  @ApiBody({ type: ReviewSaveDto })
  @ApiOkResponse({ description: 'Status Updated Successfully.' })
  async reviewSave(@Body() dto: ReviewSaveDto) {
    return tryCatch(async () => {
      const ok = await this.service.reviewSave(dto);
      if (!ok) return errorResponse('Failed to update.', HttpStatus.BAD_REQUEST);
      return successResponse({ message: 'Status Updated Successfully.' }, 'Status Updated Successfully.', true, '', false, HttpStatus.OK);
    });
  }

  @Get('generate-pdf/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate and download PDF by transcription id' })
  @ApiOkResponse({
    description: 'PDF file',
    content: {
      'application/pdf': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async generatePdf(@Param() params: IdDto, @Query() query: IdWithSlugDto, @Res() res: Response) {
    const data = await this.service.generatePdf(params.id, query.slug);
    if (!data) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorResponse('Failed to generate PDF', HttpStatus.INTERNAL_SERVER_ERROR));
    }
    return res.status(HttpStatus.OK).json(successResponse(data, 'PDF generated successfully', true, '', false, HttpStatus.OK));
  }

  @Post('save-new-codes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Save new CPT/ICD codes for patient' })
  @ApiBody({ type: SaveNewCodesDto })
  @ApiOkResponse({ description: 'Code Added Successfully.' })
  async saveNewCodes(@Body() dto: SaveNewCodesDto) {
    return tryCatch(async () => {
      const data = await this.service.saveNewCodes(dto);
      if (!data) return errorResponse('Failed to add.', HttpStatus.BAD_REQUEST);
      return successResponse(data, 'Code Added Successfully.', true, '', false, HttpStatus.OK);
    });
  }

  @Get('fetch-codes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch codes for a patient' })
  @ApiQuery({ name: 'id', required: true })
  @ApiOkResponse({ description: 'Codes fetch Successfully.' })
  async fetchCodes(@Query() query: IdDto) {
    return tryCatch(async () => {
      const data = await this.service.fetchCodes(query.id);
      if (!data) return errorResponse('Unable to fetch codes.', HttpStatus.INTERNAL_SERVER_ERROR);
      return successResponse(data, 'Codes fetch Successfully.', true, '', false, HttpStatus.OK);
    });
  }

  @Post('translate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Translate transcription and citations' })
  @ApiBody({ schema: { type: 'object', properties: { id: { type: 'number' } } } })
  @ApiOkResponse({ description: 'Translated successfully' })
  async translate(@Body() payload: any) {
    return tryCatch(async () => {
      const data = await this.service.translate(payload);
      if (!data) return errorResponse('Unable to translate.', HttpStatus.INTERNAL_SERVER_ERROR);
      return successResponse(data, 'Translated successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('add-note')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add doctor note' })
  @ApiBody({ type: NoteDto })
  @ApiOkResponse({ description: 'Doctor note added successfully' })
  async addNote(@Body() dto: NoteDto) {
    return tryCatch(async () => {
      const data = await this.service.addNote({ id: dto.id, note: dto.note || '' });
      if (!data) return errorResponse('Doctor note already added', HttpStatus.NOT_FOUND);
      return successResponse(data, 'Doctor note added successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('delete-note')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete doctor note' })
  @ApiBody({ type: NoteDto })
  @ApiOkResponse({ description: 'Doctor note deleted successfully' })
  async deleteNote(@Body() dto: NoteDto) {
    return tryCatch(async () => {
      const ok = await this.service.deleteNote({ id: dto.id });
      if (!ok) return errorResponse('Unable to delete doctor note', HttpStatus.NOT_FOUND);
      return successResponse(true, 'Doctor note deleted successfully', false, '', false, HttpStatus.OK);
    });
  }

  @Post('modified-transcript')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Save modified transcript text' })
  @ApiBody({ type: ModifiedTranscriptDto })
  @ApiOkResponse({ description: 'Modified transcript save successfully' })
  async modifiedTranscript(@Body() dto: ModifiedTranscriptDto) {
    return tryCatch(async () => {
      const ok = await this.service.modifiedTranscript(dto);
      if (!ok) return errorResponse('Unable to save modified transcript', HttpStatus.NOT_FOUND);
      return successResponse(true, 'Modified transcript save successfully', false, '', false, HttpStatus.OK);
    });
  }

  @Post('get-summary-transcript-id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get summary by transcript id (metadata)' })
  @ApiBody({ schema: { type: 'object', properties: { id: { type: 'number' }, transcription_id: { type: 'number' } } } })
  @ApiOkResponse({ description: 'details fetch successfully' })
  async getSummaryTranscriptId(@Body() payload: any) {
    return tryCatch(async () => {
      const data = await this.service.getSummaryTranscriptId(payload);
      if (!data) return errorResponse('Unable to fetch details', HttpStatus.NOT_FOUND);
      return successResponse(data, 'details fetch successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('generate-codes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate MCD codes for transcription' })
  @ApiBody({ schema: { type: 'object', properties: { id: { type: 'number' }, transcription_id: { type: 'number' } } } })
  @ApiOkResponse({ description: 'Codes generated successfully' })
  async generateCodes(@Body() payload: any) {
    return tryCatch(async () => {
      const data = await this.service.generateCodes(payload);
      if (!data) return errorResponse('Unable to generate codes', HttpStatus.INTERNAL_SERVER_ERROR);
      return successResponse(data, 'Codes generated successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('change-sentence')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change sentence in transcription' })
  @ApiBody({ schema: { type: 'object', properties: { id: { type: 'number' }, transcript: { type: 'string' } } } })
  @ApiOkResponse({ description: 'Sentence change successfully' })
  async changeSentence(@Body() payload: any) {
    return tryCatch(async () => {
      const data = await this.service.changeSentence(payload);
      if (!data) return errorResponse('Transcription id not found', HttpStatus.NOT_FOUND);
      return successResponse(data, 'Sentence change successfully', false, '', false, HttpStatus.OK);
    });
  }

  @Get('get-summary-by-transcript-id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get summary data by transcript id (paginated)' })
  @ApiQuery({ name: 'id', required: true })
  @ApiOkResponse({ description: 'Summary fetch successfully' })
  async getSummaryByTranscriptId(@Query() query: IdDto) {
    return tryCatch(async () => {
      const data = await this.service.getSummaryByTranscriptId(query.id);
      if (!data) return successResponse([], 'No record found', true, '', false, HttpStatus.NOT_FOUND);
      return successResponse(data, 'Summary fetch successfully', true, '', true, HttpStatus.OK);
    });
  }

  @Get('fetchmap-transcript-data')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch map transcript data' })
  @ApiQuery({ name: 'id', required: true })
  @ApiOkResponse({ description: 'Map data fetch successfully' })
  async fetchmapTranscriptData(@Query() query: IdDto) {
    return tryCatch(async () => {
      const data = await this.service.fetchmapTranscriptData(query.id);
      if (!data) return successResponse([], 'No record found', true, '', false, HttpStatus.NOT_FOUND);
      return successResponse(data, 'Map data fetch successfully', true, '', true, HttpStatus.OK);
    });
  }

  @Post('process-highlight')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process highlight for a transcription' })
  @ApiBody({ schema: { type: 'object', properties: { id: { type: 'number' } } } })
  @ApiOkResponse({ description: 'Highlight processed successfully' })
  async processHighlight(@Body() payload: any) {
    return tryCatch(async () => {
      const data = await this.service.processHighlight(payload?.id);
      if (!data) return errorResponse('Unable to process highlight.', HttpStatus.INTERNAL_SERVER_ERROR);
      return successResponse(data, 'Highlight processed successfully', true, '', false, HttpStatus.OK);
    });
  }
}
