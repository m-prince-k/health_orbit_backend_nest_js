import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { existsSync } from 'fs';
import path, { join } from 'path';
import { Response } from 'express';
import { S3 } from 'aws-sdk';
import axios from 'axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PatientsFile } from 'src/entities/patients-file.entity';
import { FileManagerService } from './service/file-manager.service';
import * as fs from 'fs';
import { generatePdfReport } from 'src/utils/pdfGenerator.utils';


@Injectable()
export class FileService {
  private s3: S3;

  constructor(
    @InjectRepository(PatientsFile)
    private readonly patientFilesRepo: Repository<PatientsFile>,
    private readonly fileManager: FileManagerService,
  ) {
    // Configure AWS SDK
    this.s3 = new S3({
      region: process.env.AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    });
  }

  /**
   * Download file (either local or from S3)
   */
  async downloadFile(filename: string, res: Response): Promise<void> {
    const storagePath = 'uploads/profile/';
    const isS3 = process.env.FILESYSTEM_DRIVER === 's3';

    if (isS3) {
      const filePath = `${storagePath}${filename}`;
      try {
        const data = await this.s3
          .getObject({ Bucket: process.env.AWS_BUCKET_NAME as string, Key: filePath as string || '' })
          .promise();

        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.setHeader('Content-Type', data.ContentType || 'application/octet-stream');
        res.send(data.Body);
      } catch {
        throw new NotFoundException('File not found on S3.');
      }
    } else {
      const filePath = join(process.cwd(), 'storage', 'app', 'uploads', 'profile', filename);
      const publicPath = join(process.cwd(), 'public', 'storage', 'uploads', 'profile', filename);

      const pathToUse = existsSync(filePath)
        ? filePath
        : existsSync(publicPath)
          ? publicPath
          : null;

      if (!pathToUse) throw new NotFoundException('File not found.');

      res.download(pathToUse);
    }
  }

  /**
   * Stream or download an audio file
   */
  async audioFile(filename: string, res: Response): Promise<void> {
    const patientFile = await this.patientFilesRepo.findOne({ where: { audio_file: filename } });

    if (!patientFile) throw new NotFoundException('Audio file not found.');

    // If s3_link exists, stream it
    if (patientFile.s3_link as string || '') {
      const response = await axios.get(patientFile.s3_link as string || '', { responseType: 'stream' });
      res.set({
        'Content-Type': this.getMimeTypeFromExtension(filename.split('.').pop() as string || ''),
        'Content-Disposition': `attachment; filename="${filename}"`,
      });
      response.data.pipe(res);
      return;
    }

    // Otherwise, local or s3 based on disk
    const filePath = await this.fileManager.getFilePath(patientFile.base_path as string || '', filename, patientFile.disk as string || '');

    if (patientFile.disk === 's3') {
      try {
        const data = await this.s3
          .getObject({ Bucket: process.env.AWS_BUCKET_NAME as string, Key: filePath as string || '' })
          .promise();

        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.setHeader('Content-Type', data.ContentType || 'application/octet-stream');
        res.send(data.Body);
      } catch {
        throw new NotFoundException('File not found on S3.');
      }
    } else if (existsSync(filePath)) {
      res.download(filePath as string || '');
    } else {
      throw new NotFoundException('File not found.');
    }
  }

  /**
   * Download multiple audio files (local)
   */
  async multiaudioFile(filename: string, res: Response): Promise<void> {
    const filepath = join(process.cwd(), 'public', 'storage', 'uploads', filename as string || '');
    if (!existsSync(filepath)) throw new NotFoundException('File not found.');
    res.download(filepath as string || '');
  }

  /**
   * Download uploaded temporary audio file
   */
  async getUploadedAudio(filename: string): Promise<string> {
    const folderPath = join(process.cwd(), 'storage', 'app', 'temp_audio_files');

    // ✅ Create folder if not exists
    if (!existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }

    const filePath = path.join(folderPath, filename);

    // ✅ Check file exists
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }

    return filePath; // Controller will send it as download
  }

  /**
   * Return MIME type based on file extension
   */
  getMimeTypeFromExtension(extension: string): string {
    const mimeTypes: Record<string, string> = {
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      mp4: 'video/mp4',
      jpg: 'image/jpeg',
      png: 'image/png',
      pdf: 'application/pdf',
      txt: 'text/plain',
      html: 'text/html',
      zip: 'application/zip',
    };
    return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
  }

  /**
   * Download a country flag image from storage
   */
  async getCountryFlag(country: string, res: Response): Promise<void> {
    const filePath = join(process.cwd(), 'storage', 'app', 'flags', `${country}.png`);

    if (!existsSync(filePath)) throw new NotFoundException('File not found.');
    res.download(filePath);
  }

  async downloadExtensionPdf(taskId: string): Promise<{ filePath: string; fileName: string }> {
    try {
      // 1️⃣ Fetch task data
      const url = `${process.env.APP_URL as string}/task-status/${taskId}`;
      const response = await axios.get(url);

      if (!response.data?.result?.transcript) {
        throw new NotFoundException('Transcript not found');
      }

      const transcript = response.data.result.transcript;

      // 2️⃣ Get summary (simulate Patient->getSummary)
      // Replace this with your actual logic or service
      const summary = await this.getSummary(transcript);

      // 3️⃣ Generate PDF HTML
      const html = this.generateReportHtml(summary);

      // 4️⃣ Create PDF
      const fileName = `report-${new Date().toISOString().replace(/[:.]/g, '-')}.pdf`;
      const folderPath = path.join(__dirname, '..', '..', 'reports');
      const filePath = path.join(folderPath, fileName);

      if (!existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
      }

      const pdfBuffer = await generatePdfReport(summary, fileName);
      fs.writeFileSync(filePath, pdfBuffer);

      return { filePath, fileName };
    } catch (error) {
      console.error('Error generating PDF:', error.message);
      throw new InternalServerErrorException('Failed to generate PDF');
    }
  }

  private async getSummary(transcript: string) {
    // Simulating summary generation (like Patient->getSummary)
    return {
      title: 'Patient Extension Report',
      transcript: transcript,
      summary: 'AI-generated summary of the transcript...',
    };
  }

  private generateReportHtml(summary: any): string {
    // Simulating Laravel Blade view rendering
    return `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #007bff; }
            .section { margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <h1>${summary.title}</h1>
          <div class="section">
            <h3>Transcript:</h3>
            <p>${summary.transcript}</p>
          </div>
          <div class="section">
            <h3>Summary:</h3>
            <p>${summary.summary}</p>
          </div>
        </body>
      </html>
    `;
  }

}
