import { Controller, Get, Param, Res, StreamableFile } from '@nestjs/common';
import { DownloadService } from './download.service';
import type { Response } from 'express';
import * as fs from 'fs';

@Controller('download')
export class DownloadController {
  constructor(private readonly downloadService: DownloadService) {}

  @Get(':token')
  async downloadFile(@Param('token') token: string, @Res({ passthrough: true }) res: Response): Promise<StreamableFile> {
    const { filePath, fileName } = await this.downloadService.prepareDownload(token);
    
    const file = fs.createReadStream(filePath);
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    });

    // Note: Deleting the file immediately after stream creation might cause issues 
    // if the stream hasn't been fully consumed. A robust approach would handle
    // the deletion in a 'close' event of the stream.
    file.on('close', () => {
        this.downloadService.finalizeDownload(filePath);
    });

    return new StreamableFile(file);
  }
}
