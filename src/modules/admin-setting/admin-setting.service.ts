import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AdminSetting } from 'src/entities/admin-setting.entity';
import { Not, Repository } from 'typeorm';
import { Transcription } from 'src/entities/transcription.entity';
import { User } from 'src/entities/user.entity';
import dayjs from 'dayjs';
import { Between, IsNull } from 'typeorm';


export interface AuthUserLike {
  id: number;
  role_id: number;
  created_by_id?: number | null;
}

export const USER_ROLE = {
  ROLE_ORGANISATION: User.ROLE_ORGANISATION,
  ROLE_DOCTOR: User.ROLE_DOCTOR,
};

@Injectable()
export class AdminSettingService {
  constructor(
    @InjectRepository(AdminSetting)
    private readonly adminSetting: Repository<AdminSetting>,
    @InjectRepository(Transcription)
    private readonly transcriptionRepo: Repository<Transcription>,
  ) { }

  async index() {
    const data = await this.adminSetting.find();
    if (!data || data.length === 0) {
      throw new HttpException('No admin settings found', HttpStatus.NOT_FOUND);
    }
    return { data, message: 'Admin settings fetched successfully' };
  }

  async show(key: string) {
    const setting = await this.adminSetting.findOne({ where: { admin_setting_key: key } });
    return {
      data: setting ?? null,
      message: setting ? 'Admin setting fetched successfully' : 'Admin setting not found',
    };
  }

  async store(payload: { key: string; value?: string | null; meta_data?: any }) {
    if (!payload.key) {
      throw new HttpException('key is required', HttpStatus.UNPROCESSABLE_ENTITY);
    }

    const upsertResult = await this.adminSetting.upsert(
      {
        admin_setting_key: payload.key,
        admin_setting_value: payload.value ?? undefined,
        admin_setting_meta_data:
          typeof payload.meta_data === 'object' && payload.meta_data !== null
            ? JSON.stringify(payload.meta_data)
            : payload.meta_data ?? undefined,
      },
      ['admin_setting_key'],
    );
    if (!upsertResult) throw new HttpException('Unable to update admin setting', HttpStatus.INTERNAL_SERVER_ERROR);

    const result = await this.adminSetting.findOne({ where: { admin_setting_key: payload.key } });
    return { data: result, message: 'Admin setting updated successfully.' };
  }

  async destroy(key: string) {
    const exists = await this.adminSetting.findOne({ where: { admin_setting_key: key } });
    console.log(exists);

    if (!exists) throw new HttpException('Admin setting not found', HttpStatus.NOT_FOUND);

    const ok = await this.adminSetting.delete({ admin_setting_key: key });
    if (!ok || !ok.affected) throw new HttpException('Unable to delete admin setting', HttpStatus.INTERNAL_SERVER_ERROR);

    return { data: [], message: 'Admin setting deleted successfully' };
  }

  async showWeb(key: string, user: AuthUserLike) {
    const setting = await this.adminSetting.findOne({ where: { admin_setting_key: key } });
    if (!setting) return { data: null, message: 'Admin setting not found' };

    if (key === 'is_use_medical_codes') {
      const isUseMedical = this.isUseIcdCodes(user, setting);
      const { admin_setting_meta_data, ...rest } = setting as any;
      (rest as any).is_use_medical_codes = isUseMedical;
      return { data: rest, message: 'Admin setting fetched successfully' };
    }

    return { data: setting, message: 'Admin setting fetched successfully' };
  }

  isUseIcdCodes(user: AuthUserLike, setting: any) {
    const data = typeof setting.meta_data === 'string' ? JSON.parse(setting.meta_data) : setting.meta_data || {};
    const isGlobal: boolean = data?.is_global ?? false;
    if (isGlobal) return true;

    const organization_ids: number[] = data?.organization_ids ?? [];
    const doctor_ids: number[] = data?.doctor_ids ?? [];

    if (user.role_id === USER_ROLE.ROLE_ORGANISATION) {
      return organization_ids.includes(user.id);
    } else if (user.role_id === USER_ROLE.ROLE_DOCTOR) {
      if (user.created_by_id && organization_ids.includes(user.created_by_id)) return true;
      if (doctor_ids.length > 0 && doctor_ids.includes(user.id)) return true;
    }
    return false;
  }

  async getDailyTranscriptLimit() {
    const setting = await this.adminSetting.findOne({ where: { admin_setting_key: 'daily_transcript_limit' } });
    if (!setting) throw new HttpException('Daily transcript limit setting not found', HttpStatus.NOT_FOUND);

    const metaData = typeof setting.admin_setting_meta_data === 'string' ? JSON.parse(setting.admin_setting_meta_data) : setting.admin_setting_meta_data || {};
    return { data: metaData, message: 'Daily transcript limit setting fetched successfully' };
  }

  async updateDailyTranscriptLimit(payload: {
    limit: number;
    is_global?: boolean;
    user_ids?: number[];
    user_limits?: number[];
  }) {
    if (!Number.isInteger(payload.limit) || payload.limit < 1 || payload.limit > 100) {
      throw new HttpException('limit must be between 1 and 100', HttpStatus.UNPROCESSABLE_ENTITY);
    }

    const metaData = {
      is_global: payload.is_global ?? false,
      user_ids: payload.user_ids ?? [],
      user_limits: payload.user_limits ?? [],
    };

    const setting = await this.adminSetting.findOne({ where: { admin_setting_key: 'daily_transcript_limit' } });
    if (setting && typeof setting.admin_setting_meta_data === 'string') {
      (setting as any).admin_setting_meta_data = JSON.parse(setting.admin_setting_meta_data);
    }

    return { data: setting, message: 'Daily transcript limit updated successfully' };
  }

  async getDailyTranscriptStats(userId: number | string, isCheckRestrictionRoute = false) {
    const stats = await this.getDailyStats(Number(userId));

    if (
      isCheckRestrictionRoute &&
      stats.isLimitApplicable &&
      stats.limit !== null &&
      stats.todayCount >= stats.limit
    ) {
      throw new HttpException(
        {
          data: stats,
          message: `Daily transcript limit exceeded. You have reached the maximum limit of ${stats.limit} transcripts per day.`,
        } as any,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return { data: {}, message: 'Daily transcript statistics' };
  }

  async getMyDailyTranscriptStats(currentUser: AuthUserLike) {
    return this.getDailyTranscriptStats(currentUser.id);
  }


  async getDailyStats(userId: number) {
    const today = dayjs().startOf('day').toDate();
    const tomorrow = dayjs().add(1, 'day').startOf('day').toDate();

    // 1️⃣ Count today's transcriptions for this user

    const whereCondition={
      where: {
        created_by_id: Number(userId),
        transcription: Not(IsNull()),
        created_at: Between(today, tomorrow),
      },
    }
    const todayCount = await this.transcriptionRepo.count(whereCondition);

    // 2️⃣ Get limit setting
    const limitSetting = await this.adminSetting.findOne({ where: { admin_setting_key: 'daily_transcript_limit' } });

    const limit =
      limitSetting && limitSetting.admin_setting_value !== null
        ? Number(limitSetting.admin_setting_value)
        : null;

    const metaData = limitSetting?.admin_setting_meta_data
      ? JSON.parse(limitSetting.admin_setting_meta_data)
      : {};

    // 3️⃣ Check if the limit applies
    const isApplicable = await this.isLimitApplicableToUser(userId, metaData);

    // 4️⃣ Return formatted stats
    return {
      todayCount,
      limit: isApplicable ? limit : null,
      remaining: isApplicable && limit ? Math.max(0, limit - todayCount) : null,
      isLimitApplicable: isApplicable,
      resetTime: dayjs(tomorrow).format('YYYY-MM-DD HH:mm:ss'),
    };
  }

  // 👇 Dummy logic — replace with your own rule
  private async isLimitApplicableToUser(userId: number, metaData: any): Promise<boolean> {
    // Example: maybe check if the user is in a restricted plan
    if (!metaData || !metaData.applicableUserIds) return false;
    return metaData.applicableUserIds.includes(userId);
  }
}
