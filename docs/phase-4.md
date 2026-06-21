# Fase 4 - Cocina y Servicio

## Resultado esperado
El panel del restaurante ya cubre la operación diaria de cocina y atención de mesas.

## Incluye
- tablero de cocina en tiempo real;
- agrupación de pedidos por estado;
- avance de estados de pedido;
- lista de solicitudes activas al mesero;
- resolución de llamadas y cuentas desde el panel;
- refresco automático del tablero;
- ETA básico según la cola activa.

## Criterio de cierre
- `npm run typecheck` pasa.
- `npm run build -w @menus/web` pasa.
- `/admin/kitchen` carga el tablero.
- la API expone `GET /v1/admin/kitchen`.
- el panel refleja órdenes y solicitudes activas.
