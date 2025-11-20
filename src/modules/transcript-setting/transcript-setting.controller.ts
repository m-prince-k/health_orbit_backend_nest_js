import {
  Controller,
  Get,
  Put,
  Patch,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TranscriptSettingService } from './transcript-setting.service';
import {
  UpdateTranscriptionSettingsDto,
  ToggleTranscriptionSettingsDto,
} from './dto/transcript-setting.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import {
  GetSettingsDecorator,
  UpdateSettingsDecorator,
  GetUserSettingsDecorator,
  UpdateUserSettingsDecorator,
  GetAllUsersWithSettingsDecorator,
  ToggleTranscriptionSettingsDecorator,
} from './decorators/transcript-setting.decorator';

@ApiTags('Transcription Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('transcription-settings')
export class TranscriptSettingController {
  constructor(private readonly transcriptSettingService: TranscriptSettingService) {}

  @Get()
  @GetSettingsDecorator()
  @HttpCode(HttpStatus.OK)
  async getSettings(@CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.transcriptSettingService.getSettings(user);
  }

  @Put()
  @UpdateSettingsDecorator()
  @HttpCode(HttpStatus.OK)
  async updateSettings(@Body() dto: UpdateTranscriptionSettingsDto, @CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.transcriptSettingService.updateSettings(user, dto);
  }

  @Get('user/:userId')
  @GetUserSettingsDecorator()
  @HttpCode(HttpStatus.OK)
  async getUserSettings(@Param('userId', ParseIntPipe) userId: number, @CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.transcriptSettingService.getUserSettings(user, userId);
  }

  @Put('user/:userId')
  @UpdateUserSettingsDecorator()
  @HttpCode(HttpStatus.OK)
  async updateUserSettings(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateTranscriptionSettingsDto,
    @CurrentUser() user: User,
  ) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.transcriptSettingService.updateUserSettings(user, userId, dto);
  }

  @Get('all')
  @GetAllUsersWithSettingsDecorator()
  @HttpCode(HttpStatus.OK)
  async getAllUsersWithSettings(@CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.transcriptSettingService.getAllUsersWithSettings(user);
  }

  @Patch('toggle')
  @ToggleTranscriptionSettingsDecorator()
  @HttpCode(HttpStatus.OK)
  async toggleTranscriptionSettings(@Body() dto: ToggleTranscriptionSettingsDto, @CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.transcriptSettingService.toggleTranscriptionSettings(user, dto);
  }
}

