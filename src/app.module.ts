import * as dns from 'dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import * as dotenv from 'dotenv';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PostsModule } from './modules/posts/posts.module';
import { CloudinaryModule } from './modules/cloudinary/cloudinary.module';
import { StatsModule } from './modules/stats/stats.module';

dotenv.config();

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/postit_db';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRoot(mongoUri, {
      dbName: 'postit_db',
    }),
    AuthModule,
    UsersModule,
    PostsModule,
    CloudinaryModule,
    StatsModule,
  ],
})
export class AppModule {}
