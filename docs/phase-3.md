# Fase 3 - Web Conectada

## Resultado esperado
La experiencia web ya consume el backend real y soporta el flujo del comensal y el panel restaurante.

## Incluye
- ruta QR dinámica.
- sesión anónima persistente en `localStorage`.
- menú con stories de categorías.
- feed social por platos.
- agregar al carrito.
- enviar orden.
- solicitar mesero.
- solicitar cuenta.
- likes.
- panel restaurante con métricas reales.

## Criterio de cierre
- `npm run typecheck` pasa.
- `npm run build -w @menus/web` pasa.
- la home enlaza al demo real.
- `/menu/[code]` consume API y acciones reales.
- `/admin` consume métricas reales del backend.

