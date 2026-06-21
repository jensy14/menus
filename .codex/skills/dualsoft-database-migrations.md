# Skill: DualSoft Database Migrations

## Cuándo usarla
Usar cuando haya cambios en PostgreSQL, MySQL, migraciones de backend, migraciones de Odoo si aplica, seeders, índices, constraints, relaciones, integridad o datos existentes.

## Objetivo
Revisar y ejecutar cambios de base de datos con control, minimizando riesgo sobre datos reales, API, frontend y móvil.

## Qué revisar antes de tocar base de datos
- esquema actual;
- relaciones críticas;
- constraints;
- índices existentes;
- datos ya presentes;
- dependencias en API, web y móvil;
- compatibilidad con dev, staging y producción;
- necesidad real del cambio;
- si existe backup reciente.

## Reglas estrictas
- No borrar columnas o tablas sin autorización explícita.
- No tocar producción sin backup y aprobación.
- No ejecutar migraciones destructivas sin plan de rollback.
- No modificar datos reales sin autorización.
- No cambiar relaciones críticas sin revisar impacto en API, web y móvil.
- No inventar migraciones.
- No ocultar errores de migración.

## Qué revisar por tipo de base de datos
- PostgreSQL: tipos, constraints, índices, locks, migraciones reversibles.
- MySQL: tipos, índices, FK, collation si aplica, impacto en tablas grandes.
- Odoo si aplica: módulos, upgrades, campos, vistas, dependencias y compatibilidad.

## Qué revisar antes de aplicar
- backup disponible;
- entorno afectado identificado;
- impacto en lectura y escritura;
- compatibilidad con datos existentes;
- si el cambio rompe consultas o contratos;
- si hay seeders o scripts relacionados;
- si existe una ruta de rollback viable.

## Qué revisar después de aplicar
- integridad de datos;
- existencia de registros esperados;
- consultas principales;
- errores de aplicación;
- compatibilidad con API y UI;
- logs de migración;
- performance básica si cambió una relación o índice.

## Validaciones antes y después
- revisar esquema antes;
- comparar estado previo y posterior;
- probar inserción, lectura, actualización y borrado si aplica;
- validar que no se rompió auth, UI o integraciones;
- confirmar que la migración no dejó inconsistencias.

## Qué nunca hacer sin autorización
- borrar datos reales;
- borrar tablas o columnas;
- ejecutar `DROP` o cambios destructivos;
- reescribir datos productivos;
- cambiar relaciones críticas sin aviso;
- correr migraciones en producción sin aprobación;
- ignorar un error de migración;
- asumir rollback inexistente.

## Formato obligatorio de salida
1. Diagnóstico.
2. Riesgos.
3. Plan de migración.
4. Plan de rollback.
5. Validaciones.
6. Checklist manual.
7. Recomendación final.

## Diagnóstico
- estado actual del esquema;
- alcance real del cambio;
- dependencias técnicas y funcionales;
- compatibilidad con datos existentes.

## Riesgos
- pérdida de datos;
- bloqueo de tablas;
- rotura de consultas;
- regresiones en API o frontend;
- problemas de rollback.

## Plan de migración
- secuencia exacta de cambios;
- orden de ejecución;
- entorno donde probar primero;
- decisión de aplicar o no aplicar en producción.

## Plan de rollback
- qué se revierte;
- orden de reversión;
- si se requiere restaurar backup;
- impacto esperado al revertir.

## Checklist manual
- [ ] Backup confirmado.
- [ ] Entorno identificado.
- [ ] Relaciones revisadas.
- [ ] Índices revisados.
- [ ] Validación de datos existentes.
- [ ] Validación de API/UI si aplica.
- [ ] Rollback posible.

## Recomendación final
- aplicar;
- aplicar con cautela;
- no aplicar todavía.

