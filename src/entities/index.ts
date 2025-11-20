// Core entities
export { User } from './user.entity';
export { PatientPersonalDetails } from './patient-personal-details.entity';
export { Session } from './session.entity';
export { Consultation } from './consultation.entity';
export { Transcription } from './transcription.entity';

// Template and clinical entities
export { Template } from './template.entity';
export { ClinicalNote } from './clinical-note.entity';
export { UserTemplateAccess } from './user-template-access.entity';
export { Prompt } from './prompt.entity';

// Specialization entities
export { Specialization } from './specialization.entity';
export { DoctorSpecialization } from './doctor-specialization.entity';

// System entities
export { Country } from './country.entity';
export { Language } from './language.entity';
export { Audit } from './audit.entity';
export { PasswordHistory } from './password-history.entity';
export { Notification } from './notification.entity';
export { Setting } from './setting.entity';

// Additional entities from database schema
export { Abbreviation } from './abbreviation.entity';
export { ActivityLog } from './activity-log.entity';
export { AdminSetting } from './admin-setting.entity';
export { AiModelConfiguration } from './ai-model-configuration.entity';
export { AiModelFallback } from './ai-model-fallback.entity';
export { AiModelUserPriority } from './ai-model-user-priority.entity';
export { ApiDataSubmission } from './api-data-submission.entity';
export { AppSetting } from './app-setting.entity';
export { CodeReview } from './code-review.entity';
export { Cookie } from './cookie.entity';
export { CopilotConversation } from './copilot-conversation.entity';
export { Draft } from './draft.entity';
export { EditedOptimizedTranscriptLog } from './edited-optimized-transcript-log.entity';
export { EmailQueue } from './email-queue.entity';
export { EventLog } from './event-log.entity';
export { ExtensionRecord } from './extension-record.entity';
export { ExtensionSummary } from './extension-summary.entity';
export { FailedJob } from './failed-job.entity';
export { FeedbackReview } from './feedback-review.entity';
export { Job } from './job.entity';
export { LiveTranscription } from './live-transcription.entity';
export { MedicalDocument } from './medical-document.entity';
export { OrganizationApiKey } from './organization-api-key.entity';
export { PasswordResetToken } from './password-reset-token.entity';
export { Patient } from './patient.entity';
export { PatientDetailsHistory } from './patient-details-history.entity';
export { PatientsFile } from './patients-file.entity';
export { PatientsPdf } from './patients-pdf.entity';
export { PersonalAccessToken } from './personal-access-token.entity';
export { PromptsJan7 } from './prompts-jan7.entity';
export { RetentionActivityLog } from './retention-activity-log.entity';
export { TableTranscriptionLog } from './table-transcription-log.entity';
export { TelescopeEntry } from './telescope-entry.entity';
export { TelescopeEntryTag } from './telescope-entry-tag.entity';
export { TelescopeMonitoring } from './telescope-monitoring.entity';
export { ThirdPartyData } from './third-party-data.entity';
export { UserActivity } from './user-activity.entity';
export { VersionChange } from './version-change.entity';
export { WebVersioning } from './web-versioning.entity';
