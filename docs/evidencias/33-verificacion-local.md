# 33 · Verificación local de la v0.12.19, antes de empujarla

Medido el **2026-12-07** en esta máquina, sobre la rama `integra/v0-12-19`
con las notas, la bitácora y esta guía ya escritas. El árbol es el mismo que se
empuja: solo falta el commit que trae este archivo.

## Qué lleva la rama

- La pausa en DOOHmain al terminar, con su barrido periódico.
- El cambio de creativo a una hora, con los arreglos vistos en Chrome.
- Las licencias para vender (H3–H8).
- El instalador en el servidor del cliente (camino B).
- La fusión de `origin/main` (PR #125, v0.12.18). **No cambió ningún archivo**:
  solo sirve para que el PR entre sin conflictos.
- Una migración nueva: `20261207_cambios_creativo_programados.sql`.
  - Va **150** migraciones, **82** tablas y **199** endpoints (`node scripts/recuentos.mjs`).

## Resultados

| Qué | Resultado |
|---|---|
| `npm run typecheck` | limpio |
| Unitarias (`vitest run`) | **11 455 en verde**, 527 archivos, 1 omitida |
| `npm run build` | compila (`BUILD_ID` `xSJwCiCdtG4aXNOgHQtcS`) |
| e2e (`npm run test:e2e`, Postgres portátil en el 5433) | **1593 en verde**, 21 omitidas, **1 en rojo** |
| `node scripts/verificar-novedades.mjs v0.12.19` | 3 entradas, código 0 |

**La única roja es `grants-rol-app.e2e.test.ts`**, la que levanta un Postgres
en Docker (`docker run`). Esta máquina no tiene Docker. Es el mismo fallo de
entorno de siempre y no dice nada del código. **El CI de GitHub sí tiene Docker**,
así que esa prueba se mide allí, en el PR.

`aislamiento.e2e.test.ts` pasa sin tocarse.

## Lo que NO se midió aquí

- Publicar en DOOHmain real desde un cambio programado. El paso que publica es
  el mismo de «Actualizar campaña» ahora.
- Nada en la DEMO ni en g500: eso es la guía 33, §4–§7.b, y la corre una persona.
