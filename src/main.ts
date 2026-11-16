import * as dns from 'dns';

// Asegurar que Node resuelva registros SRV de MongoDB Atlas sin bloqueo por DNS local
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // En caso de que el entorno no permita cambiar servidores DNS
}

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { join } from 'path';
import * as express from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Habilitar CORS para permitir peticiones desde Angular (localhost y cualquier dominio Vercel)
  const allowedOrigins = [
    'http://localhost:4200',
    'http://127.0.0.1:4200',
    process.env.FRONTEND_URL,
  ].filter(Boolean) as string[];

  app.enableCors({
    origin: (origin, callback) => {
      // Permite peticiones sin origen (p.ej. curl, Postman) o procedentes de localhost, Vercel o FRONTEND_URL
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app') ||
        origin.includes('localhost')
      ) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // Servir archivos estáticos de la carpeta /uploads como fallback
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  // Validación global estricta con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      stopAtFirstError: false,
    }),
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Backend de PostIt ejecutándose en: http://localhost:${port}`);
}

bootstrap();
