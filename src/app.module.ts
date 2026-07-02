import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DownloadLink } from './download-link/download-link.entity';
import { UploadModule } from './upload/upload.module';
import { DownloadModule } from './download/download.module';
import { RedisClientModule } from './redis-client/redis-client.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'database.sqlite',
      entities: [DownloadLink],
      synchronize: true,
    }),
    UploadModule,
    DownloadModule,
    RedisClientModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
