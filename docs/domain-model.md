# Modelo de Dominio MVP

## Entidades SaaS
- `tenants`: cliente SaaS.
- `subscriptions`: plan y facturación.
- `users`: usuarios internos.
- `roles`: permisos por tipo de usuario.
- `memberships`: relación usuario/tenant.

## Entidades operativas
- `venues`: restaurante, food park o nodo padre.
- `areas`: zonas físicas.
- `tables`: mesas.
- `qr_codes`: acceso público por mesa.
- `guest_sessions`: sesión anónima por QR.

## Menú
- `menu_categories`: categorías visuales.
- `menu_items`: platos.
- `menu_item_media`: fotos y video.
- `menu_item_allergens`: alérgenos e información importante.

## Venta y servicio
- `carts`: carrito activo.
- `cart_items`: items del carrito.
- `orders`: pedido enviado.
- `order_items`: detalle por plato.
- `waiter_requests`: llamada al mesero o cuenta.
- `item_likes`: likes por plato.

## Relaciones clave
- Un `tenant` tiene uno o varios `venues`.
- Un `venue` tiene `areas` y `tables`.
- Cada `table` genera un `qr_code`.
- Un `qr_code` abre una `guest_session`.
- Una `guest_session` puede crear `cart`, `orders`, `waiter_requests` y `item_likes`.
- Un `venue` agrupa `menu_categories` y `menu_items`.

