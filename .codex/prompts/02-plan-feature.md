# Prompt 02 - Plan de feature

## Objetivo
Diseñar un plan de implementación antes de modificar código.

## Contexto requerido
- descripción exacta de la feature;
- área afectada;
- criterios de éxito;
- si toca UI, API, DB o auth;
- si hay archivos ya identificados.

## Restricciones
- no crear alcance extra;
- no tocar áreas sensibles sin explicarlo;
- no planear cambios que dependan de supuestos no verificados.

## Pasos
1. Definir alcance mínimo.
2. Identificar archivos o módulos.
3. Estimar riesgos.
4. Definir validaciones.
5. Marcar puntos de autorización.

## Formato de salida obligatorio
- Alcance
- Archivos o módulos
- Orden de ejecución
- Riesgos
- Validaciones
- Decisión requerida

## Criterios de detenerse
- el cambio implica auth, permisos, DB, pagos, scoring, notificaciones o deploy;
- faltan definiciones funcionales;
- el impacto es demasiado amplio para un cambio seguro.

## Validaciones
- coherencia del flujo;
- compatibilidad;
- impacto en usuarios;
- reversibilidad.

## Entregables
- plan operativo;
- checklist de ejecución;
- puntos de revisión;
- decisión sugerida antes de implementar.

