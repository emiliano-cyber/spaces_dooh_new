# 35 · Publicar v0.12.23 (paquete de Space Eyes de Jose, agente 0.7.25), para correr a mano

Escrita el 2026-12-23. **La corre una persona**: Claude no empuja, no
etiqueta y no entra a los servidores. Copia cada bloque tal cual. Si un paso no
da lo que dice, **para** y pega la salida.

## 0 · Qué sale

- **SPACE OS** (la imagen de siempre, por `release.yml`). Solo cambia el panel de Space Eyes:
  - Dispositivos aparece al instante y recuerda el filtro de cada usuario.
  - Borrar varias fotos de una vez, en galería y en comprobantes.
  - La foto tomada desde el vivo se abre en grande en cuanto llega.
  - El vivo trae menos retraso y el sol de la luz ya no se traba.
  - **Sin migraciones nuevas**: siguen siendo 151.
- **Space Eye** (servidor aparte, imagen local en g500), paquete de Jose `paquete/space-eyes-15-dic` (`c1395425`):
  - `GET /api/photos/ultimas` (la última foto de cada equipo) y `POST /api/photos/borrar` (varias de una vez).
  - **Borrar fotos respeta la empresa**: antes una llave podía borrar fotos de otra instancia.
  - Dispositivos más rápido: el último estado de cada equipo se busca con `LEFT JOIN LATERAL`. **Pide MySQL 8.0.14 o mayor** (§7.1).
  - Los correos de falla traen la foto de evidencia y la hora de México. No hace falta configurar nada nuevo.
  - **Sin migraciones nuevas**: sigue en la 039.
- **Agente de Raspberry 0.7.25**: va dentro de la imagen de Space Eye y ya está empaquetado en el repo. Corrige el atraso del vivo. Si el ffmpeg de la Pi no acepta el cambio, vuelve solo al método anterior.
- **Lo que se verificó aquí** (diario del 23/12):
  - Typecheck limpio. 11 527 unitarias en verde.
    - La primera corrida salió con un fallo que no se alcanzó a ver; la segunda, sin cambiar nada, salió toda verde.
  - El backend de Space Eye compila. pi-agent 22/22. Panel de Space Eye 32/32.
  - Las notas de v0.12.23 pasan `scripts/verificar-novedades.mjs`.
  - Revisado a mano: el borrado filtra por dueño, la ruta nueva está en la lista blanca de llaves y los índices que usan las consultas nuevas existen desde la 001.
- **Lo que NO se pudo probar aquí:**
  - Las e2e (este cambio no toca sesión, tenant ni dinero de SPACE OS).
  - Construir la imagen de Space Eye: no hay Docker en esta máquina.
  - El navegador y una Raspberry real (§8).
- **La DEMO no tiene Space Eye propio** (modo demostración desde el 23/11): ahí solo se instala SPACE OS.

## 1 · Antes: ¿hasta dónde llegó la v0.12.22?

Hasta el 18/12, la v0.12.22 estaba en la DEMO, pero faltaban estable, g500 y las Raspberry. Revisa:

1. GitHub → Actions: ¿corrió **Promover a estable** con `v0.12.22`?
2. En g500, ¿se instalaron SPACE OS v0.12.22 y Space Eye `space-eye:0.17.0-local` (guía 34, §6 y §7)?
3. ¿Qué versión marcan las Raspberry de g500 (0.7.11 o 0.7.24)?

Si algo de eso no se hizo, no pasa nada: la v0.12.23 lo incluye todo.
- **Pero si Space Eye de g500 sigue antes de la 0.17.0**, esta instalación también le aplica la **migración 039**. `update-eyes.sh` lo hace solo; tenlo en cuenta en el §7.5.
- Apunta las respuestas: el §7.1 y el §9 las usan.

## 2 · Subir a `main` (PowerShell, en esta máquina)

`main` está protegida, así que va por la rama `integra/v0-12-23`. Esa rama es igual a `main` local y va por delante de `origin/main`, sin conflictos posibles.

Lleva:
- los 9 commits de Jose;
- los ejemplos de vallas de la DEMO del 18/12 (un script y un SQL en `docs/datos`; no entran en la imagen);
- las notas de la v0.12.23, esta guía y el diario.

```
cd C:\Users\siste\OneDrive\Desktop\spaces\spaces\spaces_dooh_new\.claude\worktrees\network-vallas
git status --short | Select-String -NotMatch desktop.ini
git log --oneline -1 integra/v0-12-23
git push origin integra/v0-12-23
```

- El `git log` tiene que dar la punta de la rama (el commit que trae esta guía).

Abre el PR `integra/v0-12-23` → `main` y espera a que **`ci.yml` salga en verde**.
- Fusiona con **merge commit** (no squash).
- El PR de Jose (`paquete/space-eyes-15-dic`) queda **fusionado solo** con este, porque sus commits ya van dentro. Si GitHub no lo cierra solo, ciérralo a mano.
- **No fusiones primero el de Jose**: le faltan las notas de la versión, y `release.yml` para sin ellas.

## 3 · Etiquetar (PowerShell, con el PR fusionado)

**Etiqueta el merge del PR, no antes.** El 17/12 la `v0.12.22` se creó antes del PR, cayó en el commit equivocado y «Promover» salió rojo.

```
git fetch origin main
git log --oneline -1 origin/main
git tag -a v0.12.23 origin/main -m "v0.12.23: Space Eyes del 23/12 y agente de Raspberry 0.7.25"
git push origin v0.12.23
```

- El `git log` tiene que dar **el merge del PR del §2** («Merge pull request #… from emiliano-cyber/integra/v0-12-23»). Si da otra cosa, **para**.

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
- En la DEMO, entra con el Dueño a **Space Eyes → Dispositivos**. La lista tiene que salir con sus miniaturas.
  - La DEMO es de demostración y no tiene Space Eye propio: aquí solo se comprueba que el panel nuevo carga.

## 5 · Promover a `estable`

GitHub → Actions → **Promover a estable** → versión `v0.12.23`.
- Guarda el resumen del run: trae el `crane copy` para volver atrás.

## 6 · g500 instala SPACE OS — es PRODUCCIÓN (159.65.221.205)

Primero confirma que estás en g500:

```bash
echo ok; hostname; grep -E '^INSTANCIA=' /etc/space-os/instancia.env
/opt/space-os/update.sh --comprobar; echo "codigo=$?"
sudo -u postgres psql -d spaces -c "select version_instalada, version_disponible, modo from actualizaciones_instancia;"
```

- Tiene que dar `codigo=0` (o 75) y `version_disponible = v0.12.23`.

En g500 → **Administración → Actualizaciones**: aprueba. Se instala sola en
15 minutos o menos.
- Esta versión no trae migraciones de SPACE OS.
- Si la v0.12.22 no estaba instalada (§1), se aplica también la `20261217_vallas_pantalla_doohmain.sql`. Compruébalo:

```bash
echo ok; sudo -u postgres psql -d spaces -c "select archivo from schema_migrations where archivo = '20261217_vallas_pantalla_doohmain.sql';"
sudo -u postgres psql -d spaces -c "select version_instalada from actualizaciones_instancia;"
```

- Tiene que salir la migración y `version_instalada = v0.12.23`.

**Instala el §7 enseguida.** Con SPACE OS nuevo y Space Eye viejo, la lista de Dispositivos vuelve sola a cómo cargaba antes, así que no se rompe. Pero «Eliminar las elegidas» falla hasta que esté el §7.

## 7 · g500 instala Space Eye (bash en g500, como root)

### 7.1 Qué corre hoy, MySQL y respaldo de la configuración

```bash
echo ok; hostname
grep EYES_IMAGEN /etc/space-os/eyes.env
docker images | grep space-eye
docker exec "$(docker ps --format '{{.Names}}' | grep -i mysql | head -1)" mysqld --version
cp -p /etc/space-os/eyes.env /etc/space-os/eyes.env.antes-0.12.23
```

- **Anota la imagen actual** (`0.17.0-local`, o `0.16.2x` si la guía 34 no llegó a g500): es la de la vuelta atrás.
- **MySQL tiene que ser 8.0.14 o mayor** (`Ver 8.0.x` con x ≥ 14, o 8.4). Si es menor, **para**: la lista de Dispositivos del servidor nuevo fallaría. Pásame la salida.
- La nueva será `space-eye:0.17.1-local`. Tiene que ser un **nombre distinto** del de hoy: `update-eyes.sh` no recrea la API si el nombre no cambia.

### 7.2 Llevar el código de Space Eye a g500 (PowerShell, en esta máquina)

El paquete sale de `main` con `git archive`, así que lleva solo lo que está
guardado en git: sin `node_modules` ni APK, y con el agente 0.7.25.

```
cd C:\Users\siste\OneDrive\Desktop\spaces\spaces\spaces_dooh_new\.claude\worktrees\network-vallas
git fetch origin main
git archive --format=tar.gz -o $HOME\space-eye-v0.12.23.tar.gz origin/main space-eye
scp -i $HOME\.ssh\g500 $HOME\space-eye-v0.12.23.tar.gz root@159.65.221.205:/root/
```

Haz el `git archive` **después** del §3, sobre `origin/main`.

### 7.3 Construir la imagen (bash en g500)

```bash
echo ok; cd /root && rm -rf space-eye-v0.12.23 && mkdir space-eye-v0.12.23 && tar xzf space-eye-v0.12.23.tar.gz -C space-eye-v0.12.23
cd /root/space-eye-v0.12.23/space-eye
grep '"version"' pi-agent/dist/space-eye-pi-agent.json
sha256sum pi-agent/dist/space-eye-pi-agent.tar.gz
ls backend/migrations/ | tail -3
docker build -f Dockerfile.instancia -t space-eye:0.17.1-local --build-arg VERSION=0.17.1 .
```

Comprueba antes del build:
- La versión tiene que ser `"0.7.25"`.
- La huella tiene que ser `2db270a8ae0db4f4577c4dbc6759f06c2f5ceb8f5c2b0424b994beb1c6ae9553`.
- La última migración tiene que ser `039_campana_auto_borrada.sql`.

### 7.4 Apuntar a la imagen nueva y desplegar, a mano y en ese momento

```bash
echo ok; sed -i 's|^EYES_IMAGEN=.*|EYES_IMAGEN=space-eye:0.17.1-local|' /etc/space-os/eyes.env
grep EYES_IMAGEN /etc/space-os/eyes.env
/opt/space-os/update-eyes.sh
```

- `update-eyes.sh` respalda la base, aplica las migraciones que falten (ninguna si ya estaba la 0.17.0; la 039 si no) y cambia de versión.
- **No lo dejes para el cron de las 4:27 AM.**

### 7.5 Comprobar

```bash
echo ok; docker ps | grep -i eye
```

- Tiene que salir la API con el nombre `space-eye:0.17.1-local`. Si sale un hash suelto, sigue la imagen vieja.

En la base de Space Eye:

```sql
SELECT * FROM _migrations ORDER BY 1 DESC LIMIT 3;   -- la última, 039_campana_auto_borrada.sql
```

En el navegador, en g500 → **Space Eyes**:
1. **Dispositivos**: la lista sale enseguida, **con miniaturas** en cada equipo que tenga fotos.
2. Cambia el filtro, sal y vuelve a entrar: el filtro sigue puesto.
3. **Galería**: elige **dos fotos de prueba** (tómalas antes con «Foto ya» si hace falta) y bórralas con «Eliminar las elegidas». **No borres comprobantes reales para probar.**

## 8 · Las Raspberry (después del §7, avisar a Carlos)

Carlos las actualiza:

1. Ficha de **Manuel Dublán** → pestaña **Equipo** → **Actualizar**. Espera a que diga **0.7.25**.
2. **En vivo**: comprueba que la hora del cuadro vaya con el reloj real y que el retraso sea corto. Mueve el sol de la luz: no se tiene que trabar.
3. **Toma una foto desde el vivo**: tiene que abrirse en grande al llegar.
4. Si el vivo sale igual que antes, puede ser que el ffmpeg de la Pi no aceptó el cambio y volvió solo al método anterior. Pásame los registros de la pestaña **Equipo**.

**Hacen falta los dos lados** (§6 y §7).
- Si la guía 34 no llegó a g500, aquí también entra lo de la v0.12.22: el punto de luz, «Eliminar» en campañas y las fotos sin girar de más.

## 9 · Vigilar y volver atrás

- Vigila 1 hora.
- **SPACE OS vuelve atrás** si falla el login, o si no cargan Inicio, Campañas o Space Eyes.
  - Se vuelve con el `crane copy` del §5 a la v0.12.22, y se aprueba en g500.
  - Esta versión no trae migraciones de SPACE OS, así que no queda nada en la base.
- **Space Eye vuelve atrás** con su copia:

  ```bash
  cp /etc/space-os/eyes.env.antes-0.12.23 /etc/space-os/eyes.env
  /opt/space-os/update-eyes.sh
  ```

  - Sin migraciones nuevas: la base queda igual.
  - Con Space Eye viejo y SPACE OS nuevo, Dispositivos sigue cargando, solo que más lento, como antes.
- **Las Raspberry** pueden quedarse en 0.7.25 aunque Space Eye vuelva atrás.
- **Lo que no deshace la vuelta atrás:** las fotos borradas con «Eliminar las elegidas» se quedan borradas. `update-eyes.sh` no respalda las fotos (volumen `space-eyes_fotos`).

## 10 · Al terminar

Pásame:
- la hora de instalación en g500 de SPACE OS y de Space Eye;
- la salida del §7.1 (sobre todo la versión de MySQL) y la del §7.5;
- la versión que marque la Raspberry de Manuel Dublán tras el §8, y cómo se ve el vivo.

Con eso cierro el diario y la memoria.
