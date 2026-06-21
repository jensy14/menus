# Checklist general de entrega

## Git y diff
- [ ] `git status` limpio o con cambios explicados.
- [ ] `git diff` revisado completo.
- [ ] Los archivos modificados están identificados.
- [ ] La rama usada es la correcta.
- [ ] No hay cambios accidentales fuera de alcance.

## Validaciones técnicas
- [ ] Typecheck ejecutado si aplica.
- [ ] Lint ejecutado si aplica.
- [ ] Tests ejecutados si aplica.
- [ ] Build ejecutado si aplica.
- [ ] Errores de consola o logs revisados.

## Seguridad
- [ ] No se expusieron secretos.
- [ ] No se imprimieron tokens ni credenciales.
- [ ] Variables de entorno revisadas si aplica.
- [ ] No se modificaron auth, permisos o producción sin autorización.
- [ ] Contratos API revisados si aplica.

## Base de datos y migraciones
- [ ] Migraciones revisadas si aplica.
- [ ] Impacto en datos evaluado si aplica.
- [ ] Plan de rollback considerado.

## Pruebas manuales
- [ ] Caso principal verificado manualmente.
- [ ] Casos borde básicos revisados.
- [ ] Estados de error validados.
- [ ] Flujos críticos probados.

## Checklist por tipo de trabajo

### Mobile
- [ ] Layout correcto en móvil.
- [ ] Touch targets correctos.
- [ ] Navegación estable.
- [ ] Push o permisos validados si aplica.

### Web / Admin
- [ ] UI consistente.
- [ ] Responsive revisado.
- [ ] Formularios validados.
- [ ] Estados vacíos y de carga cubiertos.

### Backend
- [ ] Endpoint o servicio validado.
- [ ] Respuesta consistente.
- [ ] Códigos de error correctos.
- [ ] Inputs validados.

### Deploy
- [ ] Variables de entorno verificadas.
- [ ] Healthcheck o logs revisados.
- [ ] Staging validado si existe.
- [ ] Rollback documentado.

## Cierre
- [ ] Se documentó el cambio.
- [ ] Se preparó el resumen para el equipo.
- [ ] Se dejó checklist manual para QA o revisión humana.

