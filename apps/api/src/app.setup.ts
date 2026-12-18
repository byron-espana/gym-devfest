import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { ProblemDetailsFilter } from './common/http/problem-details.filter.js';

/** Configuración común de la app: la usan main.ts y las pruebas e2e. */
export function setupApp(app: INestApplication) {
  app.use(helmet());
  app.setGlobalPrefix('v1');
  // Sin CORS a propósito: el navegador nunca llama a la API, solo el servidor del panel.
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.enableShutdownHooks();
  return app;
}
