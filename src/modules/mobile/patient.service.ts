import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';  
import { AddPatientDto } from './dto/add-patient.dto';
import { UpdatePatientMobileDto } from './dto/update-patient.dto';
import {
  GenerateSummaryDto,
  GetPatientsQueryDto,
  OptimizeTranscriptDto,
  SyncDataDto,
  UpdateSummaryDto,
} from './dto/misc.dto';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(PatientPersonalDetails)
    private readonly patientRepository: Repository<PatientPersonalDetails>,
  ) {}

  async add(dto: AddPatientDto, file?: Express.Multer.File) {
    const metaData = {
      type_id: dto.type_id,
      prompt_id: dto.prompt_id,
      language_id: dto.language_id ?? null,
      transcript_type: dto.transcript_type ?? null,
      language: dto.language ?? null,
      uploaded_file: file
        ? {
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
          }
        : null,
    };

    const entity = this.patientRepository.create({
      name: dto.patient_name,
      patient_id: dto.patient_id,
      other_field_values: JSON.stringify(metaData),
    });
    const saved = await this.patientRepository.save(entity);
    return saved;
  }

  async update(id: number, dto: UpdatePatientMobileDto) {
    const found = await this.patientRepository.findOne({ where: { id: Number(id) } });
    if (!found) return null;
    
    const existingMeta = found.other_field_values ? JSON.parse(found.other_field_values) : {};
    const updatedMeta = { ...existingMeta, transcript: dto.transcript ?? existingMeta.transcript };
    
    Object.assign(found, {
      name: dto.full_name ?? found.name,
      other_field_values: JSON.stringify(updatedMeta),
    });
    const updated = await this.patientRepository.save(found);
    return updated;
  }

  async delete(id: number) {
    const res = await this.patientRepository.delete(Number(id));
    return !!res.affected && res.affected > 0;
  }

  async getPatients(query: GetPatientsQueryDto, id?: number): Promise<any> {
    if (id) {
      const one = await this.patientRepository.findOne({ where: { id: Number(id) } });
      return one;
    }

    const page = Number(query.page ?? 1);
    const perPage = Number(query.per_page ?? 10);
    const orderBy = query.order_by ?? 'id';
    const order: 'ASC' | 'DESC' = (query.order ?? 'desc').toUpperCase() as 'ASC' | 'DESC';

    const where = [] as any[];
    if (query.search_key) {
      const like = Like(`%${query.search_key}%`);
      where.push({ name: like });
      where.push({ patient_id: like });
    }

    const [items, total] = await this.patientRepository.findAndCount({
      where: where.length ? where : undefined,
      order: { [orderBy]: order },
      skip: (page - 1) * perPage,
      take: perPage,
    });

    return { items, total, page, per_page: perPage };
  }

  async getResponse(matchKey: string, id: number) {
    const found = await this.patientRepository.findOne({ where: { id: Number(id) } });
    if (!found) return null;
    const metaData = found.other_field_values ? JSON.parse(found.other_field_values) : {};
    const responses = metaData?.responses || {};
    return responses[matchKey] ?? null;
  }

  async generateSummary(dto: GenerateSummaryDto) {
    // Placeholder: mark request in metaData; real implementation would call a job/LLM service
    const patient = await this.patientRepository.findOne({ where: { id: Number(dto.session_model_id) } });
    if (!patient) return false;
    const meta = patient.other_field_values ? JSON.parse(patient.other_field_values) : {};
    meta.summary_jobs = [...(meta.summary_jobs || []), {
      transcription_id: dto.transcription_id,
      prompt_id: dto.prompt_id,
      optimized_transcript: dto.optimized_transcript ?? null,
      selected_sessions: dto.selected_sessions ?? null,
      is_edited: dto.is_edited ?? null,
      started_at: new Date().toISOString(),
    }];
    patient.other_field_values = JSON.stringify(meta);
    await this.patientRepository.save(patient);
    return true;
  }

  async reportsShow(id: number) {
    // Placeholder: generate a fake presigned link
    const exists = await this.patientRepository.exist({ where: { id: Number(id) } });
    if (!exists) return null;
    return { download_link: `/reports/patient-${id}.pdf` } as any;
  }

  async updateSummary(dto: UpdateSummaryDto) {
    const patient = await this.patientRepository.findOne({ where: { id: Number(dto.patient_id) } });
    if (!patient) return null;
    const meta = patient.other_field_values ? JSON.parse(patient.other_field_values) : {};
    meta.summary = dto.summary;
    if (dto.is_edited !== undefined) meta.is_edited = dto.is_edited;
    patient.other_field_values = JSON.stringify(meta);
    const saved = await this.patientRepository.save(patient);
    return saved;
  }

  async optimizeTranscript(dto: OptimizeTranscriptDto) {
    // Placeholder: return a fabricated optimized transcript reference
    return {
      transcription_id: dto.transcription_id,
      session_model_id: dto.session_model_id,
      optimized: true,
      timestamp: new Date().toISOString(),
    } as any;
  }

  async syncData(dto: SyncDataDto, file?: Express.Multer.File) {
    // Minimal implementation: attach last sync info to a pseudo patient by session/consultation indicator
    const indicator = dto.session_model_id ?? dto.last_consultation_id;
    if (!indicator) return null;
    const anyPatient = await this.patientRepository.findOne({ order: { id: 'DESC' } });
    if (!anyPatient) return null;
    const meta = anyPatient.other_field_values ? JSON.parse(anyPatient.other_field_values) : {};
    meta.last_sync = {
      indicator,
      has_file: !!file,
      language_code: dto.language_code ?? null,
      at: new Date().toISOString(),
    };
    anyPatient.other_field_values = JSON.stringify(meta);
    await this.patientRepository.save(anyPatient);
    return { synced: true, patient_id: anyPatient.id } as any;
  }
}
