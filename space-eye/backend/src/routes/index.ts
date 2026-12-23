// backend/src/routes/index.ts
import { copiarEdicionAV1, soloEnV1, estado as estadoDelEspejo } from '../utils/espejo';
import { Router } from 'express';
import { asyncRouter } from '../utils/asyncRouter';
import multer from 'multer';
import { requireUser, requireDevice, requireRole, requireWorker } from '../middleware/auth';
import * as auth from '../controllers/auth.controller';
import * as device from '../controllers/device.controller';
import * as dashboard from '../controllers/dashboard.controller';
import * as llaves from '../controllers/llaves.controller';
import * as eyes from '../controllers/eyes.controller';
import * as verification from '../controllers/verification.controller';
import * as telemetry from '../controllers/telemetry.controller';
import * as users from '../controllers/users.controller';
import * as creativos from '../controllers/creativos.controller';
import * as auditoria from '../controllers/auditoria.controller';
import * as monitoreo from '../controllers/monitoreo.controller';
import * as avisos from '../controllers/avisos.controller';
import * as vinculaciones from '../controllers/vinculaciones.controller';
import * as campanasSpaceos from '../controllers/campanasSpaceos.controller';
import * as almacenamiento from '../controllers/almacenamiento.controller';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

export function createRoutes() {
  // asyncRouter: sin esto, el error de un handler asincrono mata el proceso
  // entero (Express 4 no captura promesas rechazadas).
  const router = asyncRouter();

  // --- Auth (public) ---
  router.post('/api/auth/login', auth.login);
  router.post('/api/auth/refresh', auth.refresh);
  router.post('/api/auth/logout', auth.logout);
  router.get('/api/auth/me', requireUser, auth.me);
  router.put('/api/auth/password', requireUser, auth.changePassword);

  // --- Users (admin) ---
  router.get('/api/users', requireUser, requireRole('admin'), users.listUsers);
  router.post('/api/users', requireUser, requireRole('admin'), users.createUser);
  router.put('/api/users/:id', requireUser, requireRole('admin'), users.updateUser);

  // --- Device endpoints (device JWT) ---
  router.post('/api/device/register', device.register);
  router.post('/api/device/status', requireDevice, device.reportStatus);
  router.get('/api/device/pending-commands', requireDevice, device.pendingCommands);
  router.post('/api/device/command-result', requireDevice, device.commandResult);
  router.post('/api/device/upload-photo', requireDevice, upload.single('photo'), device.uploadPhotoEndpoint);
  router.post('/api/device/log', requireDevice, device.logEvent);
  router.get('/api/device/ice-servers', requireDevice, dashboard.iceServers);
  // Configuracion de vigilancia y catalogo de huellas del sitio. El equipo lo
  // pide antes de cada recorrido; el resultado vuelve pegado a /device/status.
  router.get('/api/device/creativos', requireDevice, creativos.paraElEquipo);
  // Monitoreo de la pantalla (APK 0.15.0+): configuracion antes de cada vuelta,
  // y alertas de falla solo cuando algo cambia de estado.
  router.get('/api/device/monitoreo', requireDevice, monitoreo.paraElEquipo);
  // El arte reducido de una campana del equipo, para reconocerla en su pantalla.
  router.get('/api/device/campanas/:id/referencia', requireDevice, campanasSpaceos.referenciaParaEquipo);
  router.post('/api/device/fallas', requireDevice, upload.single('photo'), monitoreo.reportarFalla);

  // --- Dashboard endpoints (user JWT) ---
  // Devices
  router.get('/api/devices', requireUser, dashboard.listDevices);
  router.get('/api/devices/:id', requireUser, dashboard.getDevice);
  router.get('/api/devices/:id/logs', requireUser, dashboard.listDeviceLogs);
  // PlayLog / historico de telemetria (lee device_status existente).
  router.get('/api/devices/:id/telemetry', requireUser, telemetry.getTelemetry);
  router.get('/api/devices/:id/telemetry/export', requireUser, telemetry.exportTelemetry);
  router.put('/api/devices/:id', requireUser, requireRole('admin', 'operator'), copiarEdicionAV1, dashboard.updateDevice);
  router.delete('/api/devices/:id', requireUser, requireRole('admin'), soloEnV1, dashboard.deleteDevice);
  router.post('/api/devices/:id/command', requireUser, requireRole('admin', 'operator'), dashboard.sendCommand);
  // Fijar orientacion por defecto del stream (solo admin).
  router.put('/api/devices/:id/stream-rotation', requireUser, requireRole('admin'), copiarEdicionAV1, dashboard.setStreamRotation);
  // Encuadre, zoom, color y enfoque: SOLO admin (19-oct-2026).
  //
  // Hasta hoy tambien podia el operador, con este argumento: "ajustar la vista
  // de un sitio es operarlo, y dejarlo solo en manos de admin obliga a pedir
  // ayuda para algo que se hace desde el visor". Lo que paso en G500 demuestra
  // que el argumento no se sostiene: varias personas con acceso movieron el
  // zoom desde el visor y dejaron el encuadre torcido en tres pantallas.
  //
  // No es un ajuste cosmetico que se deshace mirando. El catalogo de creativos
  // que el equipo aprende VALE PARA UN ENCUADRE (Reconocedor.kt): al cambiar el
  // lente, el zoom o las esquinas se tira entero y el sitio pasa un dia sin
  // reconocer nada. Y si el nuevo encuadre deja la pantalla mas chica o mas
  // borrosa, deja de reconocer para siempre, que es lo que se midio en
  // AUTOPISTA y PATRIOTISMO. Un boton que cuesta un dia de vigilancia no puede
  // estar al alcance de todo el que entra.
  //
  // Lo que el operador SIGUE pudiendo: mirar el vivo, pedir fotos, cambiar
  // frecuencias y umbrales (salud, creativos) y cerrar fallas. Nada de eso
  // toca lo que la camara ve.
  router.put('/api/devices/:id/camera', requireUser, requireRole('admin'), copiarEdicionAV1, dashboard.setCamera);
  // El control del vivo (zoom, enfoque, luz, color) SI lo puede usar el
  // operador: es mirar. La app no guarda nada de eso y se acaba al cerrar la
  // vista; y para que la foto salga como se ve, la orden lleva el encuadre de
  // ESA captura (payload.encuadre_temporal en sendCommand), que tampoco se
  // escribe en la base. Lo unico que aqui dejaba rastro -la exposicion y el
  // balance, que se guardan en camera_ajustes- solo queda guardado si es admin
  // (ver controlDeCamara).
  router.post('/api/devices/:id/camera-control', requireUser, requireRole('admin', 'operator'), dashboard.controlDeCamara);
  // Si el equipo ya empezo a transmitir (equipos que pasan por el servidor de medios).
  router.get('/api/devices/:id/stream-status', requireUser, dashboard.streamStatus);
  // Version del APK publicado, para saber que equipos estan atrasados.
  router.get('/api/app/version', requireUser, dashboard.appVersion);
  router.get('/api/espejo', requireUser, estadoDelEspejo);
  // Posicion de la marca de informacion (overlay) del dispositivo (solo admin).
  router.put('/api/devices/:id/overlay', requireUser, requireRole('admin'), copiarEdicionAV1, dashboard.setOverlay);

  // Pantalla: esquinas, gabinetes, horario, y el monitoreo de fallas.
  router.get('/api/devices/:id/pantalla', requireUser, monitoreo.deEquipo);
  // Marcar la pantalla es encuadrar: las 4 esquinas son lo que el equipo mira,
  // y cambiarlas tira el catalogo igual que mover el zoom. Solo admin, por lo
  // mismo que /camera.
  router.put('/api/devices/:id/pantalla', requireUser, requireRole('admin'), monitoreo.configurarPantalla);
  // Los umbrales y las frecuencias si son del operador: afinan la vigilancia,
  // no cambian lo que la camara ve.
  router.put('/api/devices/:id/salud', requireUser, requireRole('admin', 'operator'), monitoreo.configurarSalud);
  router.get('/api/fallas', requireUser, monitoreo.listar);
  // A quien se le avisa por correo cuando una pantalla falla. Lo lee cualquiera
  // que entre a Fallas -para saber si esta encendido-, pero solo un admin lo
  // cambia: es una lista de correos que sale del servidor.
  router.get('/api/avisos', requireUser, avisos.leer);
  router.put('/api/avisos', requireUser, requireRole('admin'), avisos.guardar);
  router.post('/api/avisos/prueba', requireUser, requireRole('admin'), avisos.probar);
  // Codigos de vinculacion: como entra un equipo nuevo a la empresa (021).
  router.post('/api/vinculaciones', requireUser, requireRole('admin', 'operator'), vinculaciones.crear);
  router.get('/api/vinculaciones', requireUser, requireRole('admin', 'operator'), vinculaciones.listar);
  router.delete('/api/vinculaciones/:codigo', requireUser, requireRole('admin', 'operator'), vinculaciones.cancelar);
  router.put('/api/fallas/:id', requireUser, requireRole('admin', 'operator'), monitoreo.actualizar);
  // Creativos detectados en la pantalla
  router.get('/api/devices/:id/creativos', requireUser, creativos.listarDeEquipo);
  router.put('/api/devices/:id/creativos', requireUser, requireRole('admin', 'operator'), creativos.configurar);
  router.post('/api/devices/:id/creativos/reaprender', requireUser, requireRole('admin'), creativos.reaprender);
  router.put('/api/creativos/:id', requireUser, requireRole('admin', 'operator'), creativos.editarCreativo);

  // La bitacora: que salio, cuando y cuanto (036). Solo lectura y solo para
  // quien ya puede ver el equipo: `deEquipo` comprueba el dueno igual que
  // `listarDeEquipo`. No lleva `requireRole` porque un reporte no cambia nada
  // y quien opera la pantalla es justo quien tiene que poder sacarlo.
  router.get('/api/devices/:id/auditoria', requireUser, auditoria.deEquipo);
  router.get('/api/campaigns/:id/auditoria', requireUser, auditoria.deCampana);

  // Photos
  // Foto ya, en varios equipos de una vez (sin device_ids = toda la flota).
  router.post('/api/capture', requireUser, requireRole('admin', 'operator'), dashboard.capturarAhora);
  router.get('/api/photos', requireUser, dashboard.listPhotos);
  // La ultima de cada equipo, para la lista de Dispositivos (antes de /:id).
  router.get('/api/photos/ultimas', requireUser, dashboard.listUltimasFotos);
  // El espacio de las fotos: cuanto queda, el respaldo de cada mes y liberar
  // espacio (038). Liberar borra fotos: solo admin, y nunca en el espejo.
  router.get('/api/almacenamiento', requireUser, almacenamiento.resumen);
  router.get('/api/almacenamiento/respaldos/:mes/zip', requireUser, requireRole('admin', 'operator'), almacenamiento.descargarMes);
  router.post('/api/almacenamiento/respaldos/:mes/liberar', requireUser, requireRole('admin'), soloEnV1, almacenamiento.liberarMes);
  // Varias de una vez (la galeria, «Eliminar las elegidas»).
  router.post('/api/photos/borrar', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.deletePhotos);
  router.delete('/api/photos/:id', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.deletePhoto);

  // Espejo de SPACE OS: de aqui saca cada instancia lo que cambio en SUS camaras.
  router.get('/api/eyes/cambios', requireUser, eyes.cambios);
  // Lo UNICO que una instancia puede escribir: pedirle una foto a un equipo
  // suyo. Ruta aparte de /api/devices/:id/command a proposito -esa acepta ocho
  // tipos de orden y aqui el tipo no es un parametro-. Ver el comentario del
  // controlador.
  router.post('/api/eyes/devices/:id/captura', requireUser, eyes.pedirCaptura);

  // Llaves de servicio: como entra OTRO SISTEMA a leer, sin la cuenta admin.
  // Todo admin: crear una llave es repartir acceso a los datos de la flota.
  router.get('/api/llaves', requireUser, requireRole('admin'), llaves.listar);
  router.post('/api/llaves', requireUser, requireRole('admin'), llaves.crear);
  router.delete('/api/llaves/:id', requireUser, requireRole('admin'), llaves.revocar);

  // Schedules
  router.get('/api/schedules', requireUser, dashboard.listSchedules);
  router.post('/api/schedules', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.createSchedule);
  router.put('/api/schedules/:id', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.updateSchedule);
  router.delete('/api/schedules/:id', requireUser, requireRole('admin'), soloEnV1, dashboard.deleteSchedule);

  // Campaigns
  router.get('/api/campaigns', requireUser, dashboard.listCampaigns);
  router.post('/api/campaigns', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.createCampaign);
  // SPACE OS manda su lista completa de campanas vigentes (las de sus reservas).
  router.post('/api/campaigns/sincronizar', requireUser, requireRole('admin', 'operator'), soloEnV1,
    campanasSpaceos.sincronizar);
  router.get('/api/campaigns/:id', requireUser, dashboard.getCampaign);
  router.put('/api/campaigns/:id', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.actualizarCampana);
  router.delete('/api/campaigns/:id', requireUser, requireRole('admin', 'operator'), soloEnV1, dashboard.borrarCampana);
  // La creatividad de referencia: la imagen contra la que se compara lo que
  // aparece en la pantalla. Sin ella una campana no se puede verificar ni buscar.
  router.post('/api/campaigns/:id/creative', requireUser, requireRole('admin', 'operator'), soloEnV1,
    upload.single('creative'), dashboard.subirCreatividad);

  // Verifications
  router.get('/api/verifications', requireUser, dashboard.listVerifications);

  // WebRTC ICE servers (STUN + TURN) para el dashboard
  router.get('/api/ice-servers', requireUser, dashboard.iceServers);

  // --- Internal endpoints (ai-worker, shared secret) ---
  const evidenceUpload = upload.fields([
    { name: 'evidence', maxCount: 1 },
    { name: 'aligned', maxCount: 1 },
    { name: 'diff', maxCount: 1 },
  ]);
  router.get('/api/internal/verification/:photoId/context', requireWorker, verification.getVerificationContext);
  router.post('/api/internal/verification/:photoId/result', requireWorker, evidenceUpload, verification.submitVerificationResult);

  return router;
}
