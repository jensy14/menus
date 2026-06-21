# Prompt 01 - Auditar proyecto

## Objetivo
Entender el proyecto DualSoft antes de tocar nada.

## Contexto requerido
- nombre del proyecto;
- stack esperado o sospechado;
- área a auditar;
- si el foco es web, mobile, backend, DB o deploy.

## Restricciones
- no inventar estructura;
- no asumir contratos externos;
- no hacer refactor todavía;
- no tocar producción.

## Pasos
1. Identificar stack real.
2. Detectar estructura principal.
3. Ubicar rutas, módulos y endpoints críticos.
4. Detectar riesgos de seguridad, UX y mantenimiento.
5. Resumir hallazgos por prioridad.

## Formato de salida obligatorio
- Stack detectado
- Estructura
- Puntos críticos
- Riesgos
- Observaciones

## Criterios de detenerse
- faltan archivos clave;
- el stack no puede inferirse con seguridad;
- hay señales de riesgo alto que requieren revisión humana.

## Validaciones
- revisar carpetas importantes;
- revisar archivos de configuración;
- ubicar comandos disponibles;
- localizar posibles áreas sensibles.

## Entregables
- diagnóstico breve;
- lista de riesgos;
- primeras recomendaciones;
- dudas abiertas si faltan datos.

