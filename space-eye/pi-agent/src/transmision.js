// pi-agent/src/transmision.js
// Vista en vivo. La Pi 5 no trae codificador de video por hardware y no tiene
// GStreamer, asi que NO hace WebRTC punto a punto como los telefonos: codifica
// H.264 por software y empuja el video al servidor de medios, de donde el
// dashboard lo consume.
//
//   rpicam-vid (captura + codifica)  ->  ffmpeg (solo reempaqueta a RTSP)  ->  servidor
//
// ffmpeg NO recodifica (-c copy): solo mete el H.264 en RTSP.
//
// A donde publicar lo decide el servidor y llega en el comando START_STREAM
// (ruta al azar y de un solo uso), asi el equipo no guarda ninguna credencial.
const { spawn } = require('child_process');

// Red de seguridad propia. El dashboard corta a los 3 minutos y el backend tiene
// su propio vigilante, pero si ambos fallan el equipo no puede quedarse
// transmitiendo para siempre: en LTE eso se come los datos del sitio.
const DURACION_MAX_MS = 4 * 60 * 1000;

// Bits por pixel y por cuadro con los que se calcula el caudal del video.
//
// SIN esto, rpicam-vid usa su caudal de fabrica y manda ~7 Mbps: son 50 MB por
// MINUTO de vista en vivo (medido el 17-ago contra el servidor de medios, y
// encima apuntando a una pared lisa, que es lo mas facil de comprimir). Una
// sesion de tres minutos costaba 150 MB, mas de la mitad de lo que el equipo
// gasta en todo el mes. En un sitio con modem LTE eso se lleva el plan de datos
// en una semana.
//
// 0.11 bpp deja 720p a 15 fps en ~1.5 Mbps, de sobra para decidir si la pantalla
// muestra el creativo correcto, que es para lo unico que sirve el visor.
const BITS_POR_PIXEL = 0.11;
/** Cuadros por segundo del vivo (antes 15: el movimiento se veia trabado). */
const FPS = 25;
/** Los fps con los que se calcula el caudal: el mismo de siempre. */
const FPS_DEL_CAUDAL = 15;
/**
 * Cuanto video atorado se guarda mientras la red se recupera: ~5 s a 1.5 Mbps.
 * Mas que eso no sirve: tras un corte largo del internet del sitio (Insurgentes
 * tuvo uno de 5 s) el vivo quedaria minutos atrasado. Pasado el tope se tira y
 * la imagen se recompone en el siguiente cuadro completo (cada 2 s).
 */
const COLA_MAX_BYTES = 1024 * 1024;

/**
 * rpicam-vid: captura y codifica.
 *
 * --intra = 1 fotograma clave por segundo: el navegador empieza a ver casi de
 * inmediato en vez de esperar al siguiente clave.
 *
 * --libav-format es obligatorio al escribir a la salida estandar: sin el,
 * rpicam-vid no sabe con que formato envolver el video y aborta. Va H.264
 * crudo: con mpegts (0.7.15) la Raspberry de Insurgentes nunca llego a
 * publicar, sin dejar error en el servidor. La hora de cada cuadro la pone
 * ffmpeg (ver argumentosFfmpeg).
 */
function argumentosCamara({ ancho, alto, fps, bitrate, ajustes = [], suave = true }) {
  return [
    '-t', '0', '-n',
    '--width', String(ancho), '--height', String(alto),
    '--framerate', String(fps), '--intra', String(suave ? fps * CLAVE_CADA_S : fps),
    '--bitrate', String(bitrate),
    ...ajustes,
    '--codec', 'h264', '--libav-format', 'h264', '--inline',
    ...(suave ? ['--libav-video-codec-opts', opcionesDeCaudalParejo(bitrate, fps)] : []),
    '-o', '-',
  ];
}

/**
 * CAUDAL PAREJO (14-dic-2026). Medido en Insurgentes: el cuadro completo
 * (clave) pesaba 145 KB y los demas 5 KB, 30 veces menos. La subida del sitio
 * tardaba 400-500 ms en mandar cada clave y, una vez por segundo, el video se
 * quedaba quieto y luego soltaba 5-6 cuadros de golpe: "se ve trabado".
 *
 * El tope del codificador (VBV: maxrate + bufsize) no deja que ningun cuadro
 * pese mas que ~3 cuadros promedio, asi que la clave sale en ~40 KB y el caudal
 * llega parejo. La clave cada 2 s en vez de cada 1 s deja mas bits para los
 * demas cuadros; el visor tarda a lo mucho 2 s en empezar a ver.
 *
 * preset=ultrafast: el codificador mas ligero, para que a 25 fps no se quede
 * atras. (Los cuadros que faltaban en Insurgentes eran de la red, no de esto:
 * ver la lectura sin contrapresion en `iniciar`.)
 *
 * Son opciones de libx264 (el codificador por software de la Pi 5). Las que no
 * entienda el codificador se ignoran; si rpicam-vid no acepta la bandera, la
 * transmision vuelve sola a como estaba (ver `iniciar`).
 */
const CLAVE_CADA_S = 2;
const CUADROS_DE_COLCHON = 3;
function opcionesDeCaudalParejo(bitrate, fps) {
  const b = Math.round(Number(bitrate));
  const colchon = Math.round((b / (Number(fps) || 15)) * CUADROS_DE_COLCHON);
  return `maxrate=${b};bufsize=${colchon};tune=zerolatency;preset=ultrafast`;
}

/**
 * ffmpeg: solo reempaqueta el H.264 a RTSP (-c copy).
 *
 * LA HORA DE CADA CUADRO (14-dic-2026). El H.264 crudo no la trae. Antes se le
 * ponia la hora a la que le LLEGABA a ffmpeg (-use_wallclock_as_timestamps).
 * La camara produce los cuadros parejos, cada 66.7 ms, pero el codificador por
 * software a veces se atora 200-350 ms y luego suelta 3-5 cuadros de golpe: con
 * la hora de llegada quedaban pegados -0 ms entre ellos- y el navegador hacia
 * una pausa y un brinco. Medido en Insurgentes: 4 tirones en 25 s. Ahora cada
 * cuadro lleva la hora que le toca por su NUMERO a los fps pedidos (bsf setts:
 * N/fps segundos), que es el ritmo al que rpicam-vid los saca (--framerate le
 * pone tope a la exposicion); el retraso de llegada lo absorbe el bufer del
 * navegador. Probado contra el servidor de medios con el ffmpeg de Debian 13
 * (el de la Pi) y atorones de 300 ms: 7 huecos y 28 cuadros pegados en 15 s
 * antes, 0 y 0 despues.
 *
 * NO con `-framerate` + `-fflags +genpts` solo (0.7.16): en la Pi real el video
 * llego con TODOS los cuadros en el instante 0 y el visor se quedaba quieto.
 * setts escribe la hora a mano y no depende de lo que el lector de H.264 deduzca.
 *
 * Por omision ffmpeg analiza 5 MB / 5 s del video antes de conectar con el
 * servidor: eran varios segundos de espera con la pantalla en blanco. Como el
 * formato ya se le dice y hay un fotograma clave por segundo, con analizar
 * mucho menos le sobra.
 */
function argumentosFfmpeg(publishUrl, fps = 15, { horaFija = false } = {}) {
  const f = Number(fps) || 15;
  return [
    '-hide_banner', '-loglevel', 'warning',
    '-fflags', 'nobuffer',
    '-analyzeduration', '1000000', '-probesize', '200000',
    ...(horaFija ? [] : ['-use_wallclock_as_timestamps', '1']),
    '-f', 'h264', '-framerate', String(fps), '-i', '-',
    '-c', 'copy',
    '-bsf:v', horaFija ? `setts=ts=N/(${f}*TB)` : horaQueSigueAlReloj(f),
    '-f', 'rtsp', '-rtsp_transport', 'tcp', '-pkt_size', '1200',
    publishUrl,
  ];
}

/**
 * LA HORA QUE SIGUE AL RELOJ (23-dic-2026, pi-agent 0.7.25). La hora por numero
 * de cuadro (N/fps, arriba) daba un video parejo, pero suponia que la camara
 * saca EXACTAMENTE los fps pedidos. Cuando saca menos -poca luz, otro lente u
 * otro sensor- o se tiran cuadros porque la red no da abasto, cada cuadro decia
 * ser mas temprano de lo que era, y el vivo se iba quedando atras de la
 * realidad sin parar: "se ve con desfase". Medido con el arnes de 23-dic: a 20
 * fps reales, 8 s de atraso en 20 s; con atorones de red, casi 3 s.
 *
 * Ahora cada cuadro avanza un cuadro (1/fps) desde el anterior, corregido una
 * decima de lo que se haya separado de la hora REAL de llegada. Se conserva lo
 * parejo -los cuadros que llegan de golpe no quedan pegados: nunca menos de
 * medio cuadro entre dos- y el atraso ya no se acumula: el mismo arnes da
 * ~0.2 s fijos en los dos casos.
 *
 * Si el ffmpeg del equipo no aceptara la expresion, `iniciar` vuelve sola a la
 * hora por numero de cuadro (opts.horaFija).
 */
function horaQueSigueAlReloj(fps) {
  const T = `1/(${fps}*TB)`;
  const expr = `if(N,max(PREV_OUTPTS+0.5*${T},PREV_OUTPTS+${T}+(PTS-STARTPTS-PREV_OUTPTS-${T})/10),0)`;
  // Las comas separan filtros en -bsf: dentro de la expresion van escapadas.
  return 'setts=ts=' + expr.replace(/,/g, '\\,');
}

class Transmision {
  constructor(log, cfg = {}) {
    this.log = log;
    this.cfg = cfg;
    this.camara = null;
    this.ffmpeg = null;
    this.temporizador = null;
    this.ultimoError = '';
  }

  activa() {
    return !!(this.camara || this.ffmpeg || this.reintento);
  }

  iniciar(publishUrl, opts = {}, { suave = true } = {}) {
    if (!publishUrl) throw new Error('el servidor no indico a donde publicar');
    this.detener('reemplazada');
    const desde = Date.now();
    // Para reanudar despues de una foto (ver `reanudable` y tomarYSubir).
    this.ultimo = { publishUrl, opts };

    const ancho = Number(opts.ancho || this.cfg.ancho || 1280);
    const alto = Number(opts.alto || this.cfg.alto || 720);
    const fps = Number(opts.fps || this.cfg.fps || FPS);

    // Se calcula a partir del tamano para que cambiar la resolucion no deje el
    // caudal descuadrado. Se puede fijar a mano con "stream": { "bitrate": N }
    // en config.json si un sitio necesita otra cosa.
    //
    // A 25 fps (14-dic-2026) el caudal es el MISMO que a 15: se calcula como si
    // fueran 15. Mas cuadros por el mismo caudal = movimiento fluido sin gastar
    // mas datos, y sin pasarse de la subida del sitio (en Insurgentes, ~2-3
    // Mbps: lo que causaba los tirones).
    const bitrate = Math.round(
      Number(opts.bitrate || this.cfg.bitrate) || ancho * alto * FPS_DEL_CAUDAL * BITS_POR_PIXEL
    );

    // Encuadre y color: los MISMOS que va a tener la foto. Los calcula el modulo
    // de camara y llegan aqui ya traducidos a banderas.
    //
    // Sin esto, en el dashboard se movia el zoom del sitio y la vista en vivo
    // seguia igual, y el color de la transmision seguia lavado aunque las fotos
    // ya salieran corregidas: lo que se veia en el visor no era lo que se iba a
    // fotografiar, que es justo lo que el visor tiene que servir para decidir.
    const ajustes = Array.isArray(opts.ajustesArgs) ? opts.ajustesArgs : [];

    const camara = spawn('rpicam-vid', argumentosCamara({ ancho, alto, fps, bitrate, ajustes, suave }),
      { stdio: ['ignore', 'pipe', 'pipe'] });
    this.camara = camara;

    const ffmpeg = spawn('ffmpeg', argumentosFfmpeg(publishUrl, fps, { horaFija: !!opts.horaFija }), { stdio: ['pipe', 'ignore', 'pipe'] });
    this.ffmpeg = ffmpeg;

    // Sin shell de por medio: la contrasena viaja como argumento, no por una
    // linea de comandos que habria que entrecomillar.
    //
    // SIN contrapresion (14-dic-2026): con .pipe(), cuando la red del sitio
    // perdia paquetes la subida se frenaba, el agente dejaba de leer a la
    // camara y rpicam-vid TIRABA cuadros (Insurgentes: 16-20 de 25 por
    // segundo). Como cada cuadro lleva la hora por su numero, los que faltaban
    // descuadraban el video. Ahora se lee siempre y lo atorado se guarda en
    // memoria; solo con mas de COLA_MAX_BYTES (red caida de verdad) se tira.
    camara.stdout.on('data', (trozo) => {
      if (ffmpeg.stdin.writableLength > COLA_MAX_BYTES) {
        if (!this.tirando) { this.tirando = true; this.log('transmision: la red no da abasto; se tiran datos'); }
        return;
      }
      this.tirando = false;
      ffmpeg.stdin.write(trozo);
    });
    camara.stdout.on('end', () => { try { ffmpeg.stdin.end(); } catch { /* ya cerrado */ } });
    // Si ffmpeg muere primero, la tuberia da EPIPE: se ignora y se limpia abajo.
    camara.stdout.on('error', () => {});
    ffmpeg.stdin.on('error', () => {});

    const recordarError = (origen) => (d) => {
      const t = d.toString().trim();
      if (t) this.ultimoError = `${origen}: ${t.split('\n').slice(-1)[0]}`.slice(0, 300);
    };
    camara.stderr.on('data', recordarError('camara'));
    ffmpeg.stderr.on('data', recordarError('ffmpeg'));

    // OJO con el "esVigente": al reemplazar una transmision (abrir el visor dos
    // veces, o cambiar el encuadre sin cerrarlo) se manda SIGTERM a los procesos
    // viejos y se arrancan los nuevos en el mismo instante. El aviso de muerte de
    // los viejos llega DESPUES, cuando los nuevos ya estan corriendo, y sin esta
    // comprobacion mataba a los recien nacidos: el visor se quedaba en negro y el
    // servidor de medios devolvia 404 porque nadie estaba publicando.
    const esVigente = () => this.camara === camara || this.ffmpeg === ffmpeg;

    const alMorir = (quien) => (codigo) => {
      if (!esVigente() || !this.activa()) return;
      this.log(`transmision: ${quien} termino (codigo ${codigo})${this.ultimoError ? ' — ' + this.ultimoError : ''}`);
      // La camara no acepto el caudal parejo (una rpicam-vid sin la bandera, o
      // un codificador que la rechaza): se vuelve a como estaba en vez de dejar
      // el visor en negro. Solo si murio al arrancar; despues es otra cosa.
      //
      // Y la causa mas comun no es esa: es la camara ocupada por una toma de la
      // vigilancia que empezo justo antes. Por eso el reintento espera un poco.
      if (suave && quien === 'la camara' && Date.now() - desde < 8000) {
        this.log('transmision: reintento en 2 s sin el tope de caudal');
        this.detener(null);
        this.reintento = setTimeout(() => {
          this.reintento = null;
          try { this.iniciar(publishUrl, opts, { suave: false }); } catch (e) { this.log(`transmision: no pude reintentar: ${e.message}`); }
        }, 2000);
        return;
      }
      // ffmpeg murio al arrancar con la hora que sigue al reloj: se vuelve a la
      // hora por numero de cuadro, que ya se sabe que funciona en la Pi.
      if (!opts.horaFija && quien === 'ffmpeg' && Date.now() - desde < 8000) {
        this.log('transmision: reintento en 1 s con la hora por numero de cuadro');
        this.detener(null);
        this.reintento = setTimeout(() => {
          this.reintento = null;
          try { this.iniciar(publishUrl, { ...opts, horaFija: true }, { suave }); } catch (e) { this.log(`transmision: no pude reintentar: ${e.message}`); }
        }, 1000);
        return;
      }
      this.detener('proceso terminado');
    };
    camara.on('exit', alMorir('la camara'));
    ffmpeg.on('exit', alMorir('ffmpeg'));
    camara.on('error', (e) => {
      if (!esVigente()) return;
      this.ultimoError = `no pude ejecutar rpicam-vid: ${e.message}`; this.detener('error');
    });
    ffmpeg.on('error', (e) => {
      if (!esVigente()) return;
      this.ultimoError = `no pude ejecutar ffmpeg: ${e.message}`; this.detener('error');
    });

    this.temporizador = setTimeout(() => {
      this.log('transmision: corte automatico por limite de tiempo');
      this.detener('limite de tiempo');
    }, DURACION_MAX_MS);

    const mbps = (bitrate / 1e6).toFixed(1);
    this.log(`transmision iniciada (${ancho}x${alto} @ ${fps} fps, ${mbps} Mbps ~ ${Math.round(bitrate / 8e6 * 60)} MB/min${ajustes.length ? ', con encuadre y color del sitio' : ''}${suave ? ', caudal parejo' : ''})`);
    return { ancho, alto, fps, bitrate, caudal_parejo: suave };
  }

  /**
   * Lo necesario para volver a abrir el MISMO vivo (mismo destino y encuadre)
   * despues de cortarlo para una foto. null si no hay vivo.
   */
  reanudable() {
    return this.activa() && this.ultimo ? { ...this.ultimo } : null;
  }

  detener(motivo) {
    if (this.temporizador) { clearTimeout(this.temporizador); this.temporizador = null; }
    // Un reintento pendiente se cancela si alguien detiene o reemplaza el vivo
    // (motivo null = lo detiene el propio reintento, que si debe seguir).
    if (motivo && this.reintento) { clearTimeout(this.reintento); this.reintento = null; }
    const procesos = [this.camara, this.ffmpeg].filter(Boolean);
    this.camara = null;
    this.ffmpeg = null;
    for (const p of procesos) {
      try { p.kill('SIGTERM'); } catch { /* ya murio */ }
    }
    if (procesos.length && motivo) this.log(`transmision detenida (${motivo})`);
    return procesos.length > 0;
  }
}

module.exports = { Transmision, argumentosCamara, argumentosFfmpeg, opcionesDeCaudalParejo, horaQueSigueAlReloj };
