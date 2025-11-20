import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import {
  UpdateTranscriptionSettingsDto,
  ToggleTranscriptionSettingsDto,
} from './dto/transcript-setting.dto';
import { User } from 'src/entities/user.entity';
import { In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

// Using User entity constants instead of enum


@Injectable()
export class TranscriptSettingService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  private transformToSettings(user: User): any {
    const isOrg = user.role_id === User.ROLE_ORGANISATION;
    const isDoc = user.role_id === User.ROLE_DOCTOR;

    const settings: any = {
      transcription_retention_enabled: user.transcription_retention_enabled ?? false,
      transcription_retention_days: user.transcription_retention_days ?? 0,
      transcription_cleanup_type: user.transcription_cleanup_type ?? 'transcript_only',
      user_type: isOrg ? 'organization' : 'doctor',
      user_id: user.id,
      organization_id: isDoc && user.created_by_id ? user.created_by_id : undefined,
    };

    return settings;
  }

  /**
   * Get transcription retention settings for current user
   */
  async getSettings(currentUser: User): Promise<{
    data: any;
    message: string;
    status: number;
  }> {
    const isOrg = currentUser.role_id === User.ROLE_ORGANISATION;
    const isDoc = currentUser.role_id === User.ROLE_DOCTOR;

    if (!isOrg && !isDoc) {
      throw new HttpException('Only organizations and doctors can have transcription settings', HttpStatus.FORBIDDEN);
    }

    const user = await this.userRepo.findOne({ where: { id: currentUser.id } });
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    const settings = this.transformToSettings(user as User);

    return {
      data: settings,
      message: 'Transcription settings fetched successfully',
      status: HttpStatus.OK,
    };
  }

  /**
   * Update transcription retention settings for current user
   */
  async updateSettings(currentUser: User, dto: UpdateTranscriptionSettingsDto): Promise<{
    data: any;
    message: string;
    status: number;
  }> {
    const isOrg = currentUser.role_id === User.ROLE_ORGANISATION;
    const isDoc = currentUser.role_id === User.ROLE_DOCTOR;

    if (!isOrg && !isDoc) {
      throw new HttpException('Only organizations and doctors can update transcription settings', HttpStatus.FORBIDDEN);
    }

    await this.userRepo.update(currentUser.id, {
        transcription_retention_enabled: dto.transcription_retention_enabled,
        transcription_retention_days: dto.transcription_retention_enabled ? (dto.transcription_retention_days ?? 30) : 0,
        transcription_cleanup_type: dto.transcription_cleanup_type ?? 'transcript_only',
    });

    const updatedUser = await this.userRepo.findOne({ where: { id: currentUser.id } });
    if (!updatedUser) {
      throw new HttpException('User not found after update', HttpStatus.NOT_FOUND);
    }

    const settings = this.transformToSettings(updatedUser);

    return {
      data: settings,
      message: 'Transcription settings updated successfully',
      status: HttpStatus.OK,
    };
  }

  /**
   * Get transcription retention settings for a specific user (admin only)
   */
  async getUserSettings(currentUser: User, userId: number): Promise<{
    data: any;
    message: string;
    status: number;
  }> {
    const isAdmin = currentUser.role_id === User.ROLE_ADMIN;

    if (!isAdmin) {
      throw new HttpException('Only admins can view other users\' settings', HttpStatus.FORBIDDEN);
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    const isOrg = user.role_id === User.ROLE_ORGANISATION;
    const isDoc = user.role_id === User.ROLE_DOCTOR;

    if (!isOrg && !isDoc) {
      throw new HttpException('User does not have transcription settings', HttpStatus.BAD_REQUEST);
    }

    const settings = this.transformToSettings(user as User);

    return {
      data: settings,
      message: 'User transcription settings fetched successfully',
      status: HttpStatus.OK,
    };
  }

  /**
   * Update transcription retention settings for a specific user (admin only)
   */
  async updateUserSettings(currentUser: User, userId: number, dto: UpdateTranscriptionSettingsDto): Promise<{
    data: any;
    message: string;
    status: number;
  }> {
    const isAdmin = currentUser.role_id === User.ROLE_ADMIN;

    if (!isAdmin) {
      throw new HttpException('Only admins can update other users\' settings', HttpStatus.FORBIDDEN);
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    const isOrg = user.role_id === User.ROLE_ORGANISATION;
    const isDoc = user.role_id === User.ROLE_DOCTOR;

    if (!isOrg && !isDoc) {
      throw new HttpException('User does not have transcription settings', HttpStatus.BAD_REQUEST);
    }

    await this.userRepo.update(userId, {
      transcription_retention_enabled: dto.transcription_retention_enabled,
      transcription_retention_days: dto.transcription_retention_enabled ? (dto.transcription_retention_days ?? 30) : 0,
      transcription_cleanup_type: dto.transcription_cleanup_type ?? 'transcript_only',
    });

    const updatedUser = await this.userRepo.findOne({ where: { id: userId } });
    if (!updatedUser) {
      throw new HttpException('User not found after update', HttpStatus.NOT_FOUND);
    }

    const settings = this.transformToSettings(updatedUser);

    return {
      data: settings,
      message: 'User transcription settings updated successfully',
      status: HttpStatus.OK,
    };
  }

  /**
   * Get all users with transcription settings (admin only)
   */
  async getAllUsersWithSettings(currentUser: User): Promise<{
    data: any[];
    message: string;
    status: number;
  }> {
    const isAdmin = currentUser.role_id === User.ROLE_ADMIN;

    if (!isAdmin) {
      throw new HttpException('Only admins can view all users\' settings', HttpStatus.FORBIDDEN);
    }

    const users = await this.userRepo.find({ where: { role_id: In([User.ROLE_ORGANISATION, User.ROLE_DOCTOR]) } });

    const settingsList = users
      .filter((user) => user.transcription_retention_enabled)
      .map((user) => {
        const settings = this.transformToSettings(user as User);
        return {
          ...settings,
          created_at: user.createdAt.toISOString(),
          updated_at: user.updatedAt.toISOString(),
        };
      });

    return {
      data: settingsList,
      message: 'Users with transcription settings fetched successfully',
      status: HttpStatus.OK,
    };
  }

  /**
   * Toggle transcription settings for current user
   */
  async toggleTranscriptionSettings(currentUser: User, dto: ToggleTranscriptionSettingsDto): Promise<{
    data: any[];
    message: string;
    status: number;
  }> {
    const isOrg = currentUser.role_id === User.ROLE_ORGANISATION;
    const isDoc = currentUser.role_id === User.ROLE_DOCTOR;

    if (!isOrg && !isDoc) {
      throw new HttpException('Only organizations and doctors can disable transcription settings', HttpStatus.FORBIDDEN);
    }

    await this.userRepo.update(currentUser.id, {
      transcription_retention_enabled: dto.transcription_retention_enabled,
      transcription_retention_days: dto.transcription_retention_enabled ? 30 : 0,
      transcription_cleanup_type: dto.transcription_retention_enabled ? 'both' : 'transcript_only',
    });

    return {
      data: [],
      message: 'Transcription settings status updated successfully',
      status: HttpStatus.OK,
    };
  }
}

