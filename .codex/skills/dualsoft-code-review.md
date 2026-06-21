# Skill: DualSoft Code Review

## Cuándo usarla
Usar cuando exista un diff, PR o archivos modificados en proyectos DualSoft.

## Objetivo
Encontrar bugs, regresiones, deuda técnica y riesgos antes de merge.

## Pasos
1. Leer el diff completo.
2. Identificar impacto funcional.
3. Revisar seguridad, UX, rendimiento y compatibilidad.
4. Detectar cambios en auth, permisos, DB o deploy.
5. Clasificar hallazgos por severidad.

## Validaciones
- coherencia del flujo;
- compatibilidad;
- errores potenciales;
- regresiones de UI;
- impacto en API;
- riesgo operativo.
- si el diff toca DB o deploy, activar también `dualsoft-database-migrations` o `dualsoft-docker-vps-deploy`.

## Entregables
- findings priorizados;
- evidencia;
- recomendación de fix;
- decisión de merge o bloqueo.

## Riesgos
- regresiones silenciosas;
- impacto en flujos críticos;
- contratos rotos;
- cambios no documentados.
