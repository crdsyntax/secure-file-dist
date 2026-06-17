import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DownloadLink } from './download-link/download-link.entity';
import { UploadModule } from './upload/upload.module';
import { DownloadModule } from './download/download.module';
import { RedisClientModule } from './redis-client/redis-client.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'database.sqlite',
      entities: [DownloadLink],
      synchronize: true, // Use only in development
    }),
    UploadModule,
    DownloadModule,
    RedisClientModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
