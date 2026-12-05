import { createHash } from 'node:crypto';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PreferinteService } from './preferinte.service';

// Rute PUBLICE (fara JwtAuthGuard): browserul/telefonul descarca manifestul PWA si
// iconitele singur, fara token. De aceea expunem doar iconita, nimic altceva din cont.
// Manifestul are acelasi continut ca cel din frontend/vite.config.ts - tine-le sincronizate.
@Controller('preferinte/public')
export class PreferintePubliceController {
  constructor(private readonly preferinteService: PreferinteService) {}

  @Get(':utilizatorId/iconita')
  async iconita(
    @Param('utilizatorId', ParseUUIDPipe) utilizatorId: string,
    @Res() res: Response,
  ) {
    const iconita = await this.preferinteService.getIconita(utilizatorId);
    if (!iconita) throw new NotFoundException();
    res
      .set('Content-Type', iconita.mime)
      .set('Cache-Control', 'public, max-age=300')
      // frontend-ul e pe alt domeniu; fara asta browserul poate bloca imaginea
      .set('Cross-Origin-Resource-Policy', 'cross-origin')
      .send(iconita.continut);
  }

  @Get(':utilizatorId/manifest.webmanifest')
  async manifest(
    @Param('utilizatorId', ParseUUIDPipe) utilizatorId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontend = (
      process.env.FRONTEND_URL ?? 'http://localhost:5173'
    ).replace(/\/$/, '');
    const iconita = await this.preferinteService.getIconita(utilizatorId);

    let icons: Array<Record<string, string>>;
    if (iconita) {
      // Pe Render, backend-ul sta in spatele unui proxy HTTPS - protocolul real vine in header.
      const protocol =
        (req.headers['x-forwarded-proto'] as string | undefined)?.split(
          ',',
        )[0] ?? req.protocol;
      const versiune = createHash('sha1')
        .update(iconita.continut)
        .digest('hex')
        .slice(0, 10);
      const src = `${protocol}://${req.get('host')}/preferinte/public/${utilizatorId}/iconita?v=${versiune}`;
      icons = [
        { src, sizes: '512x512', type: iconita.mime, purpose: 'any' },
        { src, sizes: '512x512', type: iconita.mime, purpose: 'maskable' },
      ];
    } else {
      icons = [
        {
          src: `${frontend}/icon-192.png`,
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: `${frontend}/icon-512.png`,
          sizes: '512x512',
          type: 'image/png',
        },
        {
          src: `${frontend}/icon-maskable-192.png`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: `${frontend}/icon-maskable-512.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ];
    }

    res
      .set('Content-Type', 'application/manifest+json')
      .set('Cache-Control', 'no-cache')
      .send({
        // id fix: aceeasi aplicatie instalata, indiferent de iconita aleasa
        id: '/',
        name: 'AnimalTrack',
        short_name: 'AnimalTrack',
        description:
          'Evidenta crescatoriei de papagali: pasari, perechi, cuibarit si arbore genealogic.',
        theme_color: '#2e7d32',
        background_color: '#ffffff',
        display: 'standalone',
        // URL-uri absolute: manifestul e servit de pe domeniul backend-ului, dar
        // aplicatia ramane cea de pe domeniul frontend-ului.
        start_url: `${frontend}/`,
        scope: `${frontend}/`,
        icons,
      });
  }
}
