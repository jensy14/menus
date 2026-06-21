# Prompt 05 - Corregir bugs

## Objetivo
Corregir un bug con el fix mínimo y más seguro posible.

## Contexto requerido
- síntoma exacto;
- cómo reproducirlo;
- archivos o rutas afectadas;
- si el bug es funcional, visual o de integración.

## Restricciones
- no aprovechar el bug para refactorizar de más;
- no tocar áreas sensibles sin autorización;
- no cambiar contratos sin necesidad.

## Pasos
1. Confirmar causa probable o real.
2. Aislar el alcance mínimo.
3. Aplicar el fix.
4. Validar reproducción y resolución.
5. Revisar regresiones probables.

## Formato de salida obligatorio
- Causa
- Fix aplicado
- Validación
- Riesgos
- Próximo paso

## Criterios de detenerse
- la corrección implica auth, permisos, DB, pagos, scoring o deploy;
- el síntoma no se puede reproducir con seguridad;
- el fix deja incertidumbre alta.

## Validaciones
- reproducir antes y después;
- revisar errores relacionados;
- comprobar flujo afectado;
- revisar impacto lateral.

## Entregables
- explicación clara del bug;
- fix mínimo;
- checklist para confirmar estabilidad.

