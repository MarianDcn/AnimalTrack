import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Implicit Express accepta corpuri JSON de max 100kb; iconita personalizata
  // (512x512, trimisa ca data URL in preferinte) poate depasi putin aceasta limita.
  app.useBodyParser('json', { limit: '1mb' });

  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    exposedHeaders: ['Content-Disposition'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
