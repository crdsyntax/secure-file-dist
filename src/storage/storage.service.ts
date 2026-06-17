import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { FileMetadata } from '../common/interfaces/file.interface';
import { UPLOAD_DIR } from '../common/constants/app.constants';

@Injectable()
export class StorageService {
  private readonly uploadDir: string = path.join(process.cwd(), UPLOAD_DIR);

  constructor() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir);
    }
  }

  async saveFile(file: Express.Multer.File): Promise<FileMetadata> {
    const fileId: string = uuidv4();
    const filePath: string = path.join(this.uploadDir, fileId);

    try {
      await fs.promises.writeFile(filePath, file.buffer);
      return { filePath, fileName: file.originalname };
    } catch (error) {
      throw new InternalServerErrorException('Error saving file');
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      // Log error internally, but maybe don't fail the request
      console.error(`Error deleting file: ${filePath}`, error);
    }
  }
}
