---
tipo: modulo
estado: verificado
actualizado: 2026-12-07
tags: [campanas, creativos, doohmain, programado, rls]
archivos:
  - apps/web/lib/cambio-programado.ts
  - apps/web/lib/actualizar-campana.ts
  - apps/web/lib/server/contexto-fondo.ts
  - apps/web/lib/server/tenant.ts
  - apps/web/lib/server/creativos-acciones.ts
  - apps/web/lib/server/cambios-programados.ts
  - apps/web/lib/server/cambios-programados-repo.ts
  - apps/web/lib/server/cambios-programados-controller.ts
  - apps/web/lib/server/barrido-doohmain.ts
  - apps/web/app/api/campanas/[id]/cambios-programados/route.ts
  - apps/web/app/api/campanas/[id]/cambios-programados/[cambioId]/route.ts
  - apps/web/components/demo/campanas/ActualizarCampana.tsx
  - apps/web/components/demo/campanas/CambiosProgramadosCampana.tsx
  - db/migrations/20261207_cambios_creativo_programados.sql
---

# Cambio de creativo programado (07/12)

Pedido del dueño el 07/12: «actualizar campaña con horario, para que se pueda
añadir el creativo mañana o en un tiempo de horas». Es «Actualizar campaña»
([[comercial-propuestas-campanas]], 18/11) a una hora futura, sin que nadie
tenga que estar ahí.

> [!important] Cambia una decisión del 01/12
> El 01/12 el dueño eligió **solo recordatorio** para el cambio de arte en
> campañas largas. Esto abre el cambio solo, pero **programado por una persona**:
> no hay calendario de cambios automáticos. El recordatorio sigue igual.

## Cómo se usa

- En la ficha → **Actualizar campaña** → **¿Cuándo?**:
  - **Ahora**: como siempre.
  - **A una hora**: con fecha y hora.
- Programan solo el **Dueño** y el **Administrador** (decisión del dueño): son
  los que aprueban creativos en la ficha, y programar es aprobar a una hora.
- La lista «Cambios de creativo programados» sale en la ficha, dentro de
  Creativos (`CambiosProgramadosCampana.tsx`):
  - los pendientes, con **Cancelar**;
  - los 3 últimos resueltos, con qué pasó.

## Cómo funciona

1. **Al programar**:
   - Los creativos nuevos se **suben ya** y quedan **PENDIENTES**: así no
     salen antes de hora, porque la republicación solo manda aprobados.
   - Se guarda en `cambios_creativo_programados`: qué se quita, qué se
     aprueba, la hora y quién.
   - El controlador valida antes de guardar:
     - publicación APROBADA y campaña digital;
     - la hora: ni pasada, ni a menos de 10 min, ni fuera de la campaña, con
       el día contado **en la zona del negocio**;
     - los creativos son de esa campaña, los que se aprueban están PENDIENTES,
       y queda al menos uno aprobado.
2. **A la hora**:
   - El barrido del proceso (`barrido-doohmain.ts`, arrancado por
     `instrumentation.ts`) llama a `correrCambiosProgramados` **cada minuto**,
     por todas las empresas.
   - Corre aunque DOOHmain esté apagado, y nunca dos vueltas a la vez.
   - Ejecuta `ejecutarActualizacion`: el mismo orden eliminar → aprobar →
     publicar de «Actualizar», sin nada que subir.

## Las guardas (y el fallo que evita cada una)

| Guarda | Fallo que evita |
|---|---|
| `conEmpresa` + `tenantActual`/`autorActual` lo miran antes que la sesión (R2) | Sin petición, `q()` daba **cero filas sin error** |
| `reclamarIntento` (suma 1 solo si sigue PENDIENTE con los intentos leídos) | Correr el mismo cambio dos veces |
| Más de 1 h tarde → **DESCARTADO** sin correr (decisión del dueño) | Un cambio que entra horas después de lo pactado |
| Quien lo programó, releído hoy: activo y Dueño/Administrador | Aprobar a nombre de quien ya no puede |
| El creativo nuevo ya no existe → FALLIDO **sin quitar el viejo** | Dejar la pantalla vacía |
| DOOHmain falla → PENDIENTE; al 3.er intento FALLIDO | Rendirse a la primera, o reintentar para siempre |
| La pantalla revisa la hora con la misma regla (`revisarHoraLocal`) **antes de subir nada** | Subir el creativo nuevo y que luego el servidor rechace la hora: quedaba pendiente y sin cambio (visto en el navegador el 07/12) |

- **Avisos** (decisión del dueño):
  - **DESCARTADO o FALLIDO**: aviso en la campana y correo a quien lo programó
    y a los Dueños. No se repite el correo a quien ya lo recibe por su
    suscripción a avisos de campañas.
  - **HECHO**: aviso en la campana y bitácora.
- Los títulos de los avisos son fijos (`notificaciones.programado.*`) para que
  se traduzcan. El motivo exacto queda en la ficha (`resultado`).

## Lo que se movió para que esto funcione

- **Las rutas de aprobar, dar de baja y volver a publicar** ahora llaman a
  `creativos-acciones.ts`. La lógica se movió tal cual, con sus comentarios, y
  el barrido usa las mismas funciones, a nombre de quien programó.
- **`registrarAccion`** acepta `AutorAccion` (`id` y `nombre`), no toda la sesión.
- **`contexto-fondo.ts`** guarda el contexto en `AsyncLocalStorage` sobre
  `globalThis`: el bundle de `instrumentation.ts` y el de las rutas son
  compilaciones distintas.

## Límites

- La hora se elige en el navegador de quien programa (su zona). El día de la
  campaña se valida en la zona del negocio.
- Al cancelar, los creativos subidos para el cambio se quedan PENDIENTES en la
  campaña: se borran aparte si no se van a usar.
- Solo campañas digitales: en un impreso el cambio lo hace la imprenta, y el
  recordatorio del 01/12 ya lo cubre.
