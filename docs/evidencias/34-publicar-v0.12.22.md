# 34 · Publicar v0.12.22 (vallas digitales y paquete de Space Eyes de Carlos), para correr a mano

Escrita el 2026-12-17. **La corre una persona**: Claude no empuja, no
etiqueta y no entra a los servidores. Copia cada bloque tal cual. Si un paso no
da lo que dice, **para** y pega la salida.

## 0 · Qué sale

- **SPACE OS** (la imagen de siempre, por `release.yml`):
  - Las vallas de una pantalla digital se venden por spots: varias campañas a la vez hasta llenar sus spots.
  - Cada valla digital tiene su propia pantalla en DOOHmain, y se cobra proporcional al elegir solo algunas.
  - En Space Eyes: el botón «Eliminar» de campañas, el visor en vivo con colchón y reconexión, y la luz como en el celular.
  - La vista de celular corregida en Propuestas, Vallas, campaña, Imprenta, Network, Operaciones y Space Eyes.
  - **Una migración nueva** (van 151): `20261217_vallas_pantalla_doohmain.sql`. Agrega una columna a `vallas`; no toca datos. La aplica `update.sh` sola al instalar.
- **Space Eye** (servidor aparte, imagen local en g500), paquete de Carlos `paquete/space-eyes-15-dic` (`a56ae766`):
  - Fotos que ya no se giran de más.
  - `DELETE /api/campaigns/:id`.
  - **Migración 039** (`039_campana_auto_borrada.sql`): una columna nueva, sin datos. La aplica `update-eyes.sh`.
- **Agente de Raspberry 0.7.24**: va dentro de la imagen de Space Eye. Ya está empaquetado y guardado en el repo (antes estaba guardado el 0.7.12).
- **Lo que se verificó aquí** (diario del 17/12):
  - e2e completa: 1609 en verde. Solo falla `grants-rol-app`, por falta de Docker en esta máquina.
  - 11 506 unitarias en verde.
  - Typecheck limpio. El backend de Space Eye compila.
  - pi-agent: 21/21.
  - Cuatro vueltas de validación de celular, hasta quedar limpio.
- **Lo que NO se pudo probar aquí:**
  - Construir la imagen de Space Eye: no hay Docker en esta máquina.
  - Los controles de luz de «En vivo», que solo salen con una Raspberry real (§8).
- **La DEMO no tiene Space Eye propio** (modo demostración desde el 23/11): ahí solo se instala SPACE OS.

## 1 · Antes: ¿hasta dónde llegó la v0.12.21?

En GitHub → Actions:
1. ¿Existe la etiqueta `v0.12.21` y su `release.yml` salió en verde?
2. ¿Corrió **Promover a estable** con `v0.12.21`?

Si no, no pasa nada: la v0.12.22 la incluye. Apúntalo para el §6.

## 2 · Subir a `main` (PowerShell, en esta máquina)

`main` está protegida, así que va por la rama `integra/v0-12-22`. Esa rama es igual a `main` local y va 35 commits por delante de `origin/main`, sin conflictos posibles.

```
cd C:\Users\siste\OneDrive\Desktop\spaces\spaces\spaces_dooh_new\.claude\worktrees\network-vallas
git status --short | Select-String -NotMatch desktop.ini
git log --oneline -1 integra/v0-12-22
git push origin integra/v0-12-22
```

- `git status` puede listar `docs/Movil/capturas/...`: no importa.
- El `git log` tiene que dar la punta de la rama (la de esta guía).

Abre el PR `integra/v0-12-22` → `main` y espera a que **`ci.yml` salga en verde**.
- Fusiona con **merge commit** (no squash).
- El PR de Carlos (`paquete/space-eyes-15-dic`) queda **fusionado solo** con este, porque sus commits ya van dentro. Si GitHub no lo cierra solo, ciérralo a mano.

## 3 · Etiquetar (PowerShell, con el PR fusionado)

```
git fetch origin main
git log --oneline -1 origin/main
git tag -a v0.12.22 origin/main -m "v0.12.22: vallas digitales por spots y Space Eyes del 15/12"
git push origin v0.12.22
```

Espera a que `release.yml` termine en verde: publica la imagen en `beta`.
- **Si falla al entrar al registro:** caducó el token de DigitalOcean, como el 02/12. Pon uno nuevo y vuelve a empujar la etiqueta.

## 4 · DEMO toma `beta` (bash, consola de la DEMO, 142.93.113.106)

```bash
echo ok; hostname
/opt/space-os/update.sh --dry-run
/opt/space-os/update.sh
tail -n 20 /var/log/space-os/update.log
```

- `hostname` tiene que decir `demo`.
- En la DEMO, entra con el Dueño a **Vallas**. Abre una pantalla digital con vallas, toca un cuadro y comprueba que diga «N de M spots».
- **Editar** de esa valla tiene que mostrar «Pantalla en DOOHmain» y no las tarifas.

## 5 · Promover a `estable`

GitHub → Actions → **Promover a estable** → versión `v0.12.22`.
- Guarda el resumen del run: trae el `crane copy` para volver atrás.

## 6 · g500 instala SPACE OS — es PRODUCCIÓN (159.65.221.205)

Primero confirma que estás en g500:

```bash
echo ok; hostname; grep -E '^INSTANCIA=' /etc/space-os/instancia.env
/opt/space-os/update.sh --comprobar; echo "codigo=$?"
sudo -u postgres psql -d spaces -c "select version_instalada, version_disponible, modo from actualizaciones_instancia;"
```

- Tiene que dar `codigo=0` (o 75) y `version_disponible = v0.12.22`.

En g500 → **Administración → Actualizaciones**: aprueba. Se instala sola en
15 minutos o menos. Luego:

```bash
echo ok; sudo -u postgres psql -d spaces -c "select archivo from schema_migrations where archivo in ('20261207_cambios_creativo_programados.sql','20261217_vallas_pantalla_doohmain.sql');"
sudo -u postgres psql -d spaces -c "select count(*) as vallas_con_pantalla from vallas where doohmain_pantalla is not null;"
```

- Tienen que salir **las dos** migraciones.
- El conteo da `0`, y es correcto: la columna es nueva.

## 7 · g500 instala Space Eye (bash en g500, como root)

### 7.1 Qué corre hoy, y respaldo de la configuración

```bash
echo ok; hostname
grep EYES_IMAGEN /etc/space-os/eyes.env
docker images | grep space-eye
cp -p /etc/space-os/eyes.env /etc/space-os/eyes.env.antes-0.12.22
```

**Anota la imagen actual** (`0.16.26` o `0.16.27`): es la de la vuelta atrás.
La nueva será `space-eye:0.17.0-local`.
- Tiene que ser un **nombre distinto** del de hoy: `update-eyes.sh` no recrea la API si el nombre no cambia.

### 7.2 Llevar el código de Space Eye a g500 (PowerShell, en esta máquina)

El paquete sale de `main` con `git archive`, así que lleva solo lo que está
guardado en git: sin `node_modules` ni APK, y con el agente 0.7.24 y la 039.

```
cd C:\Users\siste\OneDrive\Desktop\spaces\spaces\spaces_dooh_new\.claude\worktrees\network-vallas
git archive --format=tar.gz -o $HOME\space-eye-v0.12.22.tar.gz origin/main space-eye
scp -i $HOME\.ssh\g500 $HOME\space-eye-v0.12.22.tar.gz root@159.65.221.205:/root/
```

Haz el `git archive` **después** del §3, sobre `origin/main`.

### 7.3 Construir la imagen (bash en g500)

```bash
echo ok; cd /root && rm -rf space-eye-v0.12.22 && mkdir space-eye-v0.12.22 && tar xzf space-eye-v0.12.22.tar.gz -C space-eye-v0.12.22
cd /root/space-eye-v0.12.22/space-eye
grep '"version"' pi-agent/dist/space-eye-pi-agent.json
sha256sum pi-agent/dist/space-eye-pi-agent.tar.gz
ls backend/migrations/ | tail -3
docker build -f Dockerfile.instancia -t space-eye:0.17.0-local --build-arg VERSION=0.17.0 .
```

Comprueba antes del build:
- La versión tiene que ser `"0.7.24"`.
- La huella tiene que ser `d09d275a2264af7e74949ef7f7a2cb894b5cf1401bc8d218f53857ee66db5b65`.
- La última migración tiene que ser `039_campana_auto_borrada.sql`.

### 7.4 Apuntar a la imagen nueva y desplegar — a mano y en ese momento

```bash
echo ok; sed -i 's|^EYES_IMAGEN=.*|EYES_IMAGEN=space-eye:0.17.0-local|' /etc/space-os/eyes.env
grep EYES_IMAGEN /etc/space-os/eyes.env
/opt/space-os/update-eyes.sh
```

- `update-eyes.sh` respalda la base, aplica las migraciones que falten (la 039 y, si no estaban, de la 034 a la 038) y cambia de versión.
- **No lo dejes para el cron de las 4:27 AM.**

### 7.5 Comprobar

```bash
echo ok; docker ps | grep -i eye
```

- Tiene que salir la API con el nombre `space-eye:0.17.0-local`. Si sale un hash suelto, sigue la imagen vieja.

En la base de Space Eye:

```sql
SELECT * FROM _migrations ORDER BY 1 DESC LIMIT 3;   -- debe aparecer 039_campana_auto_borrada.sql
SHOW COLUMNS FROM device_creatives LIKE 'sin_campana_auto';
```

En el navegador, en g500 → **Space Eyes → Campañas**: cada tarjeta tiene
«Eliminar». Ábrelo y **cancela**: no borres una campaña real para probar.

## 8 · Las Raspberry (después del §7, avisar a Carlos)

Las de g500 están en 0.7.11. Carlos las actualiza:

1. Ficha de **Manuel Dublán** → pestaña **Equipo** → **Actualizar**. Espera a que diga **0.7.24**.
2. **En vivo**: toca la pantalla del espectacular y mueve el sol si hace falta.
3. **Fijar encuadre** y toma una foto. Repítelo de noche.

**Hacen falta los dos lados** (§6 y §7): sin el SPACE OS nuevo, el punto de
luz no se guarda.

## 9 · Vigilar y volver atrás

- Vigila 1 hora.
- **SPACE OS vuelve atrás** si falla el login, o si no cargan Inicio, Campañas o Vallas.
  - Se vuelve con el `crane copy` del §5 a la versión anterior, y se aprueba en g500.
  - La columna nueva de `vallas` se queda; la versión anterior no la lee. **No la borres a mano.**
- **Space Eye vuelve atrás** con su copia:

  ```bash
  cp /etc/space-os/eyes.env.antes-0.12.22 /etc/space-os/eyes.env
  /opt/space-os/update-eyes.sh
  ```

  - La columna de la 039 se queda y el código viejo no la usa.
  - `update-eyes.sh` no respalda las fotos (volumen `space-eyes_fotos`). Este cambio no las toca.
- **Lo que no deshace la vuelta atrás:** una campaña de Space Eyes que alguien haya borrado con «Eliminar» se queda borrada.

## 10 · Al terminar

Pásame:
- la hora de instalación en g500 de SPACE OS y de Space Eye;
- la salida del §6 (las dos migraciones) y del §7.5;
- la versión que marque la Raspberry de Manuel Dublán tras el §8.

Con eso cierro el diario y la memoria.
