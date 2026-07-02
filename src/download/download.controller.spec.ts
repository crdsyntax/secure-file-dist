import { Test, TestingModule } from '@nestjs/testing';
import { StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { DownloadController } from './download.controller';
import { DownloadService } from './download.service';
import * as fs from 'fs';
import { Readable } from 'stream';

jest.mock('fs');

describe('DownloadController', () => {
  let controller: DownloadController;
  let mockDownloadService: jest.Mocked<DownloadService>;
  let mockResponse: jest.Mocked<Response>;

  beforeEach(async () => {
    mockDownloadService = {
      prepareDownload: jest.fn(),
      finalizeDownload: jest.fn(),
    } as unknown as jest.Mocked<DownloadService>;

    mockResponse = {
      set: jest.fn(),
    } as unknown as jest.Mocked<Response>;

    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DownloadController],
      providers: [
        { provide: DownloadService, useValue: mockDownloadService },
      ],
    }).compile();

    controller = module.get<DownloadController>(DownloadController);
  });

  describe('downloadFile', () => {
    it('should prepare download, set headers, stream file and schedule cleanup', async () => {
      mockDownloadService.prepareDownload.mockResolvedValue({
        filePath: '/uploads/file.txt',
        fileName: 'file.txt',
      });

      const mockStream = new Readable({
        read() {
          this.push('file content');
          this.push(null);
        },
      });
      (fs.createReadStream as jest.Mock).mockReturnValue(mockStream);

      const result = await controller.downloadFile(
        'valid-token',
        mockResponse,
      );

      expect(mockDownloadService.prepareDownload).toHaveBeenCalledWith(
        'valid-token',
      );
      expect(fs.createReadStream).toHaveBeenCalledWith('/uploads/file.txt');
      expect(mockResponse.set).toHaveBeenCalledWith({
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': 'attachment; filename="file.txt"',
      });
      expect(result).toBeInstanceOf(StreamableFile);
    });

    it('should call finalizeDownload when stream closes', async () => {
      mockDownloadService.prepareDownload.mockResolvedValue({
        filePath: '/uploads/file.txt',
        fileName: 'file.txt',
      });

      let closeHandler: () => void;
      const mockStream = new Readable({
        read() {
          this.push('data');
          this.push(null);
        },
      });
      jest.spyOn(mockStream, 'on').mockImplementation((event, handler) => {
        if (event === 'close') {
          closeHandler = handler as () => void;
        }
        return mockStream;
      });
      (fs.createReadStream as jest.Mock).mockReturnValue(mockStream);

      await controller.downloadFile('valid-token', mockResponse);
      closeHandler!();

      expect(mockDownloadService.finalizeDownload).toHaveBeenCalledWith(
        '/uploads/file.txt',
      );
    });

    it('should propagate error when prepareDownload fails', async () => {
      mockDownloadService.prepareDownload.mockRejectedValue(
        new Error('Invalid token'),
      );

      await expect(
        controller.downloadFile('bad-token', mockResponse),
      ).rejects.toThrow('Invalid token');
    });
  });
});
