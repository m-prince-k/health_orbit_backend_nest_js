import {
  Controller,
  Get,
  Param,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import { FileService } from './file.service';
import {
  DownloadFileDto,
  MultiAudioFileDto,
  GetUploadedAudioDto,
  GetCountryFlagDto,
} from './dto/file.dto';
import * as fs from 'fs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';       
import { RolesGuard } from 'src/common/guards/roles.guard';

@ApiTags('File Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/file')
export class FileController {
  constructor(private readonly fileService: FileService) {}

  @Get('download-file/:filename')
  @ApiOperation({ summary: 'Download profile file', description: 'Download a file from the profile uploads directory' })
  @ApiParam({ name: 'filename', description: 'Filename to download', type: String, example: 'profile.jpg' })
  @ApiResponse({ status: HttpStatus.OK, description: 'File downloaded successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'File not found' })
  @HttpCode(HttpStatus.OK)
  async downloadFile(@Param() params: DownloadFileDto, @Res() res: Response) {
    try {
      await this.fileService.downloadFile(params.filename, res);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.NOT_FOUND);
    }
  }

  @Get('audio-file/:filename')
  @ApiOperation({ summary: 'Download audio file', description: 'Download an audio file from PatientFiles' })
  @ApiParam({ name: 'filename', description: 'Audio filename', type: String, example: 'audio.mp3' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Audio file downloaded successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Audio file not found' })
  @HttpCode(HttpStatus.OK)
  async getUploadedAudios(
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    try {
      const filePath = await this.fileService.getUploadedAudio(filename);

      // ✅ Send file if found
      return res.download(filePath);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.NOT_FOUND);
    }
  }

  @Get('multi-audio-file/:filename')
  @ApiOperation({ summary: 'Download multi-audio file', description: 'Download a multi-audio file from public storage' })
  @ApiParam({ name: 'filename', description: 'Multi-audio filename', type: String, example: 'multi-audio.wav' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Multi-audio file downloaded successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Multi-audio file not found' })
  @HttpCode(HttpStatus.OK)
  async multiaudioFile(@Param() params: MultiAudioFileDto, @Res() res: Response) {
    try {
      await this.fileService.multiaudioFile(params.filename, res);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.NOT_FOUND);
    }
  }

  @Get('uploaded-audio/:filename')
  @ApiOperation({ summary: 'Get uploaded audio file', description: 'Download an audio file from temp_audio_files directory' })
  @ApiParam({ name: 'filename', description: 'Uploaded audio filename', type: String, example: 'temp-audio.mp3' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Uploaded audio file downloaded successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Uploaded audio file not found' })
  @HttpCode(HttpStatus.OK)
  async getUploadedAudio(@Param() params: GetUploadedAudioDto, @Res() res: Response) {
    try {
      const filePath = await this.fileService.getUploadedAudio(params.filename);
      return res.download(filePath);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.NOT_FOUND);
    }
  }

  @Get('extension-pdf/:taskId') 
  @ApiOperation({
    summary: 'Download extension PDF',
    description: 'Downloads PDF file with summary generated from chrome extension. This function generates the file on run time and downloads it.',
  })
  @ApiParam({ name: 'taskId', description: 'Task ID for PDF generation', type: String, example: 'task-123' })
  @ApiResponse({ status: HttpStatus.OK, description: 'PDF generated and downloaded successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Task not found or PDF generation failed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid task ID or missing transcript' })
  @HttpCode(HttpStatus.OK)
  async downloadExtensionPdf(@Param('taskId') taskId: string, @Res() res: Response) {
    try {
      const { filePath, fileName } = await this.fileService.downloadExtensionPdf(taskId);

      // Check and send file as download
      if (!fs.existsSync(filePath)) {
        throw new NotFoundException('File not found');
      }

      return res.download(filePath, fileName);
    } catch (error) {
      console.error(error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new HttpException('Failed to download file', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('country-flag/:country')
  @ApiOperation({ summary: 'Get country flag', description: 'Download country flag image' })
  @ApiParam({ name: 'country', description: 'Country code', type: String, example: 'usa' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Country flag downloaded successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Country flag not found' })
  @HttpCode(HttpStatus.OK)
  async getCountryFlag(@Param() params: GetCountryFlagDto, @Res() res: Response) {
    try {
      await this.fileService.getCountryFlag(params.country, res);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.NOT_FOUND);
    }
  }
}

