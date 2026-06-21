# Fase 5 - Vercel + VPS

## Resultado esperado
La app web y el panel se pueden desplegar desde la raíz del repo en Vercel, mientras el backend vive en el VPS y sigue usando el Postgres privado del stack `menus`.

## Incluye
- entrada Next en la raíz del monorepo;
- páginas ` /`, `/admin`, `/admin/kitchen` y `/menu/[code]` visibles desde Vercel;
- proxy interno `/api/backend` para hablar con el backend del VPS;
- fallback de producción al backend del VPS si no se configura `BACKEND_API_URL`;
- configuración de build local y remota compartida.

## Criterio de cierre
- `npm run typecheck` pasa.
- `npm run build` pasa desde la raíz.
- `npm run build -w @menus/web` pasa.
- Vercel puede importar el repo desde la raíz sin perder la app.
