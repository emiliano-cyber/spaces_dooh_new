---
tipo: estudio
estado: en-curso
actualizado: 2026-12-07
tags: [campanas, creativos, doohmain, programado, estudio]
archivos:
  - apps/web/lib/cambio-programado.ts
  - apps/web/lib/actualizar-campana.ts
  - apps/web/lib/server/barrido-doohmain.ts
  - apps/web/lib/server/db.ts
  - apps/web/components/demo/campanas/ActualizarCampana.tsx
---

# Cambio de creativo programado (07/12, estudio y núcleo)

Pedido del dueño el 07/12: «actualizar campaña con horario, para que se pueda
añadir el creativo mañana o en un tiempo de horas». Es «Actualizar campaña»
([[comercial-propuestas-campanas]], 18/11) a una hora futura, sin que nadie
tenga que estar ahí.

> [!important] Cambia una decisión del 01/12
> El 01/12 el dueño eligió **solo recordatorio** para el cambio de arte en
> campañas largas («no calendario automático ni cambio solo»). Este pedido
> abre el cambio solo, pero **programado por una persona**: no hay calendario
> de cambios automáticos. El recordatorio se queda como está.

## Qué hay hecho (rama `feat/cambio-creativo-programado`)

- **El motor que corre sin nadie:** `lib/server/barrido-doohmain.ts`, que
  `instrumentation.ts` arranca dentro del proceso (en `main` local desde el
  07/12, para pausar lo terminado). El cambio programado se cuelga de ahí.
- **El núcleo puro** `lib/cambio-programado.ts`, con 12 pruebas (rojo visto, 3
  mutantes cazados):
  - `revisarHoraProgramada`: no en el pasado, no a menos de 10 min (para eso
    está «Actualizar» ahora), y dentro de las fechas de la campaña **contadas en
    la zona del negocio** (las 23:30 del último día en México ya son el día
    siguiente en UTC).
  - `cambiosParaEjecutar`: los pendientes cuya hora llegó, el más viejo
    primero, **uno por campaña por vuelta** (dos republicaciones a la vez se
    pisarían).
  - `planAlEjecutar`: lo que se corre a la hora con lo que sigue existiendo.
    Si alguien borró el creativo **nuevo** mientras esperaba, no se corre nada:
    quitar el viejo dejaría la pantalla vacía.
  - `estadoTrasIntento`: 3 intentos y luego `FALLIDO`.

## Cómo se parte (para reusar lo que ya funciona)

1. **Al programar** (la ventana de «Actualizar campaña» con un «¿Cuándo?»:
   «Ahora» o fecha y hora):
   - se **suben** los creativos nuevos y se dejan **PENDIENTES**: así no salen
     antes de hora, porque la republicación solo manda aprobados;
   - se guarda qué se quita, qué se aprueba, la hora y quién lo decidió.
2. **A la hora**, el barrido corre `ejecutarActualizacion` con ese plan y sin
   nada que subir. Es el mismo orden eliminar → aprobar → publicar de
   «Actualizar campaña», sin código nuevo de orden.

**Por qué no lo hace DOOHmain solo:**
- Sus fechas son de **día** (`start_date`, `end_date`), y la franja
  (`start_time`/`end_time`) se repite cada día.
- «Mañana desde el inicio del día» sí se podría con fechas, pero «hoy a las
  15:00» no.
- Un solo camino para los dos casos es más simple que dos.

## Lo que falta, y por qué es ROJO

> [!danger] R2 · los pasos no pueden correr sin sesión tal como están
> Eliminar, aprobar y publicar usan `q()`. `q()` toma la empresa **de la
> sesión de la petición** (`contextoDeRequest` en `lib/server/db.ts`). En el
> barrido no hay petición: sin empresa, la RLS devuelve **cero filas sin
> error**. Es la trampa que ya pasó dos veces.
>
> El camino es dar a `db.ts` un **contexto de empresa para trabajo en segundo
> plano** (`AsyncLocalStorage`):
> - `conEmpresa(tenant, autor, fn)`;
> - `contextoDeRequest` lo mira antes que la sesión.
>
> Así eliminar, aprobar y publicar corren igual que con una persona y quedan
> anotados a nombre de quien programó. Toca un archivo de alto contacto y la
> RLS: **necesita aprobación** y e2e.

Además:
- **Migración** (R3): tabla `cambios_creativo_programados`, con estas columnas:
  - `tenant_id`, `campana_id`;
  - `ejecutar_en timestamptz`;
  - `eliminar uuid[]`, `aprobar uuid[]`;
  - `estado`, `intentos`;
  - `creado_por`, `resultado jsonb`.

  Lleva RLS como las demás.
- **Rutas:**
  - `POST /api/campanas/[id]/cambios-programados` programa, solo Dueño o
    Administrador, como aprobar en la ficha;
  - `GET` lista;
  - `DELETE …/[cambioId]` cancela.
- **El barrido** revisa los programados **cada minuto**: es una consulta
  barata. Pausar lo terminado sigue cada 16 min.
- **Ventana:**
  - el «¿Cuándo?» en `ActualizarCampana.tsx`;
  - en la ficha, «Cambio programado para el 8 dic, 9:00 · Cancelar»;
  - textos en es/en/it/pt.
- **Avisos:** al hacerse o al fallar, aviso (y correo) a quien lo programó, y
  entrada en la bitácora de la campaña.

## Decisiones del dueño (abiertas)

1. **Puntualidad.** Con revisión cada minuto, el cambio llega a más tardar unos
   2 minutos después de la hora. Si el servidor está reiniciando justo a esa
   hora, ¿se hace en cuanto vuelve, o se descarta si va más de N minutos tarde?
2. **Quién programa.** ¿Solo Dueño y Administrador, como aprobar en la ficha,
   o también el vendedor de la campaña?
3. **Si falla** (DOOHmain no contesta), se propone reintentar 3 veces y después
   avisar a quien lo programó, dejando el creativo viejo al aire. ¿Así, o
   avisar también al Dueño?
4. **Impresos.** Esto es para digitales: en un impreso el cambio lo hace la
   imprenta y el recordatorio del 01/12 ya lo cubre. ¿De acuerdo?
