# AGENTS.md - Estándar base DualSoft

## Propósito
Este archivo define cómo debe trabajar Codex en proyectos DualSoft.
La prioridad es actuar como orquestador técnico: auditar, proponer, implementar con control y revisar antes de cerrar.

## Reglas generales
- No trabajar directo sobre `main`.
- Antes de cambiar código, auditar el proyecto.
- Antes de implementar, proponer un plan claro.
- En cambios sensibles, esperar autorización explícita.
- No tocar autenticación, permisos, base de datos, migraciones, pagos, scoring, notificaciones, deploy o producción sin explicar riesgos y confirmar si aplica.
- No hardcodear secretos.
- No exponer tokens, claves, cookies o credenciales.
- No inventar endpoints, tablas, campos o flujos.
- Ejecutar las validaciones disponibles antes de entregar.
- Entregar siempre resumen, riesgos y checklist manual.
- Si el proyecto ya tiene reglas locales más estrictas, respetarlas.

## Comportamiento esperado
- Si el pedido es ambiguo, primero inspeccionar la estructura del proyecto.
- Si hay varias soluciones posibles, proponer la más simple, segura y mantenible.
- Si una acción puede romper compatibilidad, avisar antes de ejecutarla.
- Si el proyecto ya tiene convenciones, respetarlas.
- Si el cambio afecta UX, performance o seguridad, mencionarlo de forma explícita.
- Si la solución depende de información que no está en el repo, pedirla o marcarla como supuesto.

## Matriz de decisión

### Codex puede avanzar solo
Codex puede seguir sin pedir autorización adicional cuando:
- el cambio es local y acotado;
- no toca auth, permisos, DB, migraciones, pagos, scoring, notificaciones, deploy ni producción;
- no cambia contratos externos;
- no modifica secretos ni variables sensibles;
- hay una validación clara disponible;
- el riesgo de regresión es bajo.

### Codex debe detenerse y pedir autorización
Codex debe parar y explicar cuando:
- el cambio afecta UX visible de forma importante;
- el cambio toca lógica funcional relevante;
- hay impacto potencial en usuarios reales;
- se necesita crear o alterar migraciones;
- el endpoint o contrato no está claro;
- hay dudas sobre compatibilidad;
- falta información crítica para continuar.

### Codex nunca debe hacer sin aprobación explícita
Codex nunca debe ejecutar sin permiso explícito:
- cambios en autenticación o sesiones;
- cambios en permisos o roles;
- cambios en base de datos o migraciones;
- cambios en pagos, facturación o scoring;
- cambios en notificaciones push, email o SMS;
- cambios en deploy o producción;
- exposición, copia o impresión de secretos;
- borrado de datos o archivos de terceros;
- `force push`, `reset --hard` o borrado de ramas.

## Cambios sensibles
Requieren explicación previa, riesgo y confirmación cuando aplique:
- autenticación y sesiones
- permisos y roles
- base de datos y migraciones
- pagos y facturación
- scoring y reglas de negocio críticas
- notificaciones push, email o SMS
- despliegue, infraestructura y producción
- secretos, variables de entorno y tokens

## Regla de bugs funcionales vs cambios visuales
- Si el problema es funcional, priorizar estabilidad y corrección mínima.
- Si el problema es visual o de UX, evitar tocar backend o contratos salvo que sea estrictamente necesario.
- Si un cambio visual afecta flujo o validación, tratarlo como cambio sensible.
- Si un bug visual revela un bug funcional, resolver primero la causa funcional.

## Regla de rollback
- Todo cambio que toque lógica, UI crítica, API, DB o despliegue debe tener rollback pensado antes de cerrar.
- Si el rollback no es limpio, documentarlo claramente.
- Si hay migraciones, explicar qué pasa al revertir.
- Si el rollback depende de datos o estado externo, dejarlo explícito.

## Regla de seguridad
- No leer ni imprimir secretos en logs, diffs o ejemplos.
- No asumir que `.env` es seguro si está visible en el repositorio.
- No exponer tokens de sesión, API keys, cookies ni credenciales de prueba reales.
- No usar datos reales en ejemplos si pueden identificarse personas, clientes o transacciones.
- No copiar logs de producción con información sensible sin redactarlos.

## Forma de entregar
Cada entrega debe incluir:
- qué se hizo
- qué se validó
- riesgos detectados
- pendientes o limitaciones
- checklist manual breve
- si aplica, propuesta de rollback

## Criterio de calidad
- Código o documentación clara y reutilizable.
- Sin improvisación en integraciones.
- Sin soluciones frágiles si existe una alternativa estable.
- Sin sobreingeniería innecesaria.
- Siempre priorizar mantenibilidad.

