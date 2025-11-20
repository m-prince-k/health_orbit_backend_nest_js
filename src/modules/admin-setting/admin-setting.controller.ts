import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AdminSettingService } from './admin-setting.service';
import { UpsertAdminSettingDto, UpdateDailyTranscriptLimitDto, GetDailyTranscriptStatsDto } from './dto/admin-setting.dto';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('admin-settings')
@ApiTags('Admin Settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminSettingController {
  constructor(private readonly service: AdminSettingService) {}

  @Get()
  @ApiOperation({ summary: 'List all admin settings' })
  @ApiResponse({ status: 200, description: 'Admin settings fetched successfully' })
  async getAll() {
    return this.service.index();
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get an admin setting by key' })
  @ApiParam({ name: 'key', type: String })
  @ApiResponse({ status: 200, description: 'Admin setting fetched successfully' })
  async getOne(@Param('key') key: string) {
    return this.service.show(key);
  }

  @Post("update")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create or update an admin setting' })
  @ApiBody({ type: UpsertAdminSettingDto })
  @ApiResponse({ status: 200, description: 'Admin setting updated successfully' })
  async upsert(@Body() dto: UpsertAdminSettingDto) {
    return this.service.store(dto);
  }

  @Delete('delete/:key')
  @ApiOperation({ summary: 'Delete an admin setting by key' })
  @ApiParam({ name: 'key', type: String })
  @ApiResponse({ status: 200, description: 'Admin setting deleted successfully' })
  async remove(@Param('key') key: string) {
    return this.service.destroy(key);
  }

  @Get('web/:key')
  @ApiOperation({ summary: 'Get admin setting for web context (augmented response)' })
  @ApiParam({ name: 'key', type: String })
  @ApiResponse({ status: 200, description: 'Admin setting fetched successfully' })
  async showWeb(@Param('key') key: string, @Req() req: any) {
    return this.service.showWeb(key, req.user);
  }

  @Get('daily-transcript/limit')
  @ApiOperation({ summary: 'Get daily transcript limit config' })
  @ApiResponse({ status: 200, description: 'Daily transcript limit setting fetched successfully' })
  async getDailyTranscriptLimit() {
    return this.service.getDailyTranscriptLimit();
  }

  @Patch('update/daily-transcript/limit')
  @ApiOperation({ summary: 'Update daily transcript limit config' })
  @ApiBody({ type: UpdateDailyTranscriptLimitDto })
  @ApiResponse({ status: 200, description: 'Daily transcript limit updated successfully' })
  async updateDailyTranscriptLimit(@Body() dto: UpdateDailyTranscriptLimitDto) {
    return this.service.updateDailyTranscriptLimit(dto);
  }

  @Get('daily-transcript/stats')
  @ApiOperation({ summary: 'Get daily transcript stats for a user' })
  @ApiQuery({ name: 'userId', type: String })
  @ApiQuery({ name: 'isCheckRestrictionRoute', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Daily transcript statistics' })
  async getDailyTranscriptStats(@Query() q: GetDailyTranscriptStatsDto) {
    return this.service.getDailyTranscriptStats(q.userId, q.isCheckRestrictionRoute ?? false);
  }

  @Get('daily-transcript/my-stats')
  @ApiOperation({ summary: 'Get my daily transcript stats (current user)' })
  @ApiResponse({ status: 200, description: 'Daily transcript statistics' })
  async getMyDailyTranscriptStats(@Req() req: any) {
    return this.service.getMyDailyTranscriptStats(req.user);
  }
}
