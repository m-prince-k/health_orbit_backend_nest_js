import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpException,
  HttpStatus,
  Query,
  HttpCode,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ExtraService } from './extra.service';
import { GenerateTranscriptDto } from './dto/generate-transcript.dto';
import { FeedbackSubmitDto } from './dto/feedback-submit.dto';
import { SuspendUserDto } from './dto/suspend-user.dto';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FormFieldDto } from '../users/dto/form-schema.dto';
import { LoginWithOtpToggleDto } from '../users/dto/update-user.dto';


@Controller('api/v1')
export class ExtraController {
  constructor(private readonly extraService: ExtraService) {}


  @Get('countries-list')
  @ApiOperation({ summary: 'Get all countries' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Countries retrieved successfully' })
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  async index() {
    return this.extraService.getCountriesList();
  }

  

  /** GET /user/common-setting */
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('common-setting')
  @ApiOkResponse({ description: 'Get common settings for logged-in user.' })
  async getCommonSetting(@Req() req: any) {
    const user = req.user; // Provided by JwtAuthGuard
    return this.extraService.getUserCommonSettings(user.id);
  }
  /** GET /user/dynamic-fields */
  @ApiBearerAuth()
  @Get('user/dynamic-fields')
  async getDynamicFields(@Query('orgId') orgId: number) {
    const fields = await this.extraService.getDynamicFields(orgId);
    return { status: true, data: fields };
  }

  /** GET /admin/versions */
  @ApiBearerAuth()
  @Get('versions')
  @ApiOkResponse({ description: 'Version fetched successfully' })
  @ApiQuery({ name: 'platform', required: false, description: 'Platform name (e.g. iOS, Android, Web)' })
  @ApiQuery({ name: 'search_key', required: false, description: 'Search term for version title or notes' })
  @ApiQuery({ name: 'per_page', required: false, description: 'Items per page', example: 10 })
  async getVersions(
    @Query('platform') platform?: string,
    @Query('search_key') searchKey?: string,
    @Query('per_page') perPage: number = 10,
  ) {
    return this.extraService.getVersions(platform, searchKey, perPage);
  }


  
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('summary-access')
  @ApiOkResponse({ description: 'Templates fetched successfully' })
  @ApiQuery({ name: 'search_key', required: false, description: 'Search template name' })
  async getSummaryTemplateAccess(@Req() req: any, @Query('search_key') searchKey?: string) {
    const user = req.user; // comes from JWT payload
    return this.extraService.getSummaryTemplateAccess(user, searchKey);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('check-transcription-restriction/:userId')
  @ApiOkResponse({ description: 'Check transcription restriction for user' })
  async checkTranscriptionRestriction(@Param('userId') userId: number, @Req() req: any) {
    const currentPath = req.originalUrl;
    return this.extraService.checkTranscriptionRestriction(userId, currentPath);
  }

 
  // /** POST /user/suspension */
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('user/suspension')
  @ApiOperation({ summary: 'Suspend user' })
  @ApiOkResponse({ description: 'User suspended successfully' })
  @ApiBody({ type: SuspendUserDto })
  @ApiQuery({ name: 'userId', required: true, description: 'User ID' })
  @ApiQuery({ name: 'reason', required: true, description: 'Reason for suspension' })
  async suspendUser(@Body() dto: SuspendUserDto, @Req() req: any) {
    const user = req.user;
    return this.extraService.suspendUser(dto, req.user);
  }

  // /** POST /user/login-with-otp */
  @Post('user/login-with-otp')
  @ApiOperation({ summary: 'Toggle OTP requirement for user' })
  @ApiOkResponse({ description: 'OTP requirement toggled successfully' })
  @ApiBody({ type: LoginWithOtpToggleDto }) 
  async loginWithOtpToggle(@Body() dto: LoginWithOtpToggleDto, @Req() req: any) {
    return this.extraService.loginWithOtpToggle(dto.user_id, req.user.email_otp as string);
  }


  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Save or update organization form schema' })
  @Post('organization/form-schema')
  @ApiBearerAuth()
  @ApiBody({ type: FormData }) 
  @ApiOkResponse({ description: 'Form schema saved or updated successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Failed to save form schema' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'User not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  async saveOrUpdateFormSchema(@Body() dto: FormFieldDto, @Req() req: any) {
    const user = req.user;
    return this.extraService.saveOrUpdateFormSchema(dto, user.id);
  }


  @Get('feedback-report')
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Feedbacks retrieved successfully' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for feedback' })
  @ApiQuery({ name: 'per_page', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'current_page', required: false, description: 'Current page', example: 1 })
  async getFeedbacks(
    @Query('search') search?: string,
    @Query('per_page') perPage: number = 10,
    @Query('current_page') currentPage: number = 1,
  ) {
    return await this.extraService.getFeedbacks(search, perPage, currentPage ?? 1);
  }




}