import { Controller, Get, HttpCode, HttpStatus, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetLanguageDto } from './dto/get-language.dto';
import { DownloadDto } from './dto/download.dto';
import { errorResponse, successResponse, tryCatch } from '../session/common/api-response';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { InjectRepository } from '@nestjs/typeorm';
import { Language } from '../../entities/language.entity';
import { Repository } from 'typeorm';
import { LanguageService } from './language.service';

@ApiTags('Language')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/v1')
export class LanguageController {
  constructor(

    private readonly languageRepo: LanguageService,
  ) {}

  @Get('language')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch language list' })
  @ApiQuery({ name: 'search_key', required: false, description: 'Filter languages by name (LIKE %search_key%)' })
  @ApiOkResponse({ description: 'Language list fetched successfully' })
  @ApiResponse({ status: 404, description: 'No languages found' })
  async getLanguage(@Query() query: GetLanguageDto) {
  return this.languageRepo.getLanguage(query.search_key);
  }

  @Post('language/download')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Download PDF by transcription id and template (prompt_id)' })
  @ApiOkResponse({ description: 'PDF file downloaded' })
  @ApiResponse({ status: 404, description: 'File not found.' })
  async downloadd(@Query() dto: DownloadDto, @Res() res: Response) { 
     return await this.languageRepo.downloadPdf(dto, res);
  }
}
