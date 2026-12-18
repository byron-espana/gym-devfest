# Mensualia

Suscripciones y mensualidades para negocios: gimnasios, academias, coworkings. El negocio de ejemplo es **Gym DevFest** (ficticio). Cómo levantarlo: `README.md`.

## Reglas para trabajar aquí

- **Idioma:** el contenido de documentos, HU, issues, commits y PRs va en español. Todo nombre va en inglés: archivos y carpetas (también los de `docs/`), ramas, clases, métodos, rutas y pipelines.
- **Gitflow:** `main` tiene lo liberado y `develop` lo integrado. Cada cambio sale de `develop` en `feature/<CLAVE>-<slug>` o `bugfix/…` y vuelve por PR. Las versiones salen por `release/x.y.z` y las urgencias por `hotfix/…`. Nunca commit directo a `main` ni a `develop`.
- **Commits semánticos en español:** `tipo(alcance): descripción`, por ejemplo `feat(members): agregando la ficha del socio`. Con gestor de tareas llevan la clave del issue al final. Sin atribuciones ni firmas de herramientas.
- **Credenciales** (base de datos, JWT, proveedores): nunca en el código ni en git. Van en `.env` local (ignorado) o en los secretos del ambiente.
- **Reglas de la empresa** (datos personales, no revelar quién es cliente): `docs/company-rules.md`. Riesgos ya aceptados: `docs/accepted-risks.md`. Decisiones abiertas del PO: `docs/pending-decisions.md`.
- **Historias:** cada HU vive en `docs/stories/<CLAVE>-<slug>/` (la carpeta nace con la primera HU) (`00-idea.md`, `01-po-story.md`, `02-dev-solution.md`, `03-qa-report.md`).

## Skills y agentes

Las skills por rol y el agente revisor vienen del plugin **augmented-engineer**. Cada persona lo instala una vez en Claude Code con `/plugin marketplace add <repo o carpeta del plugin>` y `/plugin install augmented-engineer@augmented-engineer`: `augmented-engineer:po`, `:tech-lead`, `:developer`, `:qa`, `:devops` y el agente `augmented-engineer:revisor-pr`. Aquí queda solo lo propio de este proyecto.

## Convenciones del código (aprendidas a golpes)

- **Base de datos:** nunca `prisma migrate reset` ni borrar datos; todo cambio es una migración nueva. Tabla nueva = `business_id`, RLS con `FORCE`, GRANT mínimo y FK compuestas. Funciones `SECURITY DEFINER` con `SET search_path = pg_catalog, public, pg_temp`.
- **Estado de una suscripción:** `statusOn` / `statusWhere`, nunca `status = 'ACTIVE'`: una fila `ACTIVE` puede estar cancelada. `ends_on` es el primer día sin acceso.
- **Dinero:** centavos enteros, nunca `float`. El IVA sale de `splitVat` (`packages/shared`).
- **Arquitectura (ADR-0002):** en los módulos DDD y hexagonales, Prisma solo en `infrastructure/`.
- **Formularios del panel:** `method="post"` + `onSubmit` con `startTransition`. Errores de campo con `FieldError`.
- **Texto renderizado en servidor y navegador:** nada de `Intl` para montos ni meses (`formatUsd`, `MONTHS`); el texto distinto rompe la hidratación.
- **Navegador:** nada que solo exista en HTTPS sin respaldo (`crypto.randomUUID` → `newUuid`). Filas clicables con `LinkRow`. Probar en Chromium y WebKit.
- **El sitio llama a la API desde el servidor de Next:** sin `INTERNAL_API_KEY`, la API ve la IP de Next y no la del navegador, y los límites por minuto se comparten entre todos.

## Jira

Espacio **DEVCONF** (clave `GDC`).
- **Quién hace qué:** el PO crea la Historia; el Dev crea una Subtask por tarea (con la Historia como `parent`) y la mueve; el TL y QA comentan en la Historia; QA abre un Error por defecto y lo enlaza a la Historia con "Relates".
- **Estados:** Por hacer → En curso → Listo. Toda tarea pasa por En curso antes de Listo.
