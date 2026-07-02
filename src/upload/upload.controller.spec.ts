import { Test, TestingModule } from '@nestjs/testing';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { DownloadLink } from '../download-link/download-link.entity';

describe('UploadController', () => {
  let controller: UploadController;
  let mockUploadService: jest.Mocked<UploadService>;

  const mockFile = {
    originalname: 'doc.pdf',
    buffer: Buffer.from('pdf-content'),
    mimetype: 'application/pdf',
  } as Express.Multer.File;

  const mockDownloadLink = {
    id: 'link-id',
    token: 'token-abc',
    filePath: '/uploads/file',
    fileName: 'doc.pdf',
    used: false,
    createdAt: new Date(),
    expiresAt: null,
    usedAt: null,
    ip: null,
  } as DownloadLink;

  beforeEach(async () => {
    mockUploadService = {
      uploadFile: jest.fn().mockResolvedValue(mockDownloadLink),
    } as unknown as jest.Mocked<UploadService>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UploadController],
      providers: [
        { provide: UploadService, useValue: mockUploadService },
      ],
    }).compile();

    controller = module.get<UploadController>(UploadController);
  });

  describe('uploadFile', () => {
    it('should call uploadService.uploadFile with the uploaded file', async () => {
      const result = await controller.uploadFile(mockFile);

      expect(mockUploadService.uploadFile).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual(mockDownloadLink);
    });
  });
});
