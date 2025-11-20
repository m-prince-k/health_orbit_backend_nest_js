import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CodeReview } from 'src/entities/code-review.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { ReviewSaveDto } from './dto/review-save.dto';

import { Template } from 'src/entities/template.entity';
import { Session } from 'src/entities/session.entity';
import { User } from 'src/entities/user.entity';
import { Transcription } from 'src/entities/transcription.entity';
import * as fs from 'fs';
import { generatePdfReport } from 'src/utils/pdfGenerator.utils';
import { tryCatch } from 'bullmq';
import { errorResponse } from '../session/common/api-response';

@Injectable()
export class TranscriptionService {

  constructor(
    @InjectRepository(Template)
    private templateRepo: Repository<Template>,
    @InjectRepository(Session)
    private sessionRepo: Repository<Session>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(CodeReview)
    private reviewRepo: Repository<CodeReview>,
    @InjectRepository(PatientPersonalDetails)
    private patientRepo: Repository<PatientPersonalDetails>,
    @InjectRepository(Transcription)
    private transcriptionRepo: Repository<Transcription>,
  ) { }

  async reviewSave(dto: ReviewSaveDto) {

    const review = await this.reviewRepo.findOne({ where: { id: dto.id } });

    if (!review) throw new NotFoundException('Review not found');

    // Parse existing data or create new object
    const reviewData = review.reviewer ? JSON.parse(review.reviewer) : {};

    if (dto.type === 'review') {
      reviewData.reviewer = dto.data;
    } else {
      reviewData.status = dto.data;
    }

    // Store updated data as JSON string
    review.reviewer = JSON.stringify(reviewData);

    const saved = await this.reviewRepo.save(review);

    if (!saved) throw new BadRequestException('Failed to update');

    return { message: 'Status Updated Successfully', status: 200 };
  }

  async generatePdf(id: number, slug = '') {
    try {
      
    const transcription = await this.transcriptionRepo.findOne({
      where: { id },
      relations: ['session'],  
    });


 
    if (!transcription) 
      return null;

    const patient = await this.patientRepo.findOne({ where: { id: transcription?.session?.patient_model_id ?? 0 } });

    if (!patient) 
      return null;

    const fileName = `report-${Date.now()}.pdf`;
    const filePath = await generatePdfReport(transcription as any, fileName);
    return { filePath, fileName };
  } catch (error) {
  
    return errorResponse('Failed to generate PDF', 500);
  }
  }

  async saveNewCodes(dto: any) {
    const transcription = await this.transcriptionRepo.findOne({ where: { id: dto.id } });
    if (!transcription) throw new NotFoundException('Patient not found');

    const data = transcription.mcd_codes ? JSON.parse(transcription.mcd_codes) : {};
    const content = JSON.parse(data.choices?.[0]?.message?.content || '{}');

    const newCode = {
      code: dto.code,
      description: dto.description,
      added_by: 'REVIEWER',
    };

    if (dto.type === 'cpt') {
      content.cpt = [...(content.cpt || []), newCode];
    } else {
      content.icd = [...(content.icd || []), newCode];
    }

    data.choices[0].message.content = JSON.stringify(content);
    transcription.mcd_codes = JSON.stringify(data, null, 2);

    await this.transcriptionRepo.save(transcription);

    const review = this.reviewRepo.create({
      patient_id: Number(transcription.patient_model_id || 0),
      code: dto.code,
      review_status: 'ok',
      reviewer: dto.notes,
      description: dto.description,
      type: dto.type,
      added_by: 'REVIEWER',
    });

    await this.reviewRepo.save(review);

    return { message: 'Code Added Successfully', data: content };
  }


  async fetchCodes(id: number) {
    const transcription = await this.transcriptionRepo.findOne({ where: { id } });
    if (!transcription) throw new NotFoundException('Transcription not found');

    try {
      const mcd = JSON.parse(transcription?.mcd_codes || '{}');
      const content = JSON.parse(mcd?.choices?.[0]?.message?.content || '{}');
      return { message: 'Codes fetched successfully', data: content };
    } catch (e) {
      throw new InternalServerErrorException('Unable to fetch codes');
    }
  }


  async translate(payload: any) {
    const transcriptionId = typeof payload === 'number' ? payload : payload?.id || payload?.transcription_id;
    const transcription = await this.transcriptionRepo.findOne({ where: { id: transcriptionId } });
    if (!transcription) throw new NotFoundException('Transcription not found');

    const languageCode = 'id'; // Example: Indonesian

    // Stub translation (You can integrate Google Translate API or OpenAI)
    const translateText = async (text: string, lang: string) => `${text} [translated-${lang}]`;

    const data = JSON.parse(transcription.optimized_transcript || '{}');

    data.transcript = await translateText(String(transcription.transcription || ''), languageCode);
    data.citations = await translateText(String(transcription.citation_segments || ''), languageCode);

    if (data.optimizedTranscription) {
      data.optimizedTranscription = await translateText(String(data.optimizedTranscription || ''), languageCode);
    }

    transcription.transcription = data.transcript;
    transcription.optimized_transcript = JSON.stringify(data);

    await this.transcriptionRepo.save(transcription);
    return { message: 'Translation completed', data };
  }

  /** ===============================
   * Add Note
   * =============================== */
  async addNote(payload: { id: number; note: string }) {
    const { id, note } = payload;
    const transcription = await this.transcriptionRepo.findOne({ where: { id } });
    if (!transcription) throw new NotFoundException('Transcription not found');

    transcription.note = note;
    await this.transcriptionRepo.save(transcription);
    return { message: 'Note added successfully' };
  }

  /** ===============================
   * Delete Note
   * =============================== */
  async deleteNote(payload: { id: number }) {
    const { id } = payload;
    const transcription = await this.transcriptionRepo.findOne({ where: { id } });
    if (!transcription) throw new NotFoundException('Transcription not found');

    transcription.note = null as any;
    await this.transcriptionRepo.save(transcription);
    return { message: 'Note deleted successfully' };
  }

  /** ===============================
   * Modified Transcript
   * =============================== */
  async modifiedTranscript(payload: { id: number; transcript: string }) {
    const { id, transcript } = payload;
    const transcription = await this.transcriptionRepo.findOne({ where: { id } });
    if (!transcription) throw new NotFoundException('Transcription not found');

    transcription.transcription = transcript;
    await this.transcriptionRepo.save(transcription);

    return { message: 'Modified transcript saved successfully' };
  }

  /** ===============================
   * Highlight Processing
   * =============================== */
  async processHighlight(id: number) {
    if (!id) throw new BadRequestException('id is required');
    // Placeholder implementation. Replace with actual logic when available.
    return { message: 'Highlight processed', data: { id } };
  }

  async getSummaryByTranscriptId(id: number) {
    const data = await this.transcriptionRepo.findOne({ where: { id } });
    return data || null;
  }

  async fetchmapTranscriptData(id: number) {
    const data = await this.transcriptionRepo.findOne({ where: { id } });
    return data || null;
  }

  // ---- Example utility methods ----
  private async generateCode(request: any, transcription: any, prompt: string) {
    // Replace with AI API or internal logic
    return { mcd_codes: { choices: [{ message: { content: 'Mock generated codes' } }] } };
  }
  private getMcdCodeHtmlAttribute(mcdCodes: any) {
    // Dummy placeholder, convert mcd codes into HTML
    return `<div>${JSON.stringify(mcdCodes)}</div>`;
  }

  // Controller compatibility wrappers
  async getSummaryTranscriptId(payload: any) {
    const id = typeof payload === 'number' ? payload : payload?.id || payload?.transcription_id;
    if (!id) throw new BadRequestException('id is required');
    return this.getSummaryByTranscriptId(Number(id));
  }

  async generateCodes(payload: any) {
    const id = typeof payload === 'number' ? payload : payload?.id || payload?.transcription_id;
    if (!id) throw new BadRequestException('transcription id is required');
    const transcription = await this.transcriptionRepo.findOne({ where: { id: Number(id) } });
    if (!transcription) throw new NotFoundException('Transcription not found');

    // Mock generation for now
    const generated = await this.generateCode(payload, transcription, '');
    const html = this.getMcdCodeHtmlAttribute(generated.mcd_codes);
    transcription.mcd_codes = JSON.stringify(generated.mcd_codes);
    await this.transcriptionRepo.save(transcription);

    return {
      html,
      raw_response: generated.mcd_codes?.choices?.[0]?.message?.content || null,
    };
  }

  async changeSentence(payload: any) {
    const id = payload?.id;
    const transcript = payload?.transcript || '';
    if (!id) throw new BadRequestException('id is required');
    const data = await this.transcriptionRepo.findOne({ where: { id: Number(id) } });
    if (!data) throw new NotFoundException('Transcription ID not found');
    data.transcription = transcript;
    await this.transcriptionRepo.save(data);
    return data;
  }
}
