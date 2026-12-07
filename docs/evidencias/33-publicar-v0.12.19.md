# 33 · Publicar v0.12.19 (la pausa en DOOHmain al terminar), para correr a mano

Escrita el 2026-12-07. **La corre una persona**: Claude no empuja, no
etiqueta y no entra a los servidores. Copia cada bloque tal cual. Si un paso no
da lo que dice, **para** y pega la salida.

## 0 · Qué sale

- **Lo que se ve en la aplicación:**
  - Una campaña que termina se pone en pausa sola en DOOHmain.
  - Al extender la campaña, vuelve a salir.
  - La ficha dice «Terminó, sigue activa en DOOHmain» y tiene el botón Pausar.

  Se probó contra DOOHmain real (`adv_004`) el 07/12: 5 de 5.
- **Lo que no se ve en la aplicación (scripts y herramientas):**
  - El instalador en el servidor del cliente (camino B, ADR 0054).
  - `firmar-licencia` pide la frase de paso por la terminal.
  - Los arreglos H3–H8 de `update.sh` y del alta.
  - Nada de esto entra a la imagen: viven en el PADRE o en el servidor de cada
    instancia.
- **Sin migraciones nuevas** (siguen 149). No hay que mirar la base antes.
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
git log --oneline -1 integra/v0-12-19
git push origin integra/v0-12-19
```

Abre el PR `integra/v0-12-19` → `main` y espera a que **`ci.yml` salga en
verde**.
- En rojo: **para** y pega el error.
- Ya se midió aquí que el typecheck pasa: se arregló hoy, llevaba roto desde
  el 04/12.

Fusiona el PR con **merge commit** (no squash).

## 3 · Etiquetar (PowerShell, con el PR fusionado)

```
git fetch origin main
git log --oneline -1 origin/main
git tag -a v0.12.19 origin/main -m "v0.12.19: pausa en DOOHmain al terminar la campana"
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

## 8 · Vigilar y volver atrás

- Vigila 1 hora.
- **Vuelve atrás si:**
  - falla el login;
  - no carga Inicio o Campañas;
  - se pausa algo que **no** terminó (una campaña con fecha de fin de hoy o
    posterior).

  Para volver: el `crane copy` del §5 a `v0.12.18` y apruébala en g500. Sin
  migraciones, la base no se toca.
- **Lo que no deshace la vuelta atrás:** lo que ya se pausó en DOOHmain sigue
  en pausa. Se reanuda desde la ficha (Reanudar) o en el panel de DOOHmain.

## 9 · Al terminar

Pásame:
- la hora de instalación en g500;
- la salida del §7.1 y del §7.3.

Con eso cierro el diario y el tablero.

**Pendiente aparte:** borrar en el panel de DOOHmain la campaña de prueba
finalizada en `adv_004` («… - Prueba SPACE OS pausa al terminar»).
