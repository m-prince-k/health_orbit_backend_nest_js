import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { SessionService } from './session.service';
import { GetSessionByIdDto } from './dto/get-session-by-id.dto';
import { DeleteSessionByIdDto } from './dto/delete-session-by-id.dto';
import { errorResponse, successResponse, tryCatch } from './common/api-response';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('Session Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('api/mobile')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post('sessions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch patient sessions by ID' })
  @ApiResponse({ status: 200, description: 'Patient sessions fetched successfully' })
  @ApiResponse({ status: 404, description: 'No record found' })
  @ApiBody({
    description: 'Payload to fetch patient sessions by session_model_id',
    schema: {
      type: 'object',
      properties: {
        session_model_id: {
          type: 'integer',
          description: 'Unique ID of the session',
          example: 123,
        },
      },
      required: ['session_model_id'],
    },
  })
  async getSessionById(@Body() dto: GetSessionByIdDto) {
    return tryCatch(async () => {
      const data = await this.sessionService.getSessionById(dto);
      if (!data) {
        return errorResponse('No record found', HttpStatus.NOT_FOUND);
      }
      return successResponse(data, 'Patient sessions fetched successfully', true, '', false, HttpStatus.OK);
    });
  }

  @Post('delete-session')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete session by ID' })
  @ApiResponse({ status: 200, description: 'Patient session deleted successfully' })
  @ApiResponse({ status: 500, description: 'Unable to delete session' })
  @ApiBody({
    description: 'Payload to delete a session by session_model_id',
    schema: {
      type: 'object',
      properties: {
        session_model_id: {
          type: 'integer',
          description: 'Unique ID of the session to delete',
          example: 123,
        },
      },
      required: ['session_model_id'],
    },
  })
  async deleteSessionById(@Body() dto: DeleteSessionByIdDto) {
    return tryCatch(async () => {
      const ok = await this.sessionService.deleteSessionById(dto);
      if (!ok) {
        return errorResponse('Unable to delete session', HttpStatus.INTERNAL_SERVER_ERROR);
      }
      return successResponse(true, 'Patient session deleted successfully', false, '', false, HttpStatus.OK);
    });
  }
}
