# Política de ramas DualSoft

## Etapa 1: `main` + ramas `feature/*`
- `main` sigue siendo la rama base.
- Cada tarea vive en su propia rama `feature/*`.
- No se hace push directo a `main`.
- El objetivo es ordenar el trabajo sin obligar aún a un flujo complejo.

## Etapa 2: `main` + `develop` + `feature/*`
- `develop` se usa como rama de integración.
- `feature/*` nace desde `develop`.
- `main` solo recibe versiones validadas.
- Esta etapa se adopta cuando el equipo ya tiene más disciplina.

## Etapa 3: protección de `main` y PR obligatorio
- `main` protegido.
- Merge solo por PR.
- Revisión obligatoria antes de merge.
- Ideal para repos con más de una persona trabajando al mismo tiempo.

## Reglas generales
- No hacer push directo a `main`.
- No mezclar varias tareas en una sola rama si se puede evitar.
- Cada rama debe tener un único objetivo principal.
- `hotfix/*` solo para urgencias reales.
- Antes de merge, revisar diff, pruebas, riesgos y rollback.

## Convención de nombres
- `feature/login-refactor`
- `feature/admin-dashboard-filters`
- `feature/mobile-push-token`
- `hotfix/fix-payment-timeout`
- `hotfix/fix-null-session`

## Quién puede mergear
- Solo quien tenga responsabilidad sobre el área o sobre la integración final.
- Nunca por inercia.
- Si el cambio toca algo sensible, el merge necesita revisión adicional.

## Qué revisar antes de merge
- diff completo;
- pruebas ejecutadas;
- riesgos documentados;
- rollback pensado;
- impacto en auth, permisos, DB, pagos, notificaciones o deploy;
- coherencia con la rama destino.

