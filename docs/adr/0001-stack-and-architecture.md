# ADR-0001: Stack y arquitectura del sistema de suscripciones

**Estado:** aceptada · **Fecha:** 15 de diciembre de 2026

## Contexto

Construimos un sistema de gestión de suscripciones para negocios con mensualidades. El primer cliente es un gimnasio; después vendrán academias, escuelas deportivas y coworkings.

- Queremos **venderlo como SaaS**: varios negocios en la misma instalación, cada uno con sus datos aislados.
- La carga es de **entrada y salida**: base de datos. No hay cálculo intensivo.
- El equipo es pequeño y tiene que poder **crecer contratando en Ecuador**.

## Opciones

| | TypeScript (NestJS) | Rust (Axum) | .NET |
|---|---|---|---|
| Rendimiento para este caso | Suficiente | Sobrado | Suficiente |
| Velocidad del equipo | Alta | Baja al inicio | Alta |
| Contratar en Ecuador | Fácil | Difícil | Fácil |
| Mismo lenguaje en frontend y backend | Sí | No | No |
| Por qué llama la atención | — | Está de moda | — |

## Decisión

**TypeScript en un monolito modular.**

| Pieza | Tecnología |
|---|---|
| Backend | NestJS |
| Base de datos | Postgres con Prisma |
| Panel de administración | Next.js con shadcn/ui |
| Trabajos en segundo plano | pg-boss, una cola de trabajos sobre Postgres (sin Redis) |
| Pruebas | Vitest |
| Repo | Monorepo: `apps/api`, `apps/admin`, `packages/shared` |

**Reglas de arquitectura:**
1. **Multi-tenant desde el día uno.** Cada tabla lleva `business_id`, aislada con Row Level Security de Postgres. La API se conecta con un rol sin privilegios; cada migración da permisos tabla por tabla y activa su política. El login es la única búsqueda entre negocios y pasa por una función de la base (`auth_find_user_by_email`).
2. **Proveedores externos detrás de una interfaz.** Ninguno entra al núcleo: se conectan con un adaptador.
3. **Webhooks: primero se guardan, después se procesan,** de forma idempotente. Un reintento no activa nada dos veces.
4. **El dominio es genérico:** `Business`, `Member`, `Plan`, `Subscription`, `Payment`. "Gimnasio" solo aparece en los textos.

## Por qué no Rust

Rust resuelve problemas de rendimiento y de memoria que este sistema no tiene. Elegirlo nos costaría velocidad de entrega y capacidad de contratar, a cambio de nada que el cliente note. Lo reconsideraríamos solo si aparece un componente con cálculo intensivo medido, no supuesto.

## Consecuencias

- ✅ Un solo lenguaje en todo el sistema; los tipos se comparten entre backend y frontend.
- ✅ Un solo servicio y una sola base de datos para operar.
- ⚠️ Si un módulo crece mucho, habrá que separarlo. Los límites entre módulos tienen que respetarse desde ya.
- ⚠️ RLS añade complejidad a las pruebas: cada prueba debe correr dentro de un tenant.
