// frontend/src/js/pages/dashboard.js
const _hasSession = requireAuth();

// La via que eligio quien mira se recuerda en ESTE navegador (17-dic). El
// tablero abria siempre en «Todos», y quien sale a levantar equipos caidos
// -o quien solo mira los que estan en linea- volvia a elegir lo mismo cada
// vez que entraba o volvia de la ficha de un equipo.
//
// No toca el servidor: es preferencia de pantalla, no un ajuste de la flota.
// Si manana se quita una via, la guardada deja de valer y se abre en «Todos»:
// una preferencia vieja no puede dejar el tablero sin equipos y sin pestana
// encendida.
const VIAS = ['all', 'online', 'offline', 'maintenance'];
const VIA_GUARDADA = 'se:tablero-via';

function dashboard() {
  return {
    devices: [],
    search: '',
    filter: 'all',
    userName: '',
    toast: { show: false, msg: '', type: 'info' },
    _toastT: null,
    capturando: null,        // id del equipo al que se le esta pidiendo la foto
    capturandoTodos: false,
    // Fallas de pantalla abiertas, por equipo (para la tarjeta) y en total.
    fallasPorEquipo: {},
    fallasTotal: 0,

    elegirVia(v) {
      this.filter = v;
      try {
        localStorage.setItem(VIA_GUARDADA, v);
      } catch (e) { /* sin localStorage la via dura lo que dure la pestana */ }
    },

    get onlineCount() {
      return this.devices.filter(d => d.online).length;
    },
    get totalCount() {
      return this.devices.length;
    },
    get filtered() {
      return this.devices.filter(d => {
        const matchSearch = !this.search ||
          d.name.toLowerCase().includes(this.search.toLowerCase()) ||
          (d.billboard_code || '').toLowerCase().includes(this.search.toLowerCase()) ||
          (d.address || '').toLowerCase().includes(this.search.toLowerCase());

        const matchFilter = this.filter === 'all' ||
          (this.filter === 'online' && d.online) ||
          (this.filter === 'offline' && !d.online) ||
          (this.filter === 'maintenance' && d.status === 'maintenance');

        return matchSearch && matchFilter;
      })
        // Orden alfabetico estable, con los fijados arriba. Se ordena tambien
        // aqui (no solo en el servidor) para que las actualizaciones en vivo por
        // socket no muevan las tarjetas de lugar mientras alguien las mira.
        // numeric: "Sitio 2" va antes que "Sitio 10", no al reves.
        .sort((a, b) =>
          (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
          String(a.name || '').localeCompare(String(b.name || ''), 'es', { numeric: true, sensitivity: 'base' }) ||
          (a.id - b.id));
    },

    async loadFallas() {
      try {
        const r = await API.get('/api/fallas?estado=abierta&limit=500');
        const por = {};
        for (const f of r.fallas || []) por[f.device_id] = (por[f.device_id] || 0) + 1;
        this.fallasPorEquipo = por;
        this.fallasTotal = r.abiertas || 0;
      } catch (_) { /* sin permiso o sin red: la tarjeta simplemente no lo muestra */ }
    },

    async init() {
      try {
        const v = localStorage.getItem(VIA_GUARDADA);
        if (VIAS.includes(v)) this.filter = v;
      } catch (e) { /* sin localStorage (modo privado): se abre en «Todos» */ }

      // Sin sesion ya estamos navegando al login: no arrancar sockets ni
      // peticiones condenadas al 401.
      if (!_hasSession) return;

      const user = JSON.parse(localStorage.getItem('user') || '{}');
      this.userName = user.name || '';

      await this.loadDevices();
      this.loadFallas();
      setInterval(() => this.loadFallas(), 60000);
      // Refresca la lista (aparecen equipos nuevos, se actualizan estados).
      setInterval(() => this.loadDevices(), 30000);

      dashboardSocket.connect();
      // Una falla abierta o cerrada se ve al momento, no al siguiente minuto.
      dashboardSocket.on('pantalla:falla', () => this.loadFallas());
      dashboardSocket.on('device:online', (data) => {
        const dev = this.devices.find(d => d.id === data.device_id);
        if (dev) dev.online = data.online;
      });
      dashboardSocket.on('device:status_summary', (data) => {
        const dev = this.devices.find(d => d.id === data.device_id);
        if (dev) {
          dev.battery_pct = data.battery_pct;
          dev.signal_dbm = data.signal_dbm;
        }
      });
    },

    async loadDevices() {
      try {
        const data = await API.get('/api/devices');
        this.devices = data.devices;
      } catch (err) {
        console.error('Failed to load devices:', err);
      }
    },

    openDevice(id) {
      window.location.href = `/device-detail.html?id=${id}`;
    },

    showToast(msg, type = 'info') {
      this.toast = { show: true, msg, type };
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => { this.toast.show = false; }, 3200);
    },

    // --- Foto a peticion ----------------------------------------------------
    // Se pide desde la lista para no tener que entrar equipo por equipo. La orden
    // vence a los 10 minutos, asi que un equipo apagado no despierta mañana
    // tomando una foto de ayer.

    async capturarUno(d) {
      if (this.capturando) return;
      this.capturando = d.id;
      try {
        await API.post('/api/capture', { device_ids: [d.id] });
        this.showToast(
          d.online ? `Foto pedida a ${d.name}` : `${d.name} esta apagado: la tomara al reconectar`,
          d.online ? 'success' : 'info'
        );
      } catch (e) {
        this.showToast('No se pudo pedir la foto', 'error');
      } finally {
        // Deja ver el icono encendido un momento: la foto tarda unos segundos en
        // llegar y sin esto el boton parece no haber hecho nada.
        setTimeout(() => { this.capturando = null; }, 2500);
      }
    },

    async capturarTodos() {
      if (this.capturandoTodos) return;
      this.capturandoTodos = true;
      try {
        const r = await API.post('/api/capture', {});
        const apagados = r.enviados - r.en_linea;
        // Los telefonos toman la foto DESDE la vista en vivo, para que todas
        // salgan iguales. Eso tarda unos segundos mas, y conviene decirlo o
        // parece que no pasa nada.
        const partes = [`Foto pedida a ${r.enviados} equipos`];
        if (r.por_vista_en_vivo > 0) {
          partes.push(`${r.por_vista_en_vivo} por vista en vivo (~${r.segundos_aprox}s)`);
        }
        if (apagados > 0) partes.push(`${apagados} apagados: la tomarán al reconectar`);
        this.showToast(partes.join(' · '), 'success');
        // Las fotos por vista en vivo llegan despues: se refresca la lista.
        if (r.por_vista_en_vivo > 0) {
          setTimeout(() => this.loadDevices(), (r.segundos_aprox + 3) * 1000);
        }
      } catch (e) {
        this.showToast('No se pudieron pedir las fotos', 'error');
      } finally {
        setTimeout(() => { this.capturandoTodos = false; }, 2500);
      }
    },

    // Fijar/desfijar: los fijados aparecen primero (orden del backend).
    async togglePin(d) {
      const next = !d.pinned;
      try {
        await API.put(`/api/devices/${d.id}`, { pinned: next });
        await this.loadDevices();
        this.showToast(next ? 'Dispositivo fijado' : 'Dispositivo desfijado', 'success');
      } catch (e) {
        this.showToast('No se pudo actualizar', 'error');
      }
    },

    async deleteDevice(d) {
      // Borrar un equipo se lleva su historial completo y no hay vuelta atras:
      // se exige escribir ELIMINAR, no solo aceptar un aviso.
      // Antes habia aqui un respaldo con `prompt()` por si el encabezado no
      // cargaba. Era peor que no tenerlo: el navegador encabeza esa ventana con
      // la direccion del servidor -«159.203.188.58:4200 dice»- y, sobre todo,
      // dejaba borrar por un camino degradado justo en la unica accion que no
      // tiene vuelta atras. Si el dialogo de la casa no esta, no se borra.
      if (!window.confirmarEscribiendo) {
        this.showToast('Recarga la página para poder eliminar equipos', 'error');
        return;
      }

      const ok = await window.confirmarEscribiendo({
        titulo: 'Eliminar dispositivo',
        mensaje: `Vas a eliminar "${d.name}"`,
        detalle: 'Se borrarán sus fotos, su telemetría y todos sus registros. Esta acción no se puede deshacer.',
        palabra: 'ELIMINAR',
        textoBoton: 'Eliminar dispositivo',
      });
      if (!ok) return;
      try {
        await API.delete(`/api/devices/${d.id}`);
        this.devices = this.devices.filter((x) => x.id !== d.id);
        this.showToast('Dispositivo eliminado', 'success');
      } catch (e) {
        this.showToast('No se pudo eliminar (requiere rol admin)', 'error');
      }
    },

    signalLabel(dbm) {
      if (dbm == null) return '—';
      if (dbm > -70) return 'Buena';
      if (dbm > -85) return 'Media';
      return 'Baja';
    },

    relTime(date) {
      if (!date) return 'Nunca';
      const diff = Date.now() - new Date(date).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'Ahora';
      if (mins < 60) return `${mins}m`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h`;
      return `${Math.floor(hours / 24)}d`;
    },

    logout() {
      API.post('/api/auth/logout', { refresh_token: localStorage.getItem('refresh_token') }).catch(() => {});
      clearSession();
      window.location.replace('/index.html');
    },
  };
}
