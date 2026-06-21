# Menus Platform

Plataforma SaaS de menús digitales sociales para restaurantes y food parks.

## Objetivo del MVP
- Acceso por QR sin login.
- Web app con descarga opcional.
- Feed visual tipo red social.
- Carrito y orden por mesa.
- Llamada al mesero.
- Solicitud de cuenta.
- Likes a platos.
- Panel del restaurante.
- Super admin SaaS.

## Estructura inicial
- `apps/web`: experiencia del comensal y panel del restaurante.
- `apps/api`: contrato API del MVP.
- `packages/shared`: tipos y datos compartidos.
- `apps/api/prisma`: contrato de base de datos.
- `docs`: alcance, UX y contratos.

## Fase 1
La fase 1 deja lista la base del producto:
- alcance del MVP cerrado;
- modelo de datos inicial;
- contrato API inicial;
- propuesta de UX;
- scaffold técnico monorepo;
- Docker para desarrollo local.

## Fase 2
La fase 2 conecta el backend con PostgreSQL y Prisma 7:
- `prisma.config.ts` centraliza la conexión;
- el cliente Prisma se regenera automáticamente antes de `dev` y `typecheck`;
- existe una migración inicial en `apps/api/prisma/migrations/0001_init`;
- el seed crea un restaurante demo, mesas, QR, menú y actividad base.

## Fase 3
La fase 3 conecta la web real con el API:
- ruta QR dinámica en `/menu/[code]`;
- sesión anónima por mesa;
- carrito, orden, like y solicitudes al mesero;
- panel restaurante con métricas vivas;
- landing principal con acceso al demo.

## Fase 4
La fase 4 añade operación de cocina y servicio:
- tablero de cocina en `/admin/kitchen`;
- estados de órdenes para avanzar la cola operativa;
- gestión de solicitudes del mesero y de cuenta;
- ETA básico de salida según carga de pedidos;
- vista inicial lista para staff con refresco automático.

## Fase 5
La fase 5 deja la arquitectura lista para Vercel + VPS:
- la web usa `/api/backend` como proxy estable;
- el backend del VPS es el único que toca PostgreSQL;
- `BACKEND_API_URL` define a qué backend apunta el frontend;
- el despliegue local y remoto comparten el mismo contrato de API.
- el repo expone una entrada Next en la raíz para que Vercel no dependa de seleccionar `apps/web` manualmente.

## Variables de despliegue
- `NEXT_PUBLIC_API_URL=/api/backend`
- `BACKEND_API_URL=http://5.161.245.224:4000`
- `DATABASE_URL=postgresql://menus:<password>@menus_postgres:5432/menus?schema=public`

## Comandos
- `npm install`
- `npm run dev:web`
- `npm run dev:api`
- `npm run typecheck`
- `docker compose up --build`
- `npm run db:generate`
- `npm run db:seed`
