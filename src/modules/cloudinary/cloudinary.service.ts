import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import { Readable } from 'stream';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor(private readonly configService: ConfigService) {
    const cloudName =
      this.configService.get<string>('CLOUDINARY_CLOUD_NAME') ||
      process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey =
      this.configService.get<string>('CLOUDINARY_API_KEY') ||
      process.env.CLOUDINARY_API_KEY;
    const apiSecret =
      this.configService.get<string>('CLOUDINARY_API_SECRET') ||
      process.env.CLOUDINARY_API_SECRET;

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    if (!cloudName || !apiKey || !apiSecret) {
      this.logger.warn(
        'Las credenciales de Cloudinary no están configuradas en las variables de entorno.',
      );
    }
  }

  async uploadImage(
    file: Express.Multer.File,
    folder = 'postit',
  ): Promise<string> {
    if (!file || !file.buffer) {
      throw new BadRequestException('No se ha proporcionado un archivo válido.');
    }

    return new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
        },
        (
          error: UploadApiErrorResponse | undefined,
          result: UploadApiResponse | undefined,
        ) => {
          if (error) {
            this.logger.error('Error al subir imagen a Cloudinary:', error);
            return reject(
              new BadRequestException(
                `Error al subir imagen a Cloudinary: ${error.message || 'error desconocido'}`,
              ),
            );
          }
          if (!result || !result.secure_url) {
            return reject(
              new BadRequestException('Cloudinary no devolvió una URL segura válida.'),
            );
          }
          resolve(result.secure_url);
        },
      );

      Readable.from(file.buffer).pipe(uploadStream);
    });
  }
}
