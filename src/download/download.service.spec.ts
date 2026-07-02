import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { DownloadService } from './download.service';
import { DownloadLink } from '../download-link/download-link.entity';
import { StorageService } from '../storage/storage.service';
import { REDIS_CLIENT } from '../redis-client/redis-client.module';
import { RedisKeys } from '../common/constants/app.constants';

describe('DownloadService', () => {
  let service: DownloadService;
  let mockRepo: jest.Mocked<Repository<DownloadLink>>;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockRedis: jest.Mocked<{ set: jest.Mock }>;

  function createMockLink(overrides: Partial<DownloadLink> = {}): DownloadLink {
    return {
      id: 'uuid-link',
      token: 'valid-token',
      filePath: '/uploads/file.txt',
      fileName: 'file.txt',
      used: false,
      createdAt: new Date(),
      expiresAt: null,
      usedAt: null,
      ip: null,
      ...overrides,
    };
  }

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
    } as unknown as jest.Mocked<Repository<DownloadLink>>;

    mockStorageService = {
      deleteFile: jest.fn().mockResolvedValue(undefined),
      saveFile: jest.fn(),
    } as unknown as jest.Mocked<StorageService>;

    mockRedis = {
      set: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DownloadService,
        { provide: getRepositoryToken(DownloadLink), useValue: mockRepo },
        { provide: StorageService, useValue: mockStorageService },
        { provide: REDIS_CLIENT, useValue: mockRedis },
      ],
    }).compile();

    service = module.get<DownloadService>(DownloadService);
  });

  describe('prepareDownload', () => {
    it('should return file metadata for a valid unused token', async () => {
      const link = createMockLink();
      mockRepo.findOne.mockResolvedValue(link);
      mockRedis.set.mockResolvedValue('OK');

      const result = await service.prepareDownload('valid-token');

      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { token: 'valid-token' },
      });
      expect(mockRedis.set).toHaveBeenCalledWith(
        `${RedisKeys.LOCK_DOWNLOAD_PREFIX}valid-token`,
        'locked',
        'EX',
        60,
        'NX',
      );
      expect(link.used).toBe(true);
      expect(link.usedAt).toBeInstanceOf(Date);
      expect(mockRepo.save).toHaveBeenCalledWith(link);
      expect(result).toEqual({
        filePath: '/uploads/file.txt',
        fileName: 'file.txt',
      });
    });

    it('should throw NotFoundException when token does not exist', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      await expect(
        service.prepareDownload('nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when link is already used', async () => {
      mockRepo.findOne.mockResolvedValue(createMockLink({ used: true }));

      await expect(service.prepareDownload('used-token')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when Redis lock is not acquired', async () => {
      mockRepo.findOne.mockResolvedValue(createMockLink());
      mockRedis.set.mockResolvedValue(null);

      await expect(
        service.prepareDownload('valid-token'),
      ).rejects.toThrow(BadRequestException);
      expect(mockRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('finalizeDownload', () => {
    it('should delete file via storage service', async () => {
      await service.finalizeDownload('/uploads/file.txt');

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(
        '/uploads/file.txt',
      );
    });
  });
});
