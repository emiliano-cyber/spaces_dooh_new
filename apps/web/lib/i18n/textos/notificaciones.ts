// ============================================================================
//  lib/i18n/textos/notificaciones.ts — LOS AVISOS DE LA CAMPANITA.
// ----------------------------------------------------------------------------
//  Ola 6 del ingles (2026-11-03). Las notificaciones se GUARDAN como dato, en
//  espanol, cuando las crea el servidor (`notificar()` y tres `insert` a mano).
//  El dato no cambia: la pantalla las traduce AL PINTARLAS
//  (`lib/i18n/notificaciones.ts`).
//
//  Por eso el espanol de cada clave NO es una frase de interfaz: es la
//  PLANTILLA exacta que escribe el servidor, con los huecos donde el servidor
//  mete un dato. De ella sale el patron que reconoce el texto guardado, y
//  `notificaciones.test.ts` ata cada plantilla al literal de su archivo. Un
//  aviso que no casa con ninguna se pinta tal cual, en espanol.
//
//  Plurales con `.uno/.otros`. En `cobranza.*` el espanol de las dos formas es
//  el mismo («día(s)»), porque es lo que guarda el servidor; el ingles elige
//  por la cifra. En `contrato.*` el servidor ya escribe «día» o «días».
//
//  `.cero` (ola 7): el dia del vencimiento el servidor escribe «vence en 0
//  día(s)». Su espanol es la misma plantilla que `.otros`, porque es lo que
//  se guarda; el ingles dice «today» en vez de «in 0 days». Solo se usa con
//  la cifra 0 (`armar()` en `lib/i18n/notificaciones.ts`).
//
//  Ni dinero ni moneda: `{saldo}` lo rearma la pantalla con el formato del
//  idioma (`MX$` en ingles).
//
//  GLOSARIO de este archivo: ODC → PO (como `campanas.ficha.folio-odc`) ·
//  cobranza → collection · saldo → balance · al aire → on air · enviar al
//  dominio → submit for publishing · validacion de publicacion → publication
//  review · contrato sin capturar → contract not entered · un espacio (sin
//  nombre) → a space.
// ============================================================================

export const ES_NOTIFICACIONES = {
  // ── ADR 0049 · los correos van en el idioma de los DOCUMENTOS de la instancia ──
  // (`lib/server/correo-recordatorios.ts`). Mismo texto que la plantilla
  // literal espanola (lo ata `correos-idioma.test.ts`).
  'notificaciones.correo.contratos.asunto': 'Contratos que necesitan atención: {resumen}',
  'notificaciones.correo.contratos.titulo': 'Contratos que necesitan atención',
  'notificaciones.correo.contratos.pie': '{org} · este aviso se envía una vez al día y solo cuando hay algo nuevo.',
  'notificaciones.correo.resumen.vencido.uno': '{n} vencido',
  'notificaciones.correo.resumen.vencido.otros': '{n} vencidos',
  'notificaciones.correo.resumen.por-vencer': '{n} por vencer',
  'notificaciones.correo.resumen.sin-capturar': '{n} sin capturar',
  // ── AVISOS-CANAL (12/11) · el correo de UN aviso (`lib/server/correo-aviso.ts`) ──
  'notificaciones.correo.aviso.boton': 'Abrir en Space OS',
  'notificaciones.correo.aviso.pie':
    '{org} · Te llega porque activaste este aviso por correo en Configuración → Avisos. Desde ahí lo apagas.',
  // ── Propuestas (`app/api/propuestas/[id]/route.ts`, `propuestas-repo.ts`) ──
  'notificaciones.propuesta.aprobada': 'Propuesta aprobada',
  'notificaciones.propuesta.rechazada': 'Propuesta rechazada',
  'notificaciones.propuesta.aceptada': 'Propuesta aceptada por el cliente',
  'notificaciones.propuesta.aceptada.detalle': '{propuesta} — aceptada por {nombre}',

  // ── Campañas ──
  'notificaciones.campana.generada': 'Campaña generada desde propuesta',
  'notificaciones.campana.no-generada': 'No se pudo generar la campaña',
  'notificaciones.campana.por-validar': 'Campaña por validar',
  'notificaciones.campana.por-validar.detalle': '{campana} se envió al dominio y espera validación de publicación',
  'notificaciones.campana.envio-cliente': 'El cliente envió un creativo para revisión',
  'notificaciones.campana.envio-cliente.sitio': '{campana} — archivo «{archivo}» para {sitio}',
  'notificaciones.campana.envio-cliente.detalle': '{campana} — archivo «{archivo}»',
  'notificaciones.impresion.por-mandar': 'Por mandar a impresión',
  'notificaciones.impresion.por-mandar.detalle.uno': '{campana} — {n} sitio fijo con creativo aprobado, sin orden de impresión',
  'notificaciones.impresion.por-mandar.detalle.otros': '{campana} — {n} sitios fijos con creativo aprobado, sin orden de impresión',
  'notificaciones.publicacion.aprobada': 'Publicación aprobada',
  'notificaciones.publicacion.aprobada.detalle': '{campana} fue validada y está al aire',
  'notificaciones.publicacion.rechazada': 'Publicación rechazada',
  'notificaciones.publicacion.rechazada.detalle': '{campana} fue rechazada',
  'notificaciones.publicacion.rechazada.motivo': '{campana} fue rechazada: {motivo}',

  // ── Finanzas ──
  'notificaciones.factura.emitida': 'Factura emitida',
  'notificaciones.odc.registrada': 'ODC registrada',
  'notificaciones.pago.liquidada': 'Cobranza liquidada',
  'notificaciones.pago.abono': 'Abono registrado',
  'notificaciones.pago.sin-folio': 'cobranza',
  'notificaciones.cobranza.vencida': 'Cobranza vencida',
  'notificaciones.cobranza.recordatorio': 'Recordatorio de cobro',
  'notificaciones.cobranza.vencida.detalle.uno': '{cobranza} — vencida hace {n} día(s) · saldo {saldo}',
  'notificaciones.cobranza.vencida.detalle.otros': '{cobranza} — vencida hace {n} día(s) · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.uno': '{cobranza} — vence en {n} día(s) · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.otros': '{cobranza} — vence en {n} día(s) · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.cero': '{cobranza} — vence en {n} día(s) · saldo {saldo}',

  // ── Operaciones (`lib/server/ot-repo.ts`) ──
  'notificaciones.ot.vencida': 'OT vencida',
  'notificaciones.ot.vencida.detalle': '{ot} no se cerró a tiempo',
  'notificaciones.ot.vencida.sin-asignar': '{ot} no se cerró a tiempo (sin asignar)',
  'notificaciones.arte.proximo': 'Cambio de arte próximo',
  'notificaciones.arte.proximo.detalle': '{campana}: cambiar el arte el {fecha}',
  'notificaciones.arte.hoy': 'Hoy toca cambiar el arte',
  'notificaciones.arte.hoy.detalle': '{campana}: cambiar el arte hoy',
  'notificaciones.arte.atrasado': 'Cambio de arte atrasado',
  'notificaciones.arte.atrasado.detalle': '{campana}: tocaba cambiar el arte el {fecha}',

  'notificaciones.programado.hecho': 'Cambio de creativo programado hecho',
  'notificaciones.programado.hecho.detalle': '{campana}: el creativo nuevo ya está al aire',
  'notificaciones.programado.fallido': 'Cambio de creativo programado NO hecho',
  'notificaciones.programado.fallido.detalle': '{campana}: sigue al aire el creativo anterior; revisa la ficha de la campaña',
  'notificaciones.programado.descartado': 'Cambio de creativo programado descartado',
  'notificaciones.programado.descartado.detalle': '{campana}: el servidor no estaba disponible a la hora y pasó más de una hora',
  // ── Contratos de arrendamiento (`lib/recordatorios-contratos.ts`) ──
  'notificaciones.contrato.sin-capturar': 'Contrato sin capturar: {contrato}',
  'notificaciones.contrato.sin-capturar.detalle':
    'Le falta el arrendador, el importe de la renta, la periodicidad o la fecha de fin. ' +
    'Mientras siga así no cuenta como costo, no genera calendario de pagos y la pantalla no se puede reservar.',
  'notificaciones.contrato.vencido': 'Contrato vencido: {contrato}',
  'notificaciones.contrato.vencido.detalle.uno':
    'Venció hace {n} día y nadie lo ha renovado. El espacio se sigue ocupando sin acuerdo vigente que lo respalde.',
  'notificaciones.contrato.vencido.detalle.otros':
    'Venció hace {n} días y nadie lo ha renovado. El espacio se sigue ocupando sin acuerdo vigente que lo respalde.',
  'notificaciones.contrato.vence-hoy': 'Contrato vence HOY: {contrato}',
  'notificaciones.contrato.vence-en.uno': 'Contrato vence en {n} día: {contrato}',
  'notificaciones.contrato.vence-en.otros': 'Contrato vence en {n} días: {contrato}',
  'notificaciones.contrato.vence-en.cero': 'Contrato vence en {n} días: {contrato}',
  'notificaciones.contrato.por-vencer.detalle': 'Si se va a renovar, conviene moverlo antes de que caduque.',
  'notificaciones.contrato.un-espacio': 'un espacio',

  // ── El aviso emergente (`SondeoNotificaciones.tsx`) ──
  'notificaciones.ver': 'Ver',
} as const

export const EN_NOTIFICACIONES: Record<keyof typeof ES_NOTIFICACIONES, string> = {
  // ── ADR 0049 · los correos van en el idioma de los DOCUMENTOS de la instancia ──
  'notificaciones.correo.contratos.asunto': 'Contracts that need attention: {resumen}',
  'notificaciones.correo.contratos.titulo': 'Contracts that need attention',
  'notificaciones.correo.contratos.pie': '{org} · this notice is sent once a day and only when there is something new.',
  'notificaciones.correo.resumen.vencido.uno': '{n} expired',
  'notificaciones.correo.resumen.vencido.otros': '{n} expired',
  'notificaciones.correo.resumen.por-vencer': '{n} due soon',
  'notificaciones.correo.resumen.sin-capturar': '{n} not entered',
  'notificaciones.correo.aviso.boton': 'Open in Space OS',
  'notificaciones.correo.aviso.pie':
    '{org} · You get this because you turned on this email notification in Account settings → Notifications. You can turn it off there.',
  'notificaciones.propuesta.aprobada': 'Proposal approved',
  'notificaciones.propuesta.rechazada': 'Proposal rejected',
  'notificaciones.propuesta.aceptada': 'Proposal accepted by the client',
  'notificaciones.propuesta.aceptada.detalle': '{propuesta} — accepted by {nombre}',

  'notificaciones.campana.generada': 'Campaign generated from proposal',
  'notificaciones.campana.no-generada': 'Could not generate the campaign',
  'notificaciones.campana.por-validar': 'Campaign awaiting publication review',
  'notificaciones.campana.por-validar.detalle': '{campana} was submitted for publishing and is awaiting publication review',
  'notificaciones.campana.envio-cliente': 'The client sent a creative for review',
  'notificaciones.campana.envio-cliente.sitio': '{campana} — file “{archivo}” for {sitio}',
  'notificaciones.campana.envio-cliente.detalle': '{campana} — file “{archivo}”',
  'notificaciones.impresion.por-mandar': 'Ready to send to print',
  'notificaciones.impresion.por-mandar.detalle.uno': '{campana} — {n} fixed site with an approved creative and no print order',
  'notificaciones.impresion.por-mandar.detalle.otros': '{campana} — {n} fixed sites with an approved creative and no print order',
  'notificaciones.publicacion.aprobada': 'Publication approved',
  'notificaciones.publicacion.aprobada.detalle': '{campana} was approved and is on air',
  'notificaciones.publicacion.rechazada': 'Publication rejected',
  'notificaciones.publicacion.rechazada.detalle': '{campana} was rejected',
  'notificaciones.publicacion.rechazada.motivo': '{campana} was rejected: {motivo}',

  'notificaciones.factura.emitida': 'Invoice issued',
  'notificaciones.odc.registrada': 'PO recorded',
  'notificaciones.pago.liquidada': 'Paid in full',
  'notificaciones.pago.abono': 'Partial payment recorded',
  'notificaciones.pago.sin-folio': 'collection',
  'notificaciones.cobranza.vencida': 'Overdue collection',
  'notificaciones.cobranza.recordatorio': 'Payment reminder',
  'notificaciones.cobranza.vencida.detalle.uno': '{cobranza} — {n} day overdue · balance {saldo}',
  'notificaciones.cobranza.vencida.detalle.otros': '{cobranza} — {n} days overdue · balance {saldo}',
  'notificaciones.cobranza.vence.detalle.uno': '{cobranza} — due in {n} day · balance {saldo}',
  'notificaciones.cobranza.vence.detalle.otros': '{cobranza} — due in {n} days · balance {saldo}',
  'notificaciones.cobranza.vence.detalle.cero': '{cobranza} — due today · balance {saldo}',

  'notificaciones.ot.vencida': 'Overdue work order',
  'notificaciones.ot.vencida.detalle': '{ot} was not closed on time',
  'notificaciones.ot.vencida.sin-asignar': '{ot} was not closed on time (unassigned)',
  'notificaciones.arte.proximo': 'Upcoming artwork change',
  'notificaciones.arte.proximo.detalle': '{campana}: change the artwork on {fecha}',
  'notificaciones.arte.hoy': 'Artwork change due today',
  'notificaciones.arte.hoy.detalle': '{campana}: change the artwork today',
  'notificaciones.arte.atrasado': 'Overdue artwork change',
  'notificaciones.arte.atrasado.detalle': '{campana}: the artwork was due to change on {fecha}',

  'notificaciones.programado.hecho': 'Scheduled creative change done',
  'notificaciones.programado.hecho.detalle': '{campana}: the new creative is now on air',
  'notificaciones.programado.fallido': 'Scheduled creative change NOT done',
  'notificaciones.programado.fallido.detalle': '{campana}: the previous creative is still on air; check the campaign',
  'notificaciones.programado.descartado': 'Scheduled creative change discarded',
  'notificaciones.programado.descartado.detalle': '{campana}: the server was unavailable at the scheduled time and more than an hour passed',
  'notificaciones.contrato.sin-capturar': 'Contract not entered: {contrato}',
  'notificaciones.contrato.sin-capturar.detalle':
    'It is missing the landlord, the rent amount, the payment frequency or the end date. ' +
    'Until then it does not count as a cost, it does not generate a payment schedule and the screen cannot be booked.',
  'notificaciones.contrato.vencido': 'Contract expired: {contrato}',
  'notificaciones.contrato.vencido.detalle.uno':
    'It expired {n} day ago and nobody has renewed it. The space is still in use with no current agreement to back it.',
  'notificaciones.contrato.vencido.detalle.otros':
    'It expired {n} days ago and nobody has renewed it. The space is still in use with no current agreement to back it.',
  'notificaciones.contrato.vence-hoy': 'Contract expires TODAY: {contrato}',
  'notificaciones.contrato.vence-en.uno': 'Contract expires in {n} day: {contrato}',
  'notificaciones.contrato.vence-en.otros': 'Contract expires in {n} days: {contrato}',
  'notificaciones.contrato.vence-en.cero': 'Contract expires TODAY: {contrato}',
  'notificaciones.contrato.por-vencer.detalle': 'If it is going to be renewed, it’s best to act before it expires.',
  'notificaciones.contrato.un-espacio': 'a space',

  'notificaciones.ver': 'View',
}

// ─── ITALIANO · lote L5 (2026-11-03) ────────────────────────────────────────
// COMPLETO: `Record`, asi que una clave nueva sin italiano no compila, como
// en el ingles. Traducido desde el ESPANOL (el ingles, solo de apoyo), con
// el glosario de `vault/03-Frontend/italiano-olas.md`.
export const IT_NOTIFICACIONES: Record<keyof typeof ES_NOTIFICACIONES, string> = {
  // ── ADR 0049 · el correo de recordatorios de contratos, en el idioma de los
  // DOCUMENTOS de la instancia (`lib/server/correo-recordatorios.ts`). B67, al
  // integrar con el italiano (2026-11-04). El resumen habla de contratos
  // (masculino); «in scadenza» y «da inserire» no cambian con el numero.
  'notificaciones.correo.contratos.asunto': 'Contratti che richiedono attenzione: {resumen}',
  'notificaciones.correo.contratos.titulo': 'Contratti che richiedono attenzione',
  'notificaciones.correo.contratos.pie': '{org} · questo avviso viene inviato una volta al giorno e solo quando c’è qualcosa di nuovo.',
  'notificaciones.correo.resumen.vencido.uno': '{n} scaduto',
  'notificaciones.correo.resumen.vencido.otros': '{n} scaduti',
  'notificaciones.correo.resumen.por-vencer': '{n} in scadenza',
  'notificaciones.correo.resumen.sin-capturar': '{n} da inserire',
  'notificaciones.correo.aviso.boton': 'Apri in Space OS',
  'notificaciones.correo.aviso.pie':
    '{org} · Lo ricevi perché hai attivato questa notifica via email in Impostazioni dell’account → Notifiche. Da lì puoi disattivarla.',

  'notificaciones.propuesta.aprobada': 'Proposta approvata',
  'notificaciones.propuesta.rechazada': 'Proposta rifiutata',
  'notificaciones.propuesta.aceptada': 'Proposta accettata dal cliente',
  'notificaciones.propuesta.aceptada.detalle': '{propuesta} — accettata da {nombre}',

  'notificaciones.campana.generada': 'Campagna generata dalla proposta',
  'notificaciones.campana.no-generada': 'Non è stato possibile generare la campagna',
  'notificaciones.campana.por-validar': 'Campagna in attesa di verifica della pubblicazione',
  'notificaciones.campana.por-validar.detalle':
    '{campana} è stata inviata per la pubblicazione ed è in attesa di verifica',
  'notificaciones.campana.envio-cliente': 'Il cliente ha inviato una creatività da rivedere',
  'notificaciones.campana.envio-cliente.sitio': '{campana} — file «{archivo}» per {sitio}',
  'notificaciones.campana.envio-cliente.detalle': '{campana} — file «{archivo}»',
  'notificaciones.impresion.por-mandar': 'Da mandare in stampa',
  'notificaciones.impresion.por-mandar.detalle.uno': '{campana} — {n} sito fisso con creatività approvata, senza ordine di stampa',
  'notificaciones.impresion.por-mandar.detalle.otros': '{campana} — {n} siti fissi con creatività approvata, senza ordine di stampa',
  'notificaciones.publicacion.aprobada': 'Pubblicazione approvata',
  'notificaciones.publicacion.aprobada.detalle': '{campana} è stata approvata ed è in onda',
  'notificaciones.publicacion.rechazada': 'Pubblicazione rifiutata',
  'notificaciones.publicacion.rechazada.detalle': '{campana} è stata rifiutata',
  'notificaciones.publicacion.rechazada.motivo': '{campana} è stata rifiutata: {motivo}',

  'notificaciones.factura.emitida': 'Fattura emessa',
  'notificaciones.odc.registrada': 'Ordine d’acquisto registrato',
  'notificaciones.pago.liquidada': 'Incasso saldato',
  'notificaciones.pago.abono': 'Pagamento parziale registrato',
  'notificaciones.pago.sin-folio': 'incasso',
  'notificaciones.cobranza.vencida': 'Incasso scaduto',
  'notificaciones.cobranza.recordatorio': 'Promemoria di pagamento',
  'notificaciones.cobranza.vencida.detalle.uno': '{cobranza} — scaduto da {n} giorno · saldo {saldo}',
  'notificaciones.cobranza.vencida.detalle.otros': '{cobranza} — scaduto da {n} giorni · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.uno': '{cobranza} — scade tra {n} giorno · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.otros': '{cobranza} — scade tra {n} giorni · saldo {saldo}',
  // Con 0 dias, «scade oggi», como el ingles: el {n} se queda solo para los huecos.
  'notificaciones.cobranza.vence.detalle.cero': '{cobranza} — scade oggi · saldo {saldo}',

  'notificaciones.ot.vencida': 'Ordine di lavoro scaduto',
  'notificaciones.ot.vencida.detalle': '{ot} non è stato chiuso in tempo',
  'notificaciones.ot.vencida.sin-asignar': '{ot} non è stato chiuso in tempo (non assegnato)',
  'notificaciones.arte.proximo': 'Cambio di grafica in arrivo',
  'notificaciones.arte.proximo.detalle': '{campana}: cambio di grafica previsto · {fecha}',
  'notificaciones.arte.hoy': 'Oggi va cambiata la grafica',
  'notificaciones.arte.hoy.detalle': '{campana}: cambiare la grafica oggi',
  'notificaciones.arte.atrasado': 'Cambio di grafica in ritardo',
  'notificaciones.arte.atrasado.detalle': '{campana}: cambio di grafica scaduto · {fecha}',

  'notificaciones.programado.hecho': 'Modifica di creatività programmata eseguita',
  'notificaciones.programado.hecho.detalle': '{campana}: la nuova creatività è in onda',
  'notificaciones.programado.fallido': 'Modifica di creatività programmata NON eseguita',
  'notificaciones.programado.fallido.detalle': '{campana}: resta in onda la creatività precedente; controlla la scheda della campagna',
  'notificaciones.programado.descartado': 'Modifica di creatività programmata scartata',
  'notificaciones.programado.descartado.detalle': '{campana}: il server non era disponibile all’orario previsto ed è passata più di un’ora',
  'notificaciones.contrato.sin-capturar': 'Contratto non inserito: {contrato}',
  'notificaciones.contrato.sin-capturar.detalle':
    'Mancano il locatore, l’importo dell’affitto, la periodicità o la data di fine. ' +
    'Finché resta così non conta come costo, non genera il calendario dei pagamenti e l’impianto non si può prenotare.',
  'notificaciones.contrato.vencido': 'Contratto scaduto: {contrato}',
  'notificaciones.contrato.vencido.detalle.uno':
    'È scaduto da {n} giorno e nessuno l’ha rinnovato. Lo spazio continua a essere occupato senza un accordo in vigore.',
  'notificaciones.contrato.vencido.detalle.otros':
    'È scaduto da {n} giorni e nessuno l’ha rinnovato. Lo spazio continua a essere occupato senza un accordo in vigore.',
  'notificaciones.contrato.vence-hoy': 'Il contratto scade OGGI: {contrato}',
  'notificaciones.contrato.vence-en.uno': 'Il contratto scade tra {n} giorno: {contrato}',
  'notificaciones.contrato.vence-en.otros': 'Il contratto scade tra {n} giorni: {contrato}',
  'notificaciones.contrato.vence-en.cero': 'Il contratto scade OGGI: {contrato}',
  'notificaciones.contrato.por-vencer.detalle': 'Se va rinnovato, conviene muoversi prima che scada.',
  'notificaciones.contrato.un-espacio': 'uno spazio',

  'notificaciones.ver': 'Vedi',
}

// ─── PORTUGUES (pt-BR) · lote L5 (2026-11-05) ────────────────────────────────
// COMPLETO: el tipo es `Record` y `tsc` exige cada clave. Brasil, «voce»,
// el glosario comun de `vault/03-Frontend/portugues-olas.md` (§2 bis) y lo no
// obvio, clave por clave, en `docs/i18n/revision-portugues-l5.md`. La prueba
// estatica es `textos/portugues-l5.test.ts`.
export const PT_NOTIFICACIONES: Record<keyof typeof ES_NOTIFICACIONES, string> = {
  // Glosario de este archivo: ODC → PC (pedido de compra, masc.) · cobranza →
  // cobrança · saldo → saldo · al aire → no ar · enviar al dominio → enviar
  // para publicação · contrato sin capturar → contrato sem cadastro.
  'notificaciones.correo.contratos.asunto': 'Contratos que precisam de atenção: {resumen}',
  'notificaciones.correo.contratos.titulo': 'Contratos que precisam de atenção',
  'notificaciones.correo.contratos.pie': '{org} · este aviso é enviado uma vez por dia e só quando há algo novo.',
  'notificaciones.correo.resumen.vencido.uno': '{n} vencido',
  'notificaciones.correo.resumen.vencido.otros': '{n} vencidos',
  'notificaciones.correo.resumen.por-vencer': '{n} a vencer',
  'notificaciones.correo.resumen.sin-capturar': '{n} sem cadastro',
  'notificaciones.correo.aviso.boton': 'Abrir no Space OS',
  'notificaciones.correo.aviso.pie':
    '{org} · Você recebe isto porque ativou este aviso por e-mail em Configurações da conta → Avisos. Lá você pode desativá-lo.',
  'notificaciones.propuesta.aprobada': 'Proposta aprovada',
  'notificaciones.propuesta.rechazada': 'Proposta recusada',
  'notificaciones.propuesta.aceptada': 'Proposta aceita pelo cliente',
  'notificaciones.propuesta.aceptada.detalle': '{propuesta} — aceita por {nombre}',
  'notificaciones.campana.generada': 'Campanha gerada a partir da proposta',
  'notificaciones.campana.no-generada': 'Não foi possível gerar a campanha',
  'notificaciones.campana.por-validar': 'Campanha aguardando revisão de publicação',
  'notificaciones.campana.por-validar.detalle': '{campana} foi enviada para publicação e aguarda a revisão',
  'notificaciones.campana.envio-cliente': 'O cliente enviou um criativo para revisão',
  'notificaciones.campana.envio-cliente.sitio': '{campana} — arquivo “{archivo}” para {sitio}',
  'notificaciones.campana.envio-cliente.detalle': '{campana} — arquivo “{archivo}”',
  'notificaciones.impresion.por-mandar': 'Para mandar à impressão',
  'notificaciones.impresion.por-mandar.detalle.uno': '{campana} — {n} ponto fixo com criativo aprovado, sem ordem de impressão',
  'notificaciones.impresion.por-mandar.detalle.otros': '{campana} — {n} pontos fixos com criativo aprovado, sem ordem de impressão',
  'notificaciones.publicacion.aprobada': 'Publicação aprovada',
  'notificaciones.publicacion.aprobada.detalle': '{campana} foi aprovada e está no ar',
  'notificaciones.publicacion.rechazada': 'Publicação recusada',
  'notificaciones.publicacion.rechazada.detalle': '{campana} foi recusada',
  'notificaciones.publicacion.rechazada.motivo': '{campana} foi recusada: {motivo}',
  'notificaciones.factura.emitida': 'Fatura emitida',
  'notificaciones.odc.registrada': 'PC registrado',
  'notificaciones.pago.liquidada': 'Cobrança quitada',
  'notificaciones.pago.abono': 'Pagamento parcial registrado',
  'notificaciones.pago.sin-folio': 'cobrança',
  'notificaciones.cobranza.vencida': 'Cobrança vencida',
  'notificaciones.cobranza.recordatorio': 'Lembrete de cobrança',
  'notificaciones.cobranza.vencida.detalle.uno': '{cobranza} — vencida há {n} dia · saldo {saldo}',
  'notificaciones.cobranza.vencida.detalle.otros': '{cobranza} — vencida há {n} dias · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.uno': '{cobranza} — vence em {n} dia · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.otros': '{cobranza} — vence em {n} dias · saldo {saldo}',
  'notificaciones.cobranza.vence.detalle.cero': '{cobranza} — vence hoje · saldo {saldo}',
  'notificaciones.ot.vencida': 'OS atrasada',
  'notificaciones.ot.vencida.detalle': '{ot} não foi fechada no prazo',
  'notificaciones.ot.vencida.sin-asignar': '{ot} não foi fechada no prazo (sem responsável)',
  'notificaciones.arte.proximo': 'Troca de arte próxima',
  'notificaciones.arte.proximo.detalle': '{campana}: troca de arte prevista · {fecha}',
  'notificaciones.arte.hoy': 'Hoje é dia de trocar a arte',
  'notificaciones.arte.hoy.detalle': '{campana}: trocar a arte hoje',
  'notificaciones.arte.atrasado': 'Troca de arte atrasada',
  'notificaciones.arte.atrasado.detalle': '{campana}: troca de arte atrasada · {fecha}',
  'notificaciones.contrato.sin-capturar': 'Contrato sem cadastro: {contrato}',
  'notificaciones.programado.hecho': 'Troca de criativo agendada feita',
  'notificaciones.programado.hecho.detalle': '{campana}: o criativo novo já está no ar',
  'notificaciones.programado.fallido': 'Troca de criativo agendada NÃO feita',
  'notificaciones.programado.fallido.detalle': '{campana}: o criativo anterior continua no ar; confira a ficha da campanha',
  'notificaciones.programado.descartado': 'Troca de criativo agendada descartada',
  'notificaciones.programado.descartado.detalle': '{campana}: o servidor não estava disponível no horário e passou mais de uma hora',
  'notificaciones.contrato.sin-capturar.detalle':
    'Faltam o locador, o valor do aluguel, a periodicidade ou a data de término. Enquanto continuar assim, ele não conta como custo, não gera calendário de pagamentos e o ponto não pode ser reservado.',
  'notificaciones.contrato.vencido': 'Contrato vencido: {contrato}',
  'notificaciones.contrato.vencido.detalle.uno':
    'Venceu há {n} dia e ninguém o renovou. O espaço continua ocupado sem um acordo vigente que o respalde.',
  'notificaciones.contrato.vencido.detalle.otros':
    'Venceu há {n} dias e ninguém o renovou. O espaço continua ocupado sem um acordo vigente que o respalde.',
  'notificaciones.contrato.vence-hoy': 'Contrato vence HOJE: {contrato}',
  'notificaciones.contrato.vence-en.uno': 'Contrato vence em {n} dia: {contrato}',
  'notificaciones.contrato.vence-en.otros': 'Contrato vence em {n} dias: {contrato}',
  'notificaciones.contrato.vence-en.cero': 'Contrato vence HOJE: {contrato}',
  'notificaciones.contrato.por-vencer.detalle': 'Se for renovado, é melhor agir antes que ele vença.',
  'notificaciones.contrato.un-espacio': 'um espaço',
  'notificaciones.ver': 'Ver',
}
