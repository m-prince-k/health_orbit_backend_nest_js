import { applyDecorators } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
  ApiSecurity,
} from '@nestjs/swagger';
import { HttpStatus } from '@nestjs/common';
import {
  UpdateTranscriptionSettingsDto,
  ToggleTranscriptionSettingsDto,
} from '../dto/transcript-setting.dto';

/**
 * Decorator for Get Settings endpoint
 */
export function GetSettingsDecorator() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get transcription retention settings',
      description: 'Get transcription retention settings for current user. Only organizations and doctors can have their own settings.',
    }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Transcription settings fetched successfully',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'object',
            properties: {
              transcription_retention_enabled: { type: 'boolean' },
              transcription_retention_days: { type: 'number' },
              transcription_cleanup_type: { type: 'string', enum: ['audio_only', 'transcript_only', 'both'] },
              user_type: { type: 'string', enum: ['organization', 'doctor'] },
              user_id: { type: 'number' },
              organization_id: { type: 'number', nullable: true },
            },
          },
          message: { type: 'string' },
          status: { type: 'number' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Only organizations and doctors can have transcription settings' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'User not authenticated' }),
  );
}

/**
 * Decorator for Update Settings endpoint
 */
export function UpdateSettingsDecorator() {
  return applyDecorators(
    ApiOperation({
      summary: 'Update transcription retention settings',
      description: 'Update transcription retention settings for current user. Only organizations and doctors can update their own settings.',
    }),
    ApiBody({ type: UpdateTranscriptionSettingsDto }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Transcription settings updated successfully',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'object',
            properties: {
              transcription_retention_enabled: { type: 'boolean' },
              transcription_retention_days: { type: 'number' },
              transcription_cleanup_type: { type: 'string', enum: ['audio_only', 'transcript_only', 'both'] },
              user_type: { type: 'string', enum: ['organization', 'doctor'] },
              user_id: { type: 'number' },
              organization_id: { type: 'number', nullable: true },
            },
          },
          message: { type: 'string' },
          status: { type: 'number' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Only organizations and doctors can update transcription settings' }),
    ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'User not authenticated' }),
  );
}

/**
 * Decorator for Get User Settings endpoint (Admin only)
 */
export function GetUserSettingsDecorator() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get user transcription settings (Admin only)',
      description: 'Get transcription retention settings for a specific user. Only admins can view other users\' settings.',
    }),
    ApiParam({ name: 'userId', description: 'User ID', type: Number, example: 1 }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'User transcription settings fetched successfully',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'object',
            properties: {
              transcription_retention_enabled: { type: 'boolean' },
              transcription_retention_days: { type: 'number' },
              transcription_cleanup_type: { type: 'string', enum: ['audio_only', 'transcript_only', 'both'] },
              user_type: { type: 'string', enum: ['organization', 'doctor'] },
              user_id: { type: 'number' },
              user_name: { type: 'string' },
              user_email: { type: 'string' },
              organization_id: { type: 'number', nullable: true },
              organization_name: { type: 'string', nullable: true },
            },
          },
          message: { type: 'string' },
          status: { type: 'number' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Only admins can view other users\' settings' }),
    ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'User not found' }),
    ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'User does not have transcription settings' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'User not authenticated' }),
  );
}

/**
 * Decorator for Update User Settings endpoint (Admin only)
 */
export function UpdateUserSettingsDecorator() {
  return applyDecorators(
    ApiOperation({
      summary: 'Update user transcription settings (Admin only)',
      description: 'Update transcription retention settings for a specific user. Only admins can update other users\' settings.',
    }),
    ApiParam({ name: 'userId', description: 'User ID', type: Number, example: 1 }),
    ApiBody({ type: UpdateTranscriptionSettingsDto }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'User transcription settings updated successfully',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'object',
            properties: {
              transcription_retention_enabled: { type: 'boolean' },
              transcription_retention_days: { type: 'number' },
              transcription_cleanup_type: { type: 'string', enum: ['audio_only', 'transcript_only', 'both'] },
              user_type: { type: 'string', enum: ['organization', 'doctor'] },
              user_id: { type: 'number' },
              user_name: { type: 'string' },
              user_email: { type: 'string' },
              organization_id: { type: 'number', nullable: true },
              organization_name: { type: 'string', nullable: true },
            },
          },
          message: { type: 'string' },
          status: { type: 'number' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Only admins can update other users\' settings' }),
    ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'User not found' }),
    ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'User does not have transcription settings' }),
    ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'User not authenticated' }),
  );
}

/**
 * Decorator for Get All Users With Settings endpoint (Admin only)
 */
export function GetAllUsersWithSettingsDecorator() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get all users with transcription settings (Admin only)',
      description: 'Get all users with transcription settings. Only admins can view all users\' settings.',
    }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Users with transcription settings fetched successfully',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                user_id: { type: 'number' },
                user_name: { type: 'string' },
                user_email: { type: 'string' },
                user_type: { type: 'string', enum: ['organization', 'doctor'] },
                transcription_retention_enabled: { type: 'boolean' },
                transcription_retention_days: { type: 'number' },
                transcription_cleanup_type: { type: 'string', enum: ['audio_only', 'transcript_only', 'both'] },
                organization_id: { type: 'number', nullable: true },
                organization_name: { type: 'string', nullable: true },
                created_at: { type: 'string', format: 'date-time' },
                updated_at: { type: 'string', format: 'date-time' },
              },
            },
          },
          message: { type: 'string' },
          status: { type: 'number' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Only admins can view all users\' settings' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'User not authenticated' }),
  );
}

/**
 * Decorator for Toggle Transcription Settings endpoint
 */
export function ToggleTranscriptionSettingsDecorator() {
  return applyDecorators(
    ApiOperation({
      summary: 'Toggle transcription settings',
      description: 'Enable or disable transcription retention settings for current user. Only organizations and doctors can toggle their own settings.',
    }),
    ApiBody({ type: ToggleTranscriptionSettingsDto }),
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Transcription settings status updated successfully',
      schema: {
        type: 'object',
        properties: {
          data: { type: 'array' },
          message: { type: 'string' },
          status: { type: 'number' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Only organizations and doctors can disable transcription settings' }),
    ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'User not authenticated' }),
  );
}

