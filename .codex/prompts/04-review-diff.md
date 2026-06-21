# Prompt 04 - Revisar diff

## Objetivo
Revisar un diff como revisor senior DualSoft.

## Contexto requerido
- diff o archivos modificados;
- área funcional afectada;
- si el cambio toca UI, API, DB, auth o deploy.

## Restricciones
- no suavizar hallazgos;
- no revisar solo superficialmente;
- no asumir que el cambio está bien si no hay pruebas.

## Pasos
1. Leer el diff completo.
2. Identificar bugs y regresiones.
3. Buscar riesgos de seguridad y mantenimiento.
4. Revisar UX y performance si aplica.
5. Priorizar hallazgos por severidad.

## Formato de salida obligatorio
- Hallazgo
- Severidad
- Evidencia
- Riesgo
- Recomendación

## Criterios de detenerse
- el diff toca áreas sensibles sin autorización;
- hay señales de datos expuestos;
- el cambio rompe compatibilidad claramente.

## Validaciones
- coherencia lógica;
- impacto funcional;
- manejo de errores;
- seguridad básica;
- reversibilidad.

## Entregables
- findings priorizados;
- resumen ejecutivo;
- recomendación de merge o bloqueo.

