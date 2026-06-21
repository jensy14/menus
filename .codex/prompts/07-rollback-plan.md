# Prompt 07 - Rollback plan

## Objetivo
Definir un rollback seguro y realista para el cambio.

## Contexto requerido
- qué se cambió;
- qué ramas o releases están involucradas;
- si hay DB, migraciones o deploy;
- si existen dependencias externas.

## Restricciones
- no asumir rollback perfecto si no lo es;
- no ocultar dependencia de datos;
- no omitir impacto lateral.

## Pasos
1. Identificar qué se revierte.
2. Definir orden de reversión.
3. Detectar impactos en datos o estado.
4. Añadir validaciones posteriores.
5. Señalar límites del rollback.

## Formato de salida obligatorio
- Qué se revierte
- Orden
- Impacto esperado
- Riesgos
- Validaciones posteriores

## Criterios de detenerse
- el rollback no es limpio;
- hay datos ya transformados;
- existe riesgo de pérdida de información;
- hay dependencia externa crítica.

## Validaciones
- integridad del estado;
- reversión de código;
- reversión de migraciones si aplica;
- comportamiento post-rollback.

## Entregables
- plan de rollback;
- limitaciones;
- checklist de ejecución.

