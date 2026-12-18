import { Controller, Get, Header, NotFoundException, Param } from '@nestjs/common';
import { Public } from '../auth/auth.decorators.js';
import { PublicSiteService } from './public-site.service.js';

/** Mismo formato que la migración: minúsculas, números y guiones. */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Rutas sin sesión para el sitio público de cada negocio. Solo lectura. */
@Controller('public/businesses')
export class PublicSiteController {
  constructor(private readonly site: PublicSiteService) {}

  @Public()
  @Get(':slug/plans')
  // Los planes cambian poco: el sitio puede guardarlos un minuto.
  @Header('Cache-Control', 'public, max-age=60')
  plans(@Param('slug') slug: string) {
    if (slug.length > 60 || !SLUG.test(slug)) {
      throw new NotFoundException('No encontramos ese negocio.');
    }
    return this.site.plans(slug);
  }
}
