# Acciones prohibidas sin autorización explícita

- Hacer `force push`.
- Borrar ramas remotas sin autorización.
- Hacer `reset --hard` sin autorización.
- Borrar migraciones existentes.
- Modificar producción directamente.
- Borrar datos reales.
- Exponer secretos, tokens, llaves o cookies.
- Imprimir tokens o credenciales en logs.
- Hardcodear credenciales en código o documentación.
- Cambiar autenticación o sesiones.
- Cambiar permisos o roles.
- Tocar pagos o facturación.
- Tocar scoring o reglas de negocio críticas.
- Tocar notificaciones push, email o SMS.
- Tocar base de datos o migraciones sin avisar.
- Cambiar contratos API sin revisión previa.
- Hacer deploy sin autorización.
- Hacer push directo a `main`.
- Borrar código o archivos ajenos sin justificación.
- Actualizar dependencias de forma masiva sin plan y validación.

## Qué puede hacerse con autorización
Con autorización explícita, Codex puede:
- preparar un plan de cambio;
- modificar código o configuración afectada;
- crear migraciones o scripts necesarios;
- proponer rollback;
- ejecutar validaciones;
- documentar impacto y riesgos.

