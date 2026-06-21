# Fase 2 - Persistencia Backend

## Resultado esperado
El backend deja de ser mock y pasa a operar sobre PostgreSQL con Prisma 7.

## Incluye
- `prisma.config.ts` con la conexión del entorno.
- esquema Prisma validado.
- cliente Prisma generado en `src/generated/prisma`.
- rutas públicas y admin respaldadas por DB.
- seed repetible con restaurante demo.
- migración inicial SQL.
- CORS para conectar web y API en desarrollo.

## Flujos ya respaldados
- leer QR por mesa.
- abrir sesión anónima.
- consultar menú por venue.
- agregar platos al carrito.
- enviar orden.
- llamar mesero.
- solicitar cuenta.
- like a plato.
- ver métricas básicas del panel.

## Criterio de cierre
- `npm run typecheck` pasa.
- `npm run build -w @menus/web` pasa.
- Prisma genera cliente sin intervención manual.
- La migración inicial existe.
- El seed puede repetirse sin romper el estado.

