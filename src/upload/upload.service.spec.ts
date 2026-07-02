import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UploadService } from './upload.service';
import { DownloadLink } from '../download-link/download-link.entity';
import { StorageService } from '../storage/storage.service';
import { FileMetadata } from '../common/interfaces/file.interface';

jest.mock('uuid', () => ({ v4: jest.fn(() => 'token-123') }));

describe('UploadService', () => {
  let service: UploadService;
  let mockRepo: jest.Mocked<Repository<DownloadLink>>;
  let mockStorageService: jest.Mocked<StorageService>;

  const mockFile = {
    originalname: 'photo.png',
    buffer: Buffer.from('fake-image'),
  } as Express.Multer.File;

  const mockMetadata: FileMetadata = {
    filePath: '/uploads/uuid-file',
    fileName: 'photo.png',
  };

  const mockDownloadLink = {
    id: 'link-id',
    token: 'token-123',
    filePath: '/uploads/uuid-file',
    fileName: 'photo.png',
    used: false,
    createdAt: new Date(),
    expiresAt: null,
    usedAt: null,
    ip: null,
  };

  beforeEach(async () => {
    mockRepo = {
      create: jest.fn().mockReturnValue(mockDownloadLink),
      save: jest.fn().mockResolvedValue(mockDownloadLink),
    } as unknown as jest.Mocked<Repository<DownloadLink>>;

    mockStorageService = {
      saveFile: jest.fn().mockResolvedValue(mockMetadata),
      deleteFile: jest.fn(),
    } as unknown as jest.Mocked<StorageService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UploadService,
        { provide: getRepositoryToken(DownloadLink), useValue: mockRepo },
        { provide: StorageService, useValue: mockStorageService },
      ],
    }).compile();

    service = module.get<UploadService>(UploadService);
  });

  describe('uploadFile', () => {
    it('should save file, create download link and persist it', async () => {
      const result = await service.uploadFile(mockFile);

      expect(mockStorageService.saveFile).toHaveBeenCalledWith(mockFile);
      expect(mockRepo.create).toHaveBeenCalledWith({
        token: 'token-123',
        filePath: '/uploads/uuid-file',
        fileName: 'photo.png',
      });
      expect(mockRepo.save).toHaveBeenCalledWith(mockDownloadLink);
      expect(result).toEqual(mockDownloadLink);
    });

    it('should propagate error when storage fails', async () => {
      mockStorageService.saveFile.mockRejectedValueOnce(
        new Error('Storage error'),
      );

      await expect(service.uploadFile(mockFile)).rejects.toThrow(
        'Storage error',
      );
    });

    it('should propagate error when database save fails', async () => {
      mockRepo.save.mockRejectedValueOnce(new Error('DB error'));

      await expect(service.uploadFile(mockFile)).rejects.toThrow('DB error');
    });
  });
});
