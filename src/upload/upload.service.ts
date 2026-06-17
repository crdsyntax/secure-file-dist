import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DownloadLink } from '../download-link/download-link.entity';
import { StorageService } from '../storage/storage.service';
import { v4 as uuidv4 } from 'uuid';
import { FileMetadata } from '../common/interfaces/file.interface';

@Injectable()
export class UploadService {
  constructor(
    @InjectRepository(DownloadLink)
    private downloadLinkRepository: Repository<DownloadLink>,
    private storageService: StorageService,
  ) {}

  async uploadFile(file: Express.Multer.File): Promise<DownloadLink> {
    const fileMetadata: FileMetadata = await this.storageService.saveFile(file);
    const token: string = uuidv4();

    const downloadLink: DownloadLink = this.downloadLinkRepository.create({
      token,
      filePath: fileMetadata.filePath,
      fileName: fileMetadata.fileName,
    });

    return await this.downloadLinkRepository.save(downloadLink);
  }
}
