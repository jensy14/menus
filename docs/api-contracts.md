# Contrato API Inicial

## Público
- `GET /health`
- `GET /v1/public/qr/:code`
- `GET /v1/public/venues/:venueId/menu`
- `POST /v1/public/sessions`
- `POST /v1/public/carts/:sessionId/items`
- `POST /v1/public/orders`
- `POST /v1/public/waiter-requests`
- `POST /v1/public/items/:itemId/likes`

## Admin restaurante
- `GET /v1/admin/overview`
- `GET /v1/admin/orders`
- `GET /v1/admin/tables`
- `GET /v1/admin/menu`

## Super admin
- `GET /v1/super-admin/tenants`
- `GET /v1/super-admin/subscriptions`
- `GET /v1/super-admin/venues`

## Respuesta estándar
```json
{
  "success": true,
  "data": {}
}
```

## Reglas
- No inventar `tenant_id`.
- El `qr_code` identifica la mesa y el contexto del venue.
- El comensal no necesita cuenta en fase 1.
- Toda orden debe registrar `sessionId`, `tableId` y `venueId`.

