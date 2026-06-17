import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DownloadLink } from '../download-link/download-link.entity';
import { StorageModule } from '../storage/storage.module';
import { DownloadService } from './download.service';
import { DownloadController } from './download.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DownloadLink]), StorageModule],
  providers: [DownloadService],
  controllers: [DownloadController],
})
export class DownloadModule {}