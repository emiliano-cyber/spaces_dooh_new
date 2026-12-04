# 32 · Ensayo del camino B en un droplet 24.04 desechable (y el de la licencia contra DEMO)

- **Fecha de la tarjeta:** 2026-12-04 · **ADR:** 0054 (y 0032)
- **Lo corre:** una persona. **Ningún agente** entra a un servidor, y esta tarjeta
  no lleva ningún dominio, IP, token ni nombre de registro reales: van entre `<…>`.
- **Por qué existe:** lo del ADR 0054 está probado **con dobles**
  (`pruebas-instalar-hijo.sh`, `pruebas-provision.sh`, `pruebas-update.sh`,
  `scripts/actualizaciones.test.ts`). En la máquina de desarrollo no hay Docker,
  así que **nada de esto se ha visto correr en un servidor de verdad**. Esta
  tarjeta es la que lo convierte en hecho.

Cada bloque dice **dónde corre**:

- **[LOCAL]** la máquina del operador, en la raíz del repositorio, en la rama
  `feat/camino-b-instalacion` o en `main` cuando esté fusionada.
- **[PADRE]** el servidor de AS OOH, con el repositorio en la misma versión.
- **[PRUEBA]** el droplet desechable, como root.
- **[NAVEGADOR]** un navegador cualquiera.

> [!danger] Orden obligatorio: la parte 1 (licencia contra DEMO) va ANTES de dar de
> alta a un cliente de verdad por el camino B. La parte 2 se puede correr antes o
> después de la 1, pero las dos tienen que estar en verde antes del primer cliente.

---

## Parte 1 · El apagado por licencia, contra DEMO

No se reescribe aquí: el guion completo es **`docs/evidencias/ensayo-licencia-demo.txt`**.
Al 2026-12-04 **no consta que se haya corrido** (bóveda,
`vault/01-Arquitectura/modelo-instancias-soberanas.md`, «todavía sin correr»).

Lo que hay que devolver, tal como lo pide esa tarjeta:

1. Captura de la página de vencimiento con el candado cerrado.
2. Captura de la fila de DEMO en `<PADRE_URL>/flota/` con el código **8**.
3. Captura de la fila con el código **9** (licencia buena, `openssl` fuera de
   alcance: tiene que **seguir sirviendo**).

Y al final, `LICENCIA_REQUERIDA=0` otra vez en DEMO.

---

## Parte 2 · El camino B de punta a punta, en un droplet desechable

**Qué se usa:** un dominio de prueba bajo una zona que controle AS OOH
(`<dominio-prueba>`), un bucket de Spaces de prueba, un `REGISTRY_TOKEN` de solo
lectura emitido **para este ensayo** (y revocado al final: es el ensayo de D5), y
un cliente OAuth de Google de prueba con la URI de `<dominio-prueba>` (D4).

### 2.1 · El droplet [NAVEGADOR]

Panel de DigitalOcean: **Ubuntu 24.04 LTS**, 2 GB, con tu llave SSH. Anota `<IP>`.
Zona DNS: `A <dominio-prueba> -> <IP>`, **DNS only**.

### 2.2 · El token del registro, el de este ensayo [NAVEGADOR] + [LOCAL]

Según `docs/runbook-alta-de-owner.md`, «El token del registro»: **API → Tokens →
Generate New Token**, nombre `registro-ensayo-camino-b`, alcance personalizado
solo de lectura del registro.

```bash
# [LOCAL] con Docker, o en el PADRE
printf '%s' '<token>' | docker login <host-del-registro> --username '<token>' --password-stdin
#   ESPERADO: Login Succeeded
```

**Anota el nombre literal del alcance** que ofreció el panel: el runbook lo
escribió sin abrirlo.

### 2.3 · Inscribir, firmar y armar el paquete [PADRE]

Manual §6.1, §6.2 y §6.3, con `<instancia>` = `ensayo-b` y `<dominio>` =
`<dominio-prueba>`. Deja la copia de la licencia en la carpeta del panel bajo
`ensayo-b/` (§6.2, último punto).

```bash
# [PADRE] el paquete NO lleva llaves privadas ni la firma suelta
tar -tzf /tmp/paquete-space-os.tar.gz | grep -E '\.(key|pem)$|licencia\.firma' ; echo "prohibidos=$?"
#   ESPERADO: prohibidos=1  (grep no encontro nada)
tar -tzf /tmp/paquete-space-os.tar.gz | grep -E 'respaldo-diario\.sh|conexion-pg\.sh|space-os\.pub'
#   ESPERADO: las tres rutas
```

Copia al droplet de prueba el paquete, su `.sha256` y los tres archivos de la
licencia:

```bash
# [PADRE]
scp /tmp/paquete-space-os.tar.gz /tmp/paquete-space-os.sha256 \
    /tmp/licencia-ensayo-b/licencia.json /tmp/licencia-ensayo-b/licencia.firma \
    /tmp/licencia-ensayo-b/licencia.sha256 root@<IP>:/root/
```

### 2.4 · El Anexo B, tal cual [PRUEBA]

Sigue **el Anexo B del manual al pie de la letra**, como lo haría el cliente:
pasos 3, 4 (simulación) y 5 (`--confirmar`). Con `--zona-horaria America/Bogota`
a propósito, para que la zona se vea distinta de la de omisión.

Devuelve la salida completa de los pasos 4 y 5. **Lo que tiene que aparecer:**

| En la salida | Prueba que |
|---|---|
| `SIMULACION TERMINADA — NO SE TOCO NADA` en el 4 | El dry-run llega al final |
| La zona y PostgreSQL ≥ 15 comprobados antes de crear nada | B-1 |
| `login 200`, `bootstrap 201`, `INSTALACION HECHA` en el 5 | B-2 y la instalación entera |
| El primer respaldo diario hecho | D6 |

### 2.5 · Comprobaciones dentro del droplet [PRUEBA]

```bash
timedatectl show -p Timezone --value                        # ESPERADO: America/Bogota
grep -E '^(TZ|GOOGLE_OAUTH)=' /etc/space-os/app.env          # ESPERADO: TZ=America/Bogota y GOOGLE_OAUTH=1
grep -E '^(LICENCIA_DEL_PADRE|SPACES_REGION|FLOTA_REPORTE_URL)=' /etc/space-os/instancia.env
#   ESPERADO: LICENCIA_DEL_PADRE="1", SPACES_REGION con tu region, FLOTA_REPORTE_URL="<PADRE_URL>/flota/reporte"
tail -n 1 /etc/cron.d/space-os-respaldo                       # ESPERADO: 41 3 * * * root /opt/space-os/respaldo-diario.sh ...
grep -c 'primera-instalacion -> se procede' /var/log/space-os/update.log   # ESPERADO: 1 o mas (D1)
sudo -u postgres psql -d spaces -Atc "select modo, digest_instalado is not null from actualizaciones_instancia"
#   ESPERADO: aprobacion|t   (nacio en aprobacion, y aun asi quedo instalada)
docker exec -u node space-os cat /etc/space-os/licencia/licencia.json   # ESPERADO: la licencia de ensayo-b
```

Y el respaldo en el bucket de prueba (panel de Spaces o `s3cmd ls`).

### 2.6 · El Dueño entra [NAVEGADOR]

`https://<dominio-prueba>/spaces-dooh/` → **Entrar con Google** con la cuenta de
`--email`. Usa una cuenta que **no** esté en la lista de usuarios de prueba del
cliente OAuth: así se comprueba que la pantalla de consentimiento está publicada
(D4). **Captura** el tablero tras entrar.

### 2.7 · `update.sh --recrear`, de verdad [PRUEBA]

Primero el camino bueno: un cambio inocuo en `app.env`.

```bash
sed -i 's/^PALETA=.*/PALETA=verde/' /etc/space-os/app.env
/opt/space-os/update.sh --recrear; echo "recrear=$?"        # ESPERADO: recrear=0
docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' space-os | grep '^PALETA='   # ESPERADO: PALETA=verde
```

Después la vuelta atrás: un `app.env` que no deja arrancar a la aplicación.

```bash
cp /etc/space-os/app.env /root/app.env.bueno
sed -i 's#^DATABASE_URL=.*#DATABASE_URL=postgresql://nadie:nada@127.0.0.1:1/nada#' /etc/space-os/app.env
/opt/space-os/update.sh --recrear; echo "recrear=$?"        # ESPERADO: recrear=4 (volvio el de antes)
curl -s -o /dev/null -w 'version %{http_code}\n' http://127.0.0.1:3000/spaces-dooh/api/version/   # ESPERADO: version 200
cp /root/app.env.bueno /etc/space-os/app.env && chmod 600 /etc/space-os/app.env
/opt/space-os/update.sh --recrear; echo "recrear=$?"        # ESPERADO: recrear=0
```

> Si el segundo bloque **no** da 4 —por ejemplo, porque la aplicación contesta
> 200 en `/api/version/` aun sin base—, **eso es un hallazgo**: anótalo con la
> salida. Que la vuelta atrás exista no prueba que la salud mire lo bastante.

### 2.8 · El camino A con la misma versión [LOCAL] (opcional, si hay tiempo)

En un **segundo** droplet 24.04 desechable, manual §5.2 a §5.11 con
`provision-instancia.sh` y `PADRE_URL` exportado. Lo que hay que ver: la
simulación llega a «APROVISIONAMIENTO HECHO» (H4), el aprovisionamiento dice
«la instancia ya sirve» y es verdad (`version 200`, D1), y no pide
`eyes.<dominio>` ni habla de códigos de recuperación.

### 2.9 · Recoger [NAVEGADOR]

- **Revoca** el token `registro-ensayo-camino-b` (API → Tokens) y, **antes de
  destruir el droplet**, comprueba que el siguiente `update.sh` falla en el pull
  sin tocar nada más:

  ```bash
  # [PRUEBA]
  /opt/space-os/update.sh; echo "update=$?"; tail -n 5 /var/log/space-os/update.log
  #   ESPERADO: update=1, «authentication required» o similar, y la app SIGUE en 200
  ```

- Destruye los droplets de prueba, borra el registro DNS, borra el cliente OAuth
  de prueba y quita `ensayo-b` del panel.

---

## Qué devolver

1. Las tres capturas de la parte 1.
2. La salida completa de los pasos 4 y 5 del Anexo B (2.4).
3. La salida de 2.5 y de 2.7, y el nombre literal del alcance del token (2.2).
4. La captura del Dueño dentro (2.6).
5. La salida de 2.9 (revocar el token no tira la aplicación).

Con eso se puede quitar de §6.0 del manual el «falta una corrida real», y del
runbook el aviso de «no comprobado».
