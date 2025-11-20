import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Session } from 'src/entities/session.entity';
import { Repository } from 'typeorm';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionModel: Repository<Session>
  ) {}   
  private readonly logger = new Logger(SessionService.name);

  async getSessionById(payload: { session_model_id: number }): Promise<any> {
    try {
      const session = await this.sessionModel.findOne({ where: { id: payload.session_model_id } });
      if (!session) {
        return null;
      }
      return session;
    } catch (error) {
      this.logger.error('getSessionById failed', (error as any)?.stack);
      throw error;
    }
  }

  async deleteSessionById(payload: { session_model_id: number }): Promise<{ success: boolean, message: string }> {
    try {
      const session = await this.sessionModel.findOne({ where: { id: payload.session_model_id } });
      if (!session) {
        return { success: false, message: 'Session not found' };
      }
      await this.sessionModel.softDelete(session);
      return { success: true, message: 'Session deleted successfully' };
    } catch (error) {
      this.logger.error('deleteSessionById failed', (error as any)?.stack);
      throw new InternalServerErrorException('Failed to delete session');
    }
  }
}
