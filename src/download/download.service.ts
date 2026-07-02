import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DownloadLink } from '../download-link/download-link.entity';
import { StorageService } from '../storage/storage.service';
import { REDIS_CLIENT } from '../redis-client/redis-client.module';
import { Redis } from 'ioredis';
import { FileMetadata } from '../common/interfaces/file.interface';
import { RedisKeys } from '../common/constants/app.constants';

@Injectable()
export class DownloadService {
  constructor(
    @InjectRepository(DownloadLink)
    private downloadLinkRepository: Repository<DownloadLink>,
    private storageService: StorageService,
    @Inject(REDIS_CLIENT) private redis: Redis,
  ) {}

  async prepareDownload(token: string): Promise<FileMetadata> {
    // 1. Check if token exists
    const link: DownloadLink | null = await this.downloadLinkRepository.findOne({ where: { token } });
    if (!link || link.used) {
      throw new NotFoundException('Link invalid or already used');
    }

    // 2. Redis Atomic Lock
    const lockKey: string = `${RedisKeys.LOCK_DOWNLOAD_PREFIX}${token}`;
    const acquired: string | null = await this.redis.set(lockKey, 'locked', 'EX', 60, 'NX');
    if (!acquired) {
      throw new BadRequestException('Download already in progress');
    }

    // 3. Mark as used in DB
    link.used = true;
    link.usedAt = new Date();
    await this.downloadLinkRepository.save(link);

    return { filePath: link.filePath, fileName: link.fileName };
  }

  async finalizeDownload(filePath: string): Promise<void> {
    await this.storageService.deleteFile(filePath);
  }
}
