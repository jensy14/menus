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

## Comandos
- `npm install`
- `npm run dev:web`
- `npm run dev:api`
- `npm run typecheck`
- `docker compose up --build`

