import { Injectable, NotFoundException } from '@nestjs/common';
import { Transcription } from '../../entities/transcription.entity';

import * as path from 'path';
import * as fs from 'fs';
import * as Handlebars from 'handlebars';
import moment from 'moment';
// TODO: Install pdfmake package: npm install pdfmake
// import { PdfPrinter, TDocumentDefinitions } from 'pdfmake';

import type { Response } from 'express';
import { Language } from '../../entities/language.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { DownloadDto } from './dto/download.dto';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';

@Injectable()
export class LanguageService {
    constructor(
      @InjectRepository(Transcription)
    private readonly transcriptionRepo: Repository<Transcription>,
    @InjectRepository(Language)
    private readonly languageRepo: Repository<Language>,
    @InjectRepository(PatientPersonalDetails)
    private readonly patientDetails: Repository<PatientPersonalDetails>,
  ) {}

  async getLanguage(search_key?: string) {
    try {
      const languages = await this.languageRepo.find({
          where: { name: search_key },
      });
      return languages;
    } catch (error) {
      throw error;
    }
  }

private processResponse(summary: string | any) {
    try {
      return JSON.parse(summary);
    } catch {
      return summary;
    }
  }

  async downloadPdf(request: DownloadDto, res: Response) {
    try {
    
      let transcriptionDetail = await this.transcriptionRepo.findOne({
        where: { id: request.id },
        relations: ['session', 'patient', 'consultation'],
       // relations: ['session', 'consultation','patient'],
       //relations: ['session', 'patient'],
      });
    
      console.log(transcriptionDetail,"transcriptionDetail");

      if (!transcriptionDetail) {
        return res.status(404).json({ status: false, message: 'Transcription not found' });
      }

    const patient = await this.patientDetails.findOne({
      where: { patient_id: transcriptionDetail?.patient_model_id },
    });


    if (!patient) {
      return res.status(404).json({ status: false, message: 'Patient not found' });
    }


    const details = {
        
      name: patient?.name,
      patient_id: patient?.patient_id,
      age: patient?.age,
      gender: patient?.gender,
      created_at: patient?.createdAt.toISOString(),
      dob: moment(patient?.createdAt).toISOString(),
    };

    // ✅ Load HTML template
    const templatePath = path.join(__dirname, `../../templates/medicaldischargesummary.hbs`);
    if (!fs.existsSync(templatePath)) {
      return {status: false, message: 'Template file missing'}
    }

    const templateSource = fs.readFileSync(templatePath, 'utf8');
    const compileTemplate = Handlebars.compile(templateSource);
    const htmlContent = compileTemplate({ details });

    // ✅ Convert HTML to PDF using pdfmake
    const fonts = {
      Roboto: {
        normal: 'node_modules/pdfmake/fonts/Roboto-Regular.ttf',
        bold: 'node_modules/pdfmake/fonts/Roboto-Medium.ttf',
        italics: 'node_modules/pdfmake/fonts/Roboto-Italic.ttf',
        bolditalics: 'node_modules/pdfmake/fonts/Roboto-MediumItalic.ttf',
      },
    };

    // TODO: Uncomment after installing pdfmake
    // const printer = new PdfPrinter(fonts);
    const docDefinition: any = {
      content: [
        { text: details?.name ?? '', style: 'header' },
        { text: `Patient ID: ${details?.patient_id}` },
        { text: `Gender: ${details?.gender}` },
        { text: `Age: ${details?.age}` },
        { text: `DOB: ${details?.dob}` },
        { text: `Created: ${moment(details?.created_at).format('YYYY-MM-DD')}` },
        { text: '\n' },
        { text: htmlContent, style: 'content' },
      ],
      styles: {
        header: { fontSize: 16, bold: true },
        content: { fontSize: 12 },
      },
    };

    console.log(docDefinition,"docDefinition");

    // TODO: Uncomment after installing pdfmake
    // const pdfDoc = printer.createPdfKitDocument(docDefinition);
    const pdfDoc: any = null; // Placeholder - install pdfmake to fix
    const chunks: Buffer[] = [];
    pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdfDoc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="filename.pdf"');
      res.send(pdfBuffer);
    });
    pdfDoc.end();
   } catch (error) {
    console.log(error,"_________________error")
    throw error;
   }
  }
}
