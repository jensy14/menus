# Prompt 06 - Release check

## Objetivo
Decidir si un cambio está listo para release o necesita más trabajo.

## Contexto requerido
- rama y estado actual;
- diff;
- pruebas ejecutadas;
- si hay migraciones, deploy o cambios sensibles.

## Restricciones
- no dar por listo un cambio sin revisar riesgos;
- no ignorar secretos, permisos o migraciones;
- no pasar por alto rollback.

## Pasos
1. Revisar rama y diff.
2. Revisar pruebas y build.
3. Revisar riesgos de seguridad y compatibilidad.
4. Revisar deploy y rollback.
5. Emitir decisión clara.

## Formato de salida obligatorio
- Estado
- Riesgos
- Pruebas
- Bloqueos
- Decisión final

## Criterios de detenerse
- faltan validaciones;
- hay cambios sensibles sin autorización;
- no existe rollback razonable;
- el contrato o la migración no están claros.

## Validaciones
- tests;
- build;
- diff;
- secretos;
- migraciones;
- endpoints;
- logs relevantes.

## Entregables
- veredicto de release;
- riesgos aceptables o bloqueantes;
- siguiente acción.

