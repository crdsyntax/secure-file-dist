import { Test, TestingModule } from '@nestjs/testing';
import { StorageService } from './storage.service';
import * as fs from 'fs';
import * as path from 'path';
import { InternalServerErrorException } from '@nestjs/common';
import { UPLOAD_DIR } from '../common/constants/app.constants';

jest.mock('uuid', () => ({ v4: jest.fn(() => 'mocked-uuid') }));

jest.mock('fs', () => {
  const actual = jest.requireActual('fs');
  return {
    ...actual,
    existsSync: jest.fn(),
    mkdirSync: jest.fn(),
    promises: {
      writeFile: jest.fn().mockResolvedValue(undefined),
      unlink: jest.fn().mockResolvedValue(undefined),
    },
  };
});

describe('StorageService', () => {
  let service: StorageService;
  const expectedDir = path.join(process.cwd(), UPLOAD_DIR);

  beforeEach(async () => {
    jest.clearAllMocks();
    (fs.existsSync as jest.Mock).mockReturnValue(false);

    const module: TestingModule = await Test.createTestingModule({
      providers: [StorageService],
    }).compile();

    service = module.get<StorageService>(StorageService);
  });

  describe('constructor', () => {
    it('should create upload directory when it does not exist', () => {
      expect(fs.existsSync).toHaveBeenCalledWith(expectedDir);
      expect(fs.mkdirSync).toHaveBeenCalledWith(expectedDir);
    });

    it('should not create upload directory when it already exists', async () => {
      jest.clearAllMocks();
      (fs.existsSync as jest.Mock).mockReturnValue(true);

      const module: TestingModule = await Test.createTestingModule({
        providers: [StorageService],
      }).compile();
      service = module.get<StorageService>(StorageService);

      expect(fs.existsSync).toHaveBeenCalledWith(expectedDir);
      expect(fs.mkdirSync).not.toHaveBeenCalled();
    });
  });

  describe('saveFile', () => {
    const mockFile = {
      originalname: 'test.txt',
      buffer: Buffer.from('file content'),
    } as Express.Multer.File;

    it('should write file to disk and return metadata', async () => {
      const result = await service.saveFile(mockFile);

      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        path.join(expectedDir, 'mocked-uuid'),
        mockFile.buffer,
      );
      expect(result).toEqual({
        filePath: path.join(expectedDir, 'mocked-uuid'),
        fileName: 'test.txt',
      });
    });

    it('should throw InternalServerErrorException when write fails', async () => {
      (fs.promises.writeFile as jest.Mock).mockRejectedValueOnce(
        new Error('disk full'),
      );

      await expect(service.saveFile(mockFile)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('deleteFile', () => {
    beforeEach(() => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should delete file when it exists', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      const filePath = path.join(expectedDir, 'some-file');

      await service.deleteFile(filePath);

      expect(fs.existsSync).toHaveBeenCalledWith(filePath);
      expect(fs.promises.unlink).toHaveBeenCalledWith(filePath);
    });

    it('should not throw when file does not exist', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      await expect(
        service.deleteFile('/nonexistent/file'),
      ).resolves.toBeUndefined();

      expect(fs.promises.unlink).not.toHaveBeenCalled();
    });

    it('should not throw when unlink fails and log error', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.promises.unlink as jest.Mock).mockRejectedValueOnce(
        new Error('permission denied'),
      );

      await expect(
        service.deleteFile(path.join(expectedDir, 'file')),
      ).resolves.toBeUndefined();

      expect(console.error).toHaveBeenCalled();
    });
  });
});
