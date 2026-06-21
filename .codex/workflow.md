# Workflow DualSoft

## Objetivo
Este flujo sirve para que el programador orqueste el trabajo y Codex apoye la ejecución sin saltarse control ni revisión.

## Flujo simple actual para equipos que todavía usan `main`
1. Crear issue o nota de tarea.
2. Auditar el proyecto.
3. Pedir plan a Codex.
4. Validar si hay cambios sensibles.
5. Crear una rama de trabajo desde `main`.
6. Implementar.
7. Revisar diff.
8. Ejecutar pruebas.
9. Abrir PR si el repo ya lo usa o dejar cambios listos para revisión.
10. Merge solo cuando el resultado esté validado.

### Cómo trabajar en esta etapa
- El programador decide prioridades.
- Codex propone y ejecuta solo lo autorizado.
- Si la empresa aún no usa `develop`, no hace falta forzar el cambio en una sola tarea.
- El primer objetivo es dejar trazabilidad y disciplina de ramas.

## Flujo recomendado con `main` + `develop` + `feature`
1. Issue.
2. Crear `feature/*` desde `develop`.
3. Auditar.
4. Pedir plan.
5. Autorizar cambios sensibles si existen.
6. Implementar.
7. Revisar diff.
8. Probar.
9. Abrir PR hacia `develop`.
10. Merge a `develop`.
11. Pasar a `main` solo desde una versión validada.

## Migración gradual
- Etapa 1: usar `main` y ramas `feature/*`.
- Etapa 2: crear `develop` como integración.
- Etapa 3: proteger `main` y exigir PR.
- Etapa 4: reservar `hotfix/*` para urgencias reales.

## Qué hace el programador
- define el objetivo;
- decide el alcance;
- aprueba cambios sensibles;
- valida el resultado;
- decide si se abre PR, se corrige o se difiere.

## Qué hace Codex
- audita el estado actual;
- propone plan;
- identifica riesgos;
- implementa cambios autorizados;
- revisa diff;
- sugiere pruebas y rollback.

## Cuándo ocurre cada cosa
- Issue: cuando hay una necesidad clara o un bug reproducible.
- Branch: antes de tocar código.
- Plan: después de auditar y antes de implementar.
- Autorización: antes de tocar áreas sensibles o de alto impacto.
- Revisión de diff: después de implementar y antes de cerrar.
- PR: cuando el cambio está listo para revisión humana.
- Merge: solo con validación suficiente.

