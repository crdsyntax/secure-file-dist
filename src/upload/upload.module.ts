import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DownloadLink } from '../download-link/download-link.entity';
import { StorageModule } from '../storage/storage.module';
import { UploadService } from './upload.service';
import { UploadController } from './upload.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DownloadLink]), StorageModule],
  providers: [UploadService],
  controllers: [UploadController],
})
export class UploadModule {}