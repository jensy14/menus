# Skill: DualSoft Docker VPS Deploy

## Cuándo usarla
Usar cuando haya Docker, docker compose, VPS Linux, Nginx/Proxy, variables de entorno, certificados SSL, logs, backups, build, restart seguro, health checks, rollback, permisos, puertos, volúmenes o despliegue de backend, frontend, Odoo, Node, Python o Laravel.

## Objetivo
Revisar y ejecutar despliegues en VPS Linux con control operativo, minimizando riesgo en producción.

## Qué revisar antes de tocar despliegue
- entorno real;
- servicios activos;
- contenedores y compose;
- puertos expuestos;
- volúmenes persistentes;
- variables de entorno;
- certificado SSL;
- logs actuales;
- backup disponible;
- plan de rollback.

## Reglas estrictas
- No tocar producción sin autorización.
- No reiniciar servicios críticos sin avisar.
- No borrar volúmenes.
- No correr `docker system prune` agresivo sin autorización.
- No exponer puertos innecesarios.
- No imprimir secretos en logs.
- No modificar `.env` productivo sin backup.
- No hacer deploy sin plan de rollback.
- No mezclar staging y producción.

## Qué revisar por componente
- Docker y docker compose: servicios, redes, volúmenes, health checks.
- VPS Linux: puertos, permisos, procesos, disco, memoria.
- Nginx/Proxy: rutas, upstreams, SSL, headers y redirección.
- Backend: arranque, migraciones, variables, logs y health.
- Frontend: build, assets, rutas, cache y serving.
- Odoo si aplica: workers, addons, base de datos, proxy y reinicio controlado.
- Node/Python/Laravel si aplica: dependencias, runtime, build y arranque.

## Qué revisar antes de deploy
- backup de datos y configuración;
- rama o artefacto correcto;
- variables de entorno listas;
- puertos correctos;
- servicio destino identificado;
- impacto en usuarios;
- ventana de despliegue si aplica.

## Qué revisar después de deploy
- estado de contenedores;
- logs;
- health checks;
- acceso web;
- SSL;
- puertos;
- funcionamiento de backend y frontend;
- integridad del servicio principal.

## Validaciones
- build exitoso;
- restart controlado;
- endpoint o página principal responde;
- no hay errores críticos en logs;
- servicios dependientes siguen funcionando;
- rollback sigue siendo posible.

## Qué nunca hacer sin autorización
- reiniciar producción sin aviso;
- borrar volúmenes;
- hacer prune agresivo;
- tocar `.env` productivo sin backup;
- abrir puertos sin necesidad;
- mover staging sobre producción;
- desplegar sin rollback;
- ignorar errores de health check.

## Formato obligatorio de salida
1. Diagnóstico del entorno.
2. Servicios detectados.
3. Riesgos.
4. Plan de deploy.
5. Plan de rollback.
6. Comandos propuestos.
7. Validaciones.
8. Checklist post-deploy.
9. Recomendación final.

## Diagnóstico del entorno
- tipo de VPS o hosting;
- stack detectado;
- estado de Docker y proxy;
- estado del SSL;
- estado de los puertos.

## Servicios detectados
- contenedores activos;
- base de datos;
- frontend;
- backend;
- proxy;
- tareas auxiliares.

## Riesgos
- caída de servicio;
- puertos mal expuestos;
- variables faltantes;
- build fallido;
- SSL roto;
- rollback incompleto.

## Plan de deploy
- preparar backup;
- validar entorno;
- desplegar componente por componente;
- reiniciar en orden seguro;
- verificar salud.

## Plan de rollback
- qué servicio revertir;
- orden de reversión;
- si vuelve la imagen anterior o el artefacto previo;
- validación posterior.

## Comandos propuestos
- `docker compose ps`
- `docker compose logs`
- `docker compose up -d --build`
- `docker compose restart`
- comandos específicos del stack si aplican

## Checklist post-deploy
- [ ] Backup confirmado.
- [ ] Servicios levantados.
- [ ] Logs sin errores críticos.
- [ ] SSL OK.
- [ ] Puertos correctos.
- [ ] Frontend responde.
- [ ] Backend responde.
- [ ] Rollback disponible.

## Recomendación final
- desplegar;
- desplegar con cautela;
- no desplegar todavía.

