// Se carga ANTES que cualquier modulo: los proveedores leen process.env al instanciarse.
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '.env') });
config({ path: resolve(process.cwd(), '../../.env') });

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './shared/http/domain-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.setGlobalPrefix('api/v1', { exclude: ['health', 'health/ready'] });
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.enableCors({ origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',') });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true, // enviar `status` en el cuerpo produce 400 (SPEC CA-15)
      transform: true,
    }),
  );
  app.useGlobalFilters(new DomainExceptionFilter());

  // Las portadas se sirven con nosniff: nunca se interpreta el contenido subido.
  app.useStaticAssets(join(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads'), {
    prefix: '/uploads/',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  });

  await app.listen(Number(process.env.PORT ?? 3000));
}

void bootstrap();
