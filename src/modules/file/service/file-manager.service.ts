import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { existsSync, mkdirSync, readFileSync } from 'fs';
import { join } from 'path';
import * as AWS from 'aws-sdk';   
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { PatientsFile } from 'src/entities/patients-file.entity'; // Adjust the import path to your entity

@Injectable()
export class FileManagerService {
  private s3: AWS.S3;
  private disk: string;

  constructor(
    @InjectRepository(PatientsFile)
    private readonly fileRepo: Repository<PatientsFile>,
  ) {
    // Default disk type (local or s3)
    this.disk = process.env.FILESYSTEM_DRIVER || 'local';

    // Configure AWS SDK
    this.s3 = new AWS.S3({
            region: process.env.AWS_REGION,
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    });
  }

  /**
   * Set disk type manually
   */
  setDisk(disk: string): this {
    this.disk = disk;
    return this;
  }

  /**
   * Download file by ID
   */
  async download(id: number): Promise<Buffer> {
    const file = await this.fileRepo.findOne({ where: { id: id } });
    if (!file) throw new NotFoundException('Patients file not found.');

    if (this.disk === 's3') {
      const result = await this.s3
        .getObject({
          Bucket: process.env.AWS_BUCKET_NAME as string,
          Key: file.s3_link as string || '',
        })
        .promise();
      return result.Body as Buffer;
    }

    const filePath = join(process.cwd(), 'storage', 'app', file.s3_link as string || '');
    if (!existsSync(filePath)) throw new NotFoundException('File not found locally.');

    return readFileSync(filePath);
  }

  /**
   * Upload file (local or S3)
   */
  async upload(
    file: Express.Multer.File,
    orgPath: string,
    docPath: string,
    directory: string,
    modelRepo: Repository<any>, // Pass in your specific model repo like PatientFilesRepository
    disk?: string,
  ): Promise<PatientsFile> {
    const activeDisk = disk || this.disk;
    const filename = `ho_audio_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${file.originalname.split('.').pop()}`;
    const outputPath = `${directory}/${orgPath}/${docPath}`;
    const outputFile = `${outputPath}/${filename}`;

    try {
      // ======== S3 Upload ========
      if (activeDisk === 's3') {
        const s3Path = `${outputPath}/${filename}`;

        await this.s3
          .putObject({
            Bucket: process.env.AWS_BUCKET_NAME as string,
            Key: s3Path,
            Body: file.buffer,
          })
          .promise();

        const fileDetails = {
          audio_file: filename,
          base_path: process.env.AWS_BUCKET_NAME as string,
          s3Link: s3Path,
          disk: activeDisk,
          size: file.size,
        };

        await modelRepo.save(fileDetails);
        return fileDetails as unknown as PatientsFile;
      }

      // ======== LOCAL Upload ========
      const localDir = join(process.cwd(), 'storage', 'app', 'public', outputPath);

      if (!existsSync(localDir)) {
        mkdirSync(localDir, { recursive: true });
      }

      const localPath = join(localDir, filename);
      const fs = await import('fs/promises');
      await fs.writeFile(localPath, file.buffer);

      const fileDetails = {
        audio_file: filename,
        base_path: process.env.AWS_BUCKET_NAME as string,
        s3Link: localPath,
        disk: activeDisk,
        size: file.size,
      };

      return fileDetails as unknown as PatientsFile;

    } catch (error) {
      throw new InternalServerErrorException('Failed to upload file.');
    }
  }


   /**
   * Get file path (handles local or S3)
   */
   async getFilePath(basePath: string, fileName: string, disk?: string): Promise<string> {
    const activeDisk = disk || this.disk;

    if (activeDisk === 's3') {
      const filePath = `${basePath}/${fileName}`;

      try {
        await this.s3
          .headObject({
            Bucket: process.env.AWS_BUCKET_NAME as string,
            Key: filePath,
          })
          .promise();

        return filePath; // Return path to use with getObject()
      } catch {
        throw new NotFoundException(`File does not exist in S3: ${filePath}`);
      }
    }

    // ======== LOCAL ========
    const filePath = join(process.cwd(), 'storage', 'app', basePath as string || '', fileName);

    if (!existsSync(filePath)) throw new NotFoundException('File not found locally.');
    return filePath;
  }

  /**
   * (Optional placeholder) for a getLocationUrl method
   */
  async getLocationUrl(): Promise<string> {
    if (this.disk === 's3') {
      return `https://${process.env.AWS_BUCKET_NAME as string}.s3.${process.env.AWS_REGION as string}.amazonaws.com`;
    }
    return `${process.env.APP_URL as string}/storage`;
  }





}