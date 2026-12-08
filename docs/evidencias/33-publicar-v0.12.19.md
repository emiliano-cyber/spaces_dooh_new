# 33 · Publicar v0.12.19 (pausa en DOOHmain al terminar y cambio de creativo a una hora), para correr a mano

Escrita el 2026-12-07. **La corre una persona**: Claude no empuja, no
etiqueta y no entra a los servidores. Copia cada bloque tal cual. Si un paso no
da lo que dice, **para** y pega la salida.

> **Avance:** §2 `git push` hecho el 2026-12-08 (`origin/integra/v0-12-19` = `3019edf3`).
> Sigue: el PR del §2 y el §3.

## 0 · Qué sale

- **Lo que se ve en la aplicación:**
  - Una campaña que termina se pone en pausa sola en DOOHmain.
  - Al extender la campaña, vuelve a salir.
  - La ficha dice «Terminó, sigue activa en DOOHmain» y tiene el botón Pausar.

  Se probó contra DOOHmain real (`adv_004`) el 07/12: 5 de 5.
  - **Cambiar el creativo a una hora**: «Actualizar campaña» → «¿Cuándo?» →
    «A una hora». A esa hora se hace solo, sin nadie conectado. Lo programan
    el Dueño y el Administrador. Más de 1 h tarde se descarta, y si falla se
    avisa a quien lo programó y al Dueño.

    Probado en Chrome el 07/12 con DOOHmain apagado (detalle en el diario del
    07/12). **No se probó publicando en DOOHmain real**: el paso que publica es
    el mismo de «Actualizar campaña ahora», que sí se usa en g500.
- **Lo que no se ve en la aplicación (scripts y herramientas):**
  - El instalador en el servidor del cliente (camino B, ADR 0054).
  - `firmar-licencia` pide la frase de paso por la terminal.
  - Los arreglos H3–H8 de `update.sh` y del alta.
  - Nada de esto entra a la imagen: viven en el PADRE o en el servidor de cada
    instancia.
- **Una migración nueva** (van 150): `20261207_cambios_creativo_programados.sql`.
  - Crea una tabla nueva, con su RLS. No toca ninguna tabla que ya exista.
  - La aplica `update.sh` solo al instalar.
- **No se copia el `update.sh` nuevo a g500 ni a la DEMO en esta guía.** El que
  tienen sirve para instalar la versión. Si algún día se copia, antes hay que
  medir `digest_instalado` (Anexo C del manual de instalación).

## 1 · Antes: ¿llegó la v0.12.18?

En GitHub → Actions:
1. ¿`release.yml` de `v0.12.18` salió en verde?
2. ¿Corrió **Promover a estable** con `v0.12.18`?

Si no, no pasa nada: la v0.12.19 la incluye. Solo apúntalo para el §6.

## 2 · Subir a `main` (PowerShell, en esta máquina)

`main` está **protegida**, así que va por una rama y un PR.

```
cd C:\Users\siste\OneDrive\Desktop\spaces\spaces\spaces_dooh_new\.claude\worktrees\network-vallas
git status --short | Select-String -NotMatch desktop.ini
git log --oneline -1 integra/v0-12-19
git push origin integra/v0-12-19
```

Abre el PR `integra/v0-12-19` → `main` y espera a que **`ci.yml` salga en
verde**.
- En rojo: **para** y pega el error.
- Ya se midió aquí que el typecheck pasa: se arregló hoy, llevaba roto desde
  el 04/12.
- La rama ya trae la fusión del PR #125, así que el PR no tiene conflictos
  con `main`.
- Lo que se midió aquí sobre esta misma rama, antes de empujarla, está en
  `docs/evidencias/33-verificacion-local.md`.

Fusiona el PR con **merge commit** (no squash).

## 3 · Etiquetar (PowerShell, con el PR fusionado)

```
git fetch origin main
git log --oneline -1 origin/main
git tag -a v0.12.19 origin/main -m "v0.12.19: pausa en DOOHmain al terminar y cambio de creativo a una hora"
git push origin v0.12.19
```

Espera a que `release.yml` termine en verde: publica la imagen en `beta`.
- **Si falla al entrar al registro:** el token de DigitalOcean caducó otra vez,
  como el 02/12. Pon uno nuevo y vuelve a empujar la etiqueta.

## 4 · DEMO toma `beta` (bash, consola de la DEMO)

La DEMO está en modo `automatica` (guía 31, D5), así que instala sola.

```bash
echo ok; /opt/space-os/update.sh --dry-run
/opt/space-os/update.sh
tail -n 20 /var/log/space-os/update.log
```

En la DEMO, entra y abre una campaña de DOOH: tiene que verse el bloque de
DOOHmain igual que antes. La DEMO no publica en DOOHmain real.

## 5 · Promover a `estable`

GitHub → Actions → **Promover a estable** → versión `v0.12.19`.
- Guarda el resumen del run: trae el `crane copy` para volver atrás.

## 6 · g500 instala (bash en g500 + panel) — es PRODUCCIÓN

Primero confirma que estás en g500:

```bash
echo ok; hostname; grep -E '^INSTANCIA=' /etc/space-os/instancia.env
/opt/space-os/update.sh --comprobar; echo "codigo=$?"
sudo -u postgres psql -d spaces -c "select version_instalada, version_disponible, modo from actualizaciones_instancia;"
```

- Tiene que dar `codigo=0` (o 75) y `version_disponible = v0.12.19`.
- Si g500 estaba en una versión anterior a la v0.12.18, salta directo y se
  lleva lo de en medio, incluidas las migraciones de la v0.12.17 y la v0.12.18
  si no se habían aplicado.

En g500 → **Administración → Actualizaciones**: aprueba. Se instala sola en
15 minutos o menos.

## 7 · Comprobar en g500 (lo que motivó esta versión)

1. Las campañas que terminaron y seguían al aire:

   ```bash
   echo ok; sudo -u postgres psql -d spaces -c "
   select c.folio, c.nombre, c.fecha_fin, cr.nombre as creativo
     from campanas c
     join creatividades cr on cr.campana_id = c.id
     join doohmain_remote_campaigns rc on rc.version = cr.id::text and rc.auth is not null
    where c.fecha_fin < current_date order by c.fecha_fin desc limit 20;"
   ```

2. La revisión corre sola un minuto después de que arranca la versión nueva,
   y luego cada 16 minutos. Para adelantarla, entra a SPACE OS de g500 con un
   usuario que vea **Comercial**.
3. Espera un minuto y mira la bitácora:

   ```bash
   echo ok; sudo -u postgres psql -d spaces -c "
   select \"timestamp\", entidad from acciones
    where accion = 'Creativo pausado en DOOHmain al terminar su campaña'
    order by \"timestamp\" desc limit 20;"
   ```

   Tiene que salir una fila por cada creativo del paso 1 que DOOHmain tenía
   activo.
4. En el panel de DOOHmain, esas campañas tienen que estar en **pausa**.
5. Abre una de esas campañas en SPACE OS: el bloque de DOOHmain dice «En
   pausa».

## 7.b · Comprobar en g500 el cambio de creativo a una hora

1. La migración entró:

   ```bash
   echo ok; sudo -u postgres psql -d spaces -c "select count(*) from cambios_creativo_programados;"
   ```

   Tiene que dar `0`, no un error de «no existe».
2. En SPACE OS de g500, con el Dueño, abre una campaña digital con la
   publicación aprobada → **Actualizar campaña**. Tiene que salir **¿Cuándo?**
   con «Ahora» y «A una hora».
   - **No programes nada en una campaña real de un cliente.** Para verlo
     andar de punta a punta, usa una campaña de prueba en DOOHmain (como la
     de `adv_004`) a 15 minutos, y bórrala al terminar.
3. A la hora, la bitácora:

   ```bash
   echo ok; sudo -u postgres psql -d spaces -c "
   select estado, ejecutar_en, resultado from cambios_creativo_programados
    order by creado_en desc limit 5;"
   ```

   `HECHO` es lo bueno. `PENDIENTE` con «(intento 1 de 3)» quiere decir que
   DOOHmain no contestó: lo reintenta solo cada minuto.

## 8 · Vigilar y volver atrás

- Vigila 1 hora.
- **Vuelve atrás si:**
  - falla el login;
  - no carga Inicio o Campañas;
  - se pausa algo que **no** terminó (una campaña con fecha de fin de hoy o
    posterior).

  Para volver: el `crane copy` del §5 a `v0.12.18` y apruébala en g500.
  - La tabla nueva **se queda** en la base. No estorba: la v0.12.18 no la
    conoce ni la lee.
  - **No la borres a mano.** Al volver a la v0.12.19, el registro de
    migraciones ya la da por aplicada.
  - Un cambio programado que quedara pendiente **no se ejecuta** en la
    v0.12.18: avisa a quien lo programó para que lo haga a mano.
- **Lo que no deshace la vuelta atrás:** lo que ya se pausó en DOOHmain sigue
  en pausa. Se reanuda desde la ficha (Reanudar) o en el panel de DOOHmain.

## 8.b · La rama de Space Eye de Carlos (aparte, no entra en esta versión)

`space-eye/campanas-automaticas` va 2 commits por delante de su rama en
GitHub (los arreglos del 07/12: `d5f908d9` y `f3118dca`). Se sube aparte:

```
git push origin space-eye/campanas-automaticas
```

- Cuando se abra su PR a `main` **después** de fusionar esta versión, GitHub
  marcará un conflicto en `docs/Registro_Cambios.md`: las dos ramas agregan
  entradas arriba. **Se conservan las dos**. No hay otro archivo en conflicto
  (medido con `git merge-tree` el 07/12).
- Cómo se instala está en `docs/desplegar-campanas-automaticas-space-eye.md`.

## 9 · Al terminar

Pásame:
- la hora de instalación en g500;
- la salida del §7.1 y del §7.3;
- la del §7.b.1 (y la del §7.b.3, si programaste un cambio de prueba).

Con eso cierro el diario y el tablero.

**Pendiente aparte:** borrar en el panel de DOOHmain la campaña de prueba
finalizada en `adv_004` («… - Prueba SPACE OS pausa al terminar»).
