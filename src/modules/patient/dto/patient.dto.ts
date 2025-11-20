import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class AddPatientDto {
  @ApiProperty({ description: 'Patient name', example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Patient identifier for the day', example: 'PID-001' })
  @IsString()
  @IsNotEmpty()
  patient_id: string;

  @ApiProperty({ description: 'Audio file payload (base64 or upload ref)' })
  @IsNotEmpty()
  audio_file: any;

  @ApiProperty({ description: 'Transcript type id (1=single, 2=multi)', example: 1 })
  @IsNumber()
  @IsIn([1, 2])
  type_id: number;

  @ApiProperty({ description: 'Prompt/template id', example: 12 })
  @IsNumber()
  prompt_id: number;

  @ApiPropertyOptional({ description: 'Language id', example: 1 })
  @IsOptional()
  @IsNumber()
  language_id?: number;

  @ApiPropertyOptional({ description: 'Selected transcript type', example: 'optimized' })
  @IsOptional()
  @IsString()
  transcript_type?: string;
}

export class GenerateTranscriptDto {
  @ApiProperty({ example: 123 })
  @IsNumber()
  patient_id: number;

  @ApiProperty({ description: 'Audio file payload' })
  @IsNotEmpty()
  audio_file: any;
}

export class GenerateTranscriptDirectDto {
  @ApiProperty({ description: 'Task identifier for async job' })
  @IsNotEmpty()
  task_id: string | number;

  @ApiPropertyOptional({ description: 'Existing session model id' })
  @IsOptional()
  @IsNumber()
  session_model_id?: number;

  @ApiPropertyOptional({ description: 'Last consultation id' })
  @IsOptional()
  @IsNumber()
  last_consultation_id?: number;

  @ApiPropertyOptional({ description: 'Language code', example: 'en' })
  @IsOptional()
  @IsString()
  language_code?: string;

  @ApiProperty({ description: 'Conversation type (1=single,2=multi)', example: 1 })
  @IsNumber()
  @IsIn([1, 2])
  conversation_type: 1 | 2;

  @ApiProperty({ description: 'Start a new transcription session (0|1)', example: 1 })
  @IsNumber()
  @IsIn([0, 1])
  is_starting_new_transcription_session: 0 | 1;

  @ApiProperty({ description: 'Unique session UUID' })
  @IsString()
  @IsNotEmpty()
  uuid: string;

  @ApiProperty({ description: 'Session type', example: 'consultation' })
  @IsString()
  @IsNotEmpty()
  session_type: string;

  @ApiPropertyOptional({ description: 'Optional fallback flag' })
  @IsOptional()
  fallback?: boolean;
}

export class UploadFileDirectDto {
  @ApiProperty({ description: 'Task identifier for linking the audio' })
  @IsNotEmpty()
  task_id: string | number;

  // @ApiProperty({ description: 'Audio file payload' })
  // @IsNotEmpty()
  // audio_file: any;
}

export class UpdatePatientDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  id: number;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  name?: string;


  @ApiPropertyOptional({ description: 'Other field values' })
  @IsOptional()
  @IsString()
  other_field_values?: string;

  @ApiPropertyOptional({ description: 'Meta data' })
  @IsOptional()
  @IsString()
  meta_data?: string;


}

export class GenerateSummaryDto {
  @ApiProperty({ example: 101 })
  @IsNumber()
  session_model_id: number;

  @ApiProperty({ example: 555 })
  @IsNumber()
  transcription_id: number;

  @ApiProperty({ example: 12 })
  @IsNumber()
  prompt_id: number;

  @ApiPropertyOptional({ description: 'Optimized transcript text' })
  @IsOptional()
  @IsString()
  optimized_transcript?: string;

  @ApiPropertyOptional({ description: 'Comma-separated session ids', example: '1,2,3' })
  @IsOptional()
  @IsString()
  selected_sessions?: string;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  is_edited?: string;
}

export class OptimizeTranscriptDto {
  @ApiProperty({ example: 555 })
  @IsNumber()
  transcription_id: number;

  @ApiProperty({ example: 101 })
  @IsNumber()
  session_model_id: number;
}

export class UpdateSummaryDto {
  @ApiProperty({ example: 999 })
  @IsNumber()
  patient_id: number;

  @ApiProperty({ description: 'Summary JSON/string', example: '{"summary":"..."}' })
  @IsString()
  @IsNotEmpty()
  summary: string;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  is_edited?: string;
}

export class GetPatientsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search_key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search_column?: string;

  @ApiPropertyOptional({ example: 'id' })
  @IsOptional()
  @IsString()
  order_by?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], example: 'desc' })
  @IsOptional()
  @IsString()
  order?: 'asc' | 'desc';

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumber()
  per_page?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  created_by_id?: number;
}

export class FetchUserDto {
  @ApiProperty({ example: 'PID-001' })
  @IsString()
  @IsNotEmpty()
  patient_id: string;
}

export class GenerateTranscriptFullDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  session_model_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  last_consultation_id?: number;

  @ApiProperty({ description: 'Audio file payload' })
  @IsNotEmpty()
  audio_file: any;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  language_code?: string;

  @ApiProperty({ enum: [1, 2], example: 1 })
  @IsNumber()
  @IsIn([1, 2])
  conversation_type: 1 | 2;

  @ApiProperty({ enum: [0, 1], example: 1 })
  @IsNumber()
  @IsIn([0, 1])
  is_starting_new_transcription_session: 0 | 1;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  symptoms?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  session_type?: string;
}

export class SyncDataDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  session_model_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  last_consultation_id?: number;

  @ApiProperty({ description: 'Audio file payload' })
  @IsNotEmpty()
  audio_file: any;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  language_code?: string;

  @ApiProperty({ enum: [1, 2], example: 1 })
  @IsNumber()
  @IsIn([1, 2])
  conversation_type: 1 | 2;

  @ApiProperty({ enum: [0, 1], example: 1 })
  @IsNumber()
  @IsIn([0, 1])
  is_starting_new_transcription_session: 0 | 1;
}

export class ProcessDataMappingDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  session_model_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  last_consultation_id?: number;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  language_code?: string;

  @ApiProperty({ enum: [1, 2], example: 1 })
  @IsNumber()
  @IsIn([1, 2])
  conversation_type: 1 | 2;

  @ApiProperty({ enum: [0, 1], example: 1 })
  @IsNumber()
  @IsIn([0, 1])
  is_starting_new_transcription_session: 0 | 1;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  filename?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  path?: string;

  @ApiPropertyOptional()
  @IsOptional()
  size?: number | string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  prompt_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  patient_model_id?: number;

  @ApiProperty({ description: 'Remote file link' })
  @IsString()
  @IsNotEmpty()
  s3_link: string;

  @ApiPropertyOptional({ description: 'Comma-separated language codes' })
  @IsOptional()
  @IsString()
  language_codes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recording_id?: string;
}

export class SyncOptimizedTranscriptDto {
  @ApiProperty({ type: Object, example: { id: 1 } })
  @IsNotEmpty()
  data: { id: number };
}

export class SyncRegeneratedTranscriptDto {
  @ApiProperty({ example: 101 })
  @IsNumber()
  session_model_id: number;

  @ApiPropertyOptional({ description: 'Comma-separated language codes' })
  @IsOptional()
  @IsString()
  language_codes?: string;
}

export class GenerateCodesDto {
  @ApiProperty({ example: 999 })
  @IsNumber()
  patient_id: number;
}

export class GetFileDataUsingTaskIdDto {
  @ApiProperty({ description: 'Task identifier', example: 'task-123' })
  @IsString()
  @IsNotEmpty()
  task_id: string;

  @ApiPropertyOptional({ description: 'Use fallback service', example: false })
  @IsOptional()
  fallback?: boolean;
}

export class PatientSearchQueryDto {
  @ApiPropertyOptional({ description: 'Search keyword', example: 'John' })
  @IsOptional()
  @IsString()
  search_key?: string;

  @ApiPropertyOptional({ description: 'Patient type', example: 'inpatient' })
  @IsOptional()
  @IsString()
  patient_type?: string;

  @ApiPropertyOptional({ description: 'Time filter', example: 'yesterday' })
  @IsOptional()
  @IsString()
  time_filter?: string;

  @ApiPropertyOptional({ description: 'Start date', example: '2024-01-01' })
  @IsOptional()
  @IsString()
  start_date?: string;

  @ApiPropertyOptional({ description: 'End date', example: '2024-12-31' })
  @IsOptional()
  @IsString()
  end_date?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumber()
  per_page?: number;

  @ApiPropertyOptional({ example: 'id' })
  @IsOptional()
  @IsString()
  order_by?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], example: 'desc' })
  @IsOptional()
  @IsString()
  order?: 'asc' | 'desc';

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  created_by_id?: number;
}

export class PatientPersonalDetailsDto {
  @ApiProperty({ description: 'Patient ID', example: 'PID-001' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiPropertyOptional({ description: 'Session type', example: 'consultation' })
  @IsOptional()
  @IsString()
  sessionType?: string;
}

export class CreatePatientDto {
  @ApiProperty({ description: 'Patient name', example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Patient identifier', example: 'PID-001' })
  @IsOptional()
  @IsString()
  patient_id?: string;

  //  @ApiPropertyOptional({ description: 'Additional patient data' })
  // @IsOptional()
  // [key: string]: any;
}

export class SeparateConsultationDto {
  @ApiProperty({ description: 'Patient UUID', example: 'uuid-123' })
  @IsString()
  @IsNotEmpty()
  uuid: string;

  @ApiProperty({ description: 'Session type', example: 'consultation' })
  @IsString()
  @IsNotEmpty()
  session_type: string;

  @ApiPropertyOptional({ description: 'Symptoms', example: 'Fever and cough' })
  @IsOptional()
  @IsString()
  symptoms?: string;
}

export class RemovePatientDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  id: number;
}

export class PastMedicalHistoryDto {
  [key: string]: any;
}