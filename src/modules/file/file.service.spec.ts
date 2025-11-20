import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { FileService } from './file.service';
import { PatientsFile } from 'src/entities/patients-file.entity';
import { FileManagerService } from './service/file-manager.service';
import { S3 } from 'aws-sdk';
import axios from 'axios';
import * as fs from 'fs';
import { existsSync } from 'fs';
import { join } from 'path';
import { Response } from 'express';
import { generatePdfReport } from 'src/utils/pdfGenerator.utils';

// Mock modules
jest.mock('aws-sdk');
jest.mock('axios');
jest.mock('fs');
jest.mock('src/utils/pdfGenerator.utils');

describe('FileService', () => {
  let service: FileService;
  let patientFilesRepo: jest.Mocked<Repository<PatientsFile>>;
  let fileManager: jest.Mocked<FileManagerService>;
  let mockS3: jest.Mocked<S3>;
  let mockResponse: jest.Mocked<Response>;

  const mockPatientsFile: PatientsFile = {
    id: 1,
    audio_file: 'test-audio.mp3',
    base_path: 'uploads/audio',
    disk: 'local',
    s3_link: null,
    session_model_id: 1,
    patient_id: 1,
    type_id: 1,
    state_id: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as PatientsFile;

  const mockS3File: PatientsFile = {
    ...mockPatientsFile,
    disk: 's3',
    s3_link: 'https://s3.amazonaws.com/bucket/file.mp3',
  } as unknown as PatientsFile;

  beforeEach(async () => {
    // Mock S3
    const mockS3Instance = {
      getObject: jest.fn().mockReturnValue({
        promise: jest.fn(),
      }),
    };
    mockS3 = mockS3Instance as any;

    // Mock Response
    mockResponse = {
      setHeader: jest.fn(),
      set: jest.fn(),
      send: jest.fn(),
      download: jest.fn(),
    } as any;

    // Mock FileManagerService
    const mockFileManager = {
      getFilePath: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileService,
        {
          provide: getRepositoryToken(PatientsFile),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: FileManagerService,
          useValue: mockFileManager,
        },
      ],
    }).compile();

    service = module.get<FileService>(FileService);
    patientFilesRepo = module.get(getRepositoryToken(PatientsFile));
    fileManager = module.get(FileManagerService);

    // Mock S3 in service
    (service as any).s3 = mockS3;

    // Reset environment variables
    process.env.FILESYSTEM_DRIVER = 'local';
    process.env.AWS_BUCKET_NAME = 'test-bucket';
    process.env.AWS_REGION = 'us-east-1';
    process.env.APP_URL = 'http://localhost:3000';

    jest.clearAllMocks();
  });

  describe('downloadFile', () => {
    it('should download file from S3 when FILESYSTEM_DRIVER is s3', async () => {
      const filename = 'test-file.jpg';
      const mockS3Data = {
        Body: Buffer.from('file content'),
        ContentType: 'image/jpeg',
      };

      process.env.FILESYSTEM_DRIVER = 's3';
      (mockS3.getObject().promise as jest.Mock).mockResolvedValue(mockS3Data);

      await service.downloadFile(filename, mockResponse);

      expect(mockS3.getObject).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: 'uploads/profile/test-file.jpg',
      });
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Disposition', `attachment; filename=${filename}`);
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'image/jpeg');
      expect(mockResponse.send).toHaveBeenCalledWith(mockS3Data.Body);
    });

    it('should throw NotFoundException when file not found on S3', async () => {
      const filename = 'test-file.jpg';

      process.env.FILESYSTEM_DRIVER = 's3';
      (mockS3.getObject().promise as jest.Mock).mockRejectedValue(new Error('Not found'));

      await expect(service.downloadFile(filename, mockResponse)).rejects.toThrow(
        new NotFoundException('File not found on S3.'),
      );
    });

    it('should download file from local storage when file exists in storage/app', async () => {
      const filename = 'test-file.jpg';
      const filePath = join(process.cwd(), 'storage', 'app', 'uploads', 'profile', filename);

      process.env.FILESYSTEM_DRIVER = 'local';
      (existsSync as jest.Mock).mockImplementation((path: string) => path === filePath);

      await service.downloadFile(filename, mockResponse);

      expect(mockResponse.download).toHaveBeenCalledWith(filePath);
    });

    it('should download file from public storage when not in storage/app', async () => {
      const filename = 'test-file.jpg';
      const storagePath = join(process.cwd(), 'storage', 'app', 'uploads', 'profile', filename);
      const publicPath = join(process.cwd(), 'public', 'storage', 'uploads', 'profile', filename);

      process.env.FILESYSTEM_DRIVER = 'local';
      (existsSync as jest.Mock).mockImplementation((path: string) => path === publicPath);

      await service.downloadFile(filename, mockResponse);

      expect(mockResponse.download).toHaveBeenCalledWith(publicPath);
    });

    it('should throw NotFoundException when file not found locally', async () => {
      const filename = 'test-file.jpg';

      process.env.FILESYSTEM_DRIVER = 'local';
      (existsSync as jest.Mock).mockReturnValue(false);

      await expect(service.downloadFile(filename, mockResponse)).rejects.toThrow(
        new NotFoundException('File not found.'),
      );
    });

    it('should use default ContentType when S3 does not provide it', async () => {
      const filename = 'test-file.jpg';
      const mockS3Data = {
        Body: Buffer.from('file content'),
        ContentType: undefined,
      };

      process.env.FILESYSTEM_DRIVER = 's3';
      (mockS3.getObject().promise as jest.Mock).mockResolvedValue(mockS3Data);

      await service.downloadFile(filename, mockResponse);

      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'application/octet-stream');
    });
  });

  describe('audioFile', () => {
    it('should throw NotFoundException when patient file not found', async () => {
      const filename = 'test-audio.mp3';

      patientFilesRepo.findOne.mockResolvedValue(null);

      await expect(service.audioFile(filename, mockResponse)).rejects.toThrow(
        new NotFoundException('Audio file not found.'),
      );
    });

    it('should stream file from s3_link when available', async () => {
      const filename = 'test-audio.mp3';
      const mockAxiosResponse = {
        data: {
          pipe: jest.fn(),
        },
      };

      patientFilesRepo.findOne.mockResolvedValue(mockS3File);
      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);

      await service.audioFile(filename, mockResponse);

      expect(axios.get).toHaveBeenCalledWith(mockS3File.s3_link, { responseType: 'stream' });
      expect(mockResponse.set).toHaveBeenCalledWith({
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': `attachment; filename="${filename}"`,
      });
      expect(mockAxiosResponse.data.pipe).toHaveBeenCalledWith(mockResponse);
    });

    it('should download file from S3 when disk is s3', async () => {
      const filename = 'test-audio.mp3';
      const filePath = 'uploads/audio/test-audio.mp3';
      const mockS3Data = {
        Body: Buffer.from('audio content'),
        ContentType: 'audio/mpeg',
      };

      patientFilesRepo.findOne.mockResolvedValue(mockS3File);
      fileManager.getFilePath.mockResolvedValue(filePath);
      (mockS3.getObject().promise as jest.Mock).mockResolvedValue(mockS3Data);

      await service.audioFile(filename, mockResponse);

      expect(fileManager.getFilePath).toHaveBeenCalledWith(
        mockS3File.base_path || '',
        filename,
        mockS3File.disk || '',
      );
      expect(mockS3.getObject).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: filePath,
      });
      expect(mockResponse.send).toHaveBeenCalledWith(mockS3Data.Body);
    });

    it('should throw NotFoundException when file not found on S3', async () => {
      const filename = 'test-audio.mp3';
      const filePath = 'uploads/audio/test-audio.mp3';

      patientFilesRepo.findOne.mockResolvedValue(mockS3File);
      fileManager.getFilePath.mockResolvedValue(filePath);
      (mockS3.getObject().promise as jest.Mock).mockRejectedValue(new Error('Not found'));

      await expect(service.audioFile(filename, mockResponse)).rejects.toThrow(
        new NotFoundException('File not found on S3.'),
      );
    });

    it('should download file from local storage when disk is local', async () => {
      const filename = 'test-audio.mp3';
      const filePath = '/path/to/file.mp3';

      patientFilesRepo.findOne.mockResolvedValue(mockPatientsFile);
      fileManager.getFilePath.mockResolvedValue(filePath);
      (existsSync as jest.Mock).mockReturnValue(true);

      await service.audioFile(filename, mockResponse);

      expect(mockResponse.download).toHaveBeenCalledWith(filePath);
    });

    it('should throw NotFoundException when local file does not exist', async () => {
      const filename = 'test-audio.mp3';
      const filePath = '/path/to/file.mp3';

      patientFilesRepo.findOne.mockResolvedValue(mockPatientsFile);
      fileManager.getFilePath.mockResolvedValue(filePath);
      (existsSync as jest.Mock).mockReturnValue(false);

      await expect(service.audioFile(filename, mockResponse)).rejects.toThrow(
        new NotFoundException('File not found.'),
      );
    });

    it('should handle empty s3_link string', async () => {
      const filename = 'test-audio.mp3';
      const filePath = '/path/to/file.mp3';
      const fileWithoutS3Link = { ...mockPatientsFile, s3_link: '' };

      patientFilesRepo.findOne.mockResolvedValue(fileWithoutS3Link as PatientsFile);
      fileManager.getFilePath.mockResolvedValue(filePath);
      (existsSync as jest.Mock).mockReturnValue(true);

      await service.audioFile(filename, mockResponse);

      expect(fileManager.getFilePath).toHaveBeenCalled();
      expect(mockResponse.download).toHaveBeenCalled();
    });
  });

  describe('multiaudioFile', () => {
    it('should download file from public storage', async () => {
      const filename = 'test-audio.mp3';
      const filepath = join(process.cwd(), 'public', 'storage', 'uploads', filename);

      (existsSync as jest.Mock).mockReturnValue(true);

      await service.multiaudioFile(filename, mockResponse);

      expect(mockResponse.download).toHaveBeenCalledWith(filepath);
    });

    it('should throw NotFoundException when file not found', async () => {
      const filename = 'test-audio.mp3';

      (existsSync as jest.Mock).mockReturnValue(false);

      await expect(service.multiaudioFile(filename, mockResponse)).rejects.toThrow(
        new NotFoundException('File not found.'),
      );
    });
  });

  describe('getUploadedAudio', () => {
    it('should return file path when file exists', async () => {
      const filename = 'test-audio.mp3';
      const folderPath = join(process.cwd(), 'storage', 'app', 'temp_audio_files');
      const filePath = join(folderPath, filename);

      (existsSync as jest.Mock).mockImplementation((path: string) => {
        if (path === folderPath) return true;
        if (path === filePath) return true;
        return false;
      });

      const result = await service.getUploadedAudio(filename);

      expect(result).toBe(filePath);
    });

    it('should create folder if it does not exist', async () => {
      const filename = 'test-audio.mp3';
      const folderPath = join(process.cwd(), 'storage', 'app', 'temp_audio_files');
      const filePath = join(folderPath, filename);

      (existsSync as jest.Mock).mockImplementation((path: string) => {
        if (path === folderPath) return false;
        if (path === filePath) return true;
        return false;
      });
      (fs.mkdirSync as jest.Mock).mockReturnValue(undefined);

      const result = await service.getUploadedAudio(filename);

      expect(fs.mkdirSync).toHaveBeenCalledWith(folderPath, { recursive: true });
      expect(result).toBe(filePath);
    });

    it('should throw NotFoundException when file does not exist', async () => {
      const filename = 'test-audio.mp3';
      const folderPath = join(process.cwd(), 'storage', 'app', 'temp_audio_files');
      const filePath = join(folderPath, filename);

      (existsSync as jest.Mock).mockImplementation((path: string) => {
        if (path === folderPath) return true;
        if (path === filePath) return false;
        return false;
      });

      await expect(service.getUploadedAudio(filename)).rejects.toThrow(new NotFoundException('File not found'));
    });
  });

  describe('getMimeTypeFromExtension', () => {
    it('should return correct MIME type for mp3', () => {
      expect(service.getMimeTypeFromExtension('mp3')).toBe('audio/mpeg');
    });

    it('should return correct MIME type for wav', () => {
      expect(service.getMimeTypeFromExtension('wav')).toBe('audio/wav');
    });

    it('should return correct MIME type for mp4', () => {
      expect(service.getMimeTypeFromExtension('mp4')).toBe('video/mp4');
    });

    it('should return correct MIME type for jpg', () => {
      expect(service.getMimeTypeFromExtension('jpg')).toBe('image/jpeg');
    });

    it('should return correct MIME type for png', () => {
      expect(service.getMimeTypeFromExtension('png')).toBe('image/png');
    });

    it('should return correct MIME type for pdf', () => {
      expect(service.getMimeTypeFromExtension('pdf')).toBe('application/pdf');
    });

    it('should return correct MIME type for txt', () => {
      expect(service.getMimeTypeFromExtension('txt')).toBe('text/plain');
    });

    it('should return correct MIME type for html', () => {
      expect(service.getMimeTypeFromExtension('html')).toBe('text/html');
    });

    it('should return correct MIME type for zip', () => {
      expect(service.getMimeTypeFromExtension('zip')).toBe('application/zip');
    });

    it('should return default MIME type for unknown extension', () => {
      expect(service.getMimeTypeFromExtension('unknown')).toBe('application/octet-stream');
    });

    it('should handle uppercase extensions', () => {
      expect(service.getMimeTypeFromExtension('MP3')).toBe('audio/mpeg');
      expect(service.getMimeTypeFromExtension('PDF')).toBe('application/pdf');
    });

    it('should handle mixed case extensions', () => {
      expect(service.getMimeTypeFromExtension('Mp3')).toBe('audio/mpeg');
      expect(service.getMimeTypeFromExtension('Pdf')).toBe('application/pdf');
    });
  });

  describe('getCountryFlag', () => {
    it('should download country flag file', async () => {
      const country = 'US';
      const filePath = join(process.cwd(), 'storage', 'app', 'flags', `${country}.png`);

      (existsSync as jest.Mock).mockReturnValue(true);

      await service.getCountryFlag(country, mockResponse);

      expect(mockResponse.download).toHaveBeenCalledWith(filePath);
    });

    it('should throw NotFoundException when flag file not found', async () => {
      const country = 'XX';
      const filePath = join(process.cwd(), 'storage', 'app', 'flags', `${country}.png`);

      (existsSync as jest.Mock).mockReturnValue(false);

      await expect(service.getCountryFlag(country, mockResponse)).rejects.toThrow(
        new NotFoundException('File not found.'),
      );
    });
  });

  describe('downloadExtensionPdf', () => {
    it('should generate and return PDF file path and name', async () => {
      const taskId = 'task-123';
      const mockAxiosResponse = {
        data: {
          result: {
            transcript: 'Test transcript content',
          },
        },
      };
      const mockPdfBuffer = Buffer.from('PDF content');
      const mockFileName = 'report-2024-01-01T00-00-00-000Z.pdf';
      const folderPath = join(__dirname, '..', '..', 'reports');
      const filePath = join(folderPath, mockFileName);

      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);
      (generatePdfReport as jest.Mock).mockResolvedValue(mockPdfBuffer);
      (existsSync as jest.Mock).mockImplementation((path: string) => {
        if (path === folderPath) return true;
        return false;
      });
      (fs.writeFileSync as jest.Mock).mockReturnValue(undefined);

      // Mock Date to get consistent filename
      const mockDate = new Date('2024-01-01T00:00:00.000Z');
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate as any);

      const result = await service.downloadExtensionPdf(taskId);

      expect(axios.get).toHaveBeenCalledWith(`${process.env.APP_URL}/task-status/${taskId}`);
      expect(generatePdfReport).toHaveBeenCalled();
      expect(fs.writeFileSync).toHaveBeenCalled();
      expect(result).toHaveProperty('filePath');
      expect(result).toHaveProperty('fileName');
      expect(result.fileName).toContain('report-');

      jest.restoreAllMocks();
    });

    it('should create reports folder if it does not exist', async () => {
      const taskId = 'task-123';
      const mockAxiosResponse = {
        data: {
          result: {
            transcript: 'Test transcript content',
          },
        },
      };
      const mockPdfBuffer = Buffer.from('PDF content');
      const folderPath = join(__dirname, '..', '..', 'reports');

      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);
      (generatePdfReport as jest.Mock).mockResolvedValue(mockPdfBuffer);
      (existsSync as jest.Mock).mockReturnValue(false);
      (fs.mkdirSync as jest.Mock).mockReturnValue(undefined);
      (fs.writeFileSync as jest.Mock).mockReturnValue(undefined);

      const mockDate = new Date('2024-01-01T00:00:00.000Z');
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate as any);

      await service.downloadExtensionPdf(taskId);

      expect(fs.mkdirSync).toHaveBeenCalledWith(folderPath, { recursive: true });

      jest.restoreAllMocks();
    });

    it('should throw NotFoundException when transcript not found', async () => {
      const taskId = 'task-123';
      const mockAxiosResponse = {
        data: {
          result: {},
        },
      };

      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);

      await expect(service.downloadExtensionPdf(taskId)).rejects.toThrow(
        new NotFoundException('Transcript not found'),
      );
    });

    it('should throw NotFoundException when result is missing', async () => {
      const taskId = 'task-123';
      const mockAxiosResponse = {
        data: {},
      };

      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);

      await expect(service.downloadExtensionPdf(taskId)).rejects.toThrow(
        new NotFoundException('Transcript not found'),
      );
    });

    it('should throw InternalServerErrorException on axios error', async () => {
      const taskId = 'task-123';

      (axios.get as jest.Mock).mockRejectedValue(new Error('Network error'));

      await expect(service.downloadExtensionPdf(taskId)).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException on PDF generation error', async () => {
      const taskId = 'task-123';
      const mockAxiosResponse = {
        data: {
          result: {
            transcript: 'Test transcript content',
          },
        },
      };

      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);
      (generatePdfReport as jest.Mock).mockRejectedValue(new Error('PDF generation failed'));

      await expect(service.downloadExtensionPdf(taskId)).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException on file write error', async () => {
      const taskId = 'task-123';
      const mockAxiosResponse = {
        data: {
          result: {
            transcript: 'Test transcript content',
          },
        },
      };
      const mockPdfBuffer = Buffer.from('PDF content');
      const folderPath = join(__dirname, '..', '..', 'reports');

      (axios.get as jest.Mock).mockResolvedValue(mockAxiosResponse);
      (generatePdfReport as jest.Mock).mockResolvedValue(mockPdfBuffer);
      (existsSync as jest.Mock).mockReturnValue(true);
      (fs.writeFileSync as jest.Mock).mockImplementation(() => {
        throw new Error('Write failed');
      });

      const mockDate = new Date('2024-01-01T00:00:00.000Z');
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate as any);

      await expect(service.downloadExtensionPdf(taskId)).rejects.toThrow(InternalServerErrorException);

      jest.restoreAllMocks();
    });
  });
});

