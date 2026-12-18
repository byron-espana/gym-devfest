# ADR-0002: Arquitectura interna del backend

**Estado:** aceptada · **Fecha:** 15 de diciembre de 2026

## Contexto

El backend es un monolito modular en NestJS (ver ADR-0001). Necesitamos una organización profesional, que se pueda vender y mantener, pero **sin sobreingeniería**. No todos los módulos tienen la misma complejidad: unos son CRUD, otros tienen reglas de negocio y otros hablan con proveedores externos.

## Opciones

- **Clean Architecture completa en todo:** consistente, pero pone capas, mappers y una clase por caso de uso incluso donde solo hay un CRUD.
- **Todo simple (controller → service → ORM):** rápido, pero mezcla las reglas de la suscripción con Prisma y amarra el núcleo a cada proveedor.
- **Arquitectura según el módulo:** cada módulo recibe solo la estructura que necesita.

## Decisión

**Cada módulo recibe la arquitectura que necesita.**

| Módulo | Qué tiene | Arquitectura |
|---|---|---|
| `members`, `plans`, `tenancy` | CRUD casi puro | **Simple:** controller → service → Prisma |
| `subscriptions` | Máquina de estados con reglas | **DDD ligero:** entidad que protege sus transiciones, probada sin base de datos |
| Integraciones con proveedores externos (cuando lleguen) | Un servicio de afuera | **Hexagonal:** el núcleo define el puerto; el proveedor es un adaptador |

Estructura de un módulo con reglas:

```
modules/subscriptions/
├── domain/            entidad y transiciones; no importa Nest ni Prisma
├── application/       casos de uso: subscribe, activate, cancel
├── infrastructure/    repositorio; Prisma vive solo aquí
├── http/              controller y DTOs (zod)
└── subscriptions.module.ts
```

Un módulo CRUD tiene solo `controller`, `service` y `module`.

## Reglas para todo el backend

1. Los módulos se comunican por su service público o por eventos internos (`payment.registered`), nunca importando el interior de otro módulo.
2. API REST versionada (`/v1/...`), con OpenAPI generado desde el código (`@nestjs/swagger`).
3. Errores con un formato único: RFC 9457 (Problem Details).
4. Header `Idempotency-Key` obligatorio en todo POST que no se deba repetir, como registrar un pago.
5. El tenant sale del token de sesión, nunca del body ni de la URL.
6. Los webhooks guardan el evento crudo, responden rápido y se procesan después en la cola.

## Lo que dejamos fuera a propósito

CQRS, event sourcing, microservicios, mappers entre cada capa y una clase por caso de uso. Ninguno resuelve un problema que este sistema tenga hoy.

## Consecuencias

- ✅ Las reglas de la suscripción se prueban sin base de datos ni proveedores.
- ✅ Cambiar o sumar un proveedor externo no toca el núcleo.
- ⚠️ Dos estilos conviven en el repo. La regla para elegir es esta tabla: si un módulo CRUD empieza a tener reglas, se promueve a DDD ligero.
