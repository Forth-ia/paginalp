/**
 * Correos a los leads, enviados desde recordatorios@getforth.ai.
 *
 * Proyecto de Apps Script independiente, de la cuenta recordatorios@getforth.ai (no de admin@): así
 * los correos automáticos a los leads salen de esa cuenta y, si algún día Gmail la limita, admin@ no
 * se ve afectado. Hace tres cosas:
 *
 *  1. Recordatorios de las citas (disparador cada 5 minutos, revisarCitas). Lee la pestaña MAESTRO
 *     del Sheet "Leads - Central" (que admin@ comparte con esta cuenta como Editor):
 *     confirma la cita recién agendada (o avisa la hora nueva si cambió) y manda el recordatorio
 *     24 h antes y el de 1 h antes, marcándolos en recordatorio_24h / recordatorio_1h.
 *     El diseño de esos correos lo arma el panel (getforth.app/api/agente/correo/plantilla); si el
 *     panel no responde, sale la versión sencilla de acá.
 *  2. Envía los correos de seguimiento que decide el panel (doPost, web app): a quien WhatsApp no le
 *     llega, a quien no responde y a quien no entró a la llamada (lib/agente/email en fm-clientes).
 *  3. Revisa la bandeja cada 10 minutos (revisarBandeja): si un lead contestó, avisa al panel (que
 *     corta su secuencia y lo pone en "Contactar hoy") y le reenvía el correo a admin@. Si un
 *     correo rebotó, también avisa para no volver a intentarlo.
 *
 * La cita la sigue creando el script de la agenda (apps-script-agenda.gs, cuenta admin@), con la
 * invitación de Google Calendar y el aviso al closer; ese script ya no le escribe al lead.
 *
 * Instalación (una vez, desde el editor de esta cuenta): ejecutar instalar(). Pide permisos, marca
 * como ya confirmadas las citas que existen (para no volver a confirmarlas) y crea los disparadores.
 * Después, Implementar → Nueva implementación → Aplicación web (ejecutar como yo, cualquier usuario)
 * y poner la URL /exec en EMAIL_SENDER_URL de Vercel. La clave va en EMAIL_SENDER_SECRET.
 */

var REC = {
  sheetId: '__SHEET_ID__',
  // La misma clave de EMAIL_SENDER_SECRET en Vercel (no va en el repo, que es público).
  clave: '__EMAIL_SECRET__',
  panel: 'https://www.getforth.app',
  hoja: 'MAESTRO',
  zona: 'America/Bogota',
  remitente: 'Luciano Musella',
  reenviarA: 'admin@getforth.ai',
  duracionMin: 30,
  whatsappComunidad: 'https://chat.whatsapp.com/FJwqTceWj4gBKpYKBAWEWW'
};

// Los títulos de columna de MAESTRO que se usan (los mismos de apps-script-agenda.gs).
var COLUMNAS = [
  ['email', 'email'], ['Nombre', 'nombre'], ['Estado', 'estado'], ['Cita (hora Colombia)', 'cita'],
  ['cita_inicio', 'cita_inicio'], ['Link de Meet', 'meet'],
  ['recordatorio_24h', 'recordatorio_24h'], ['recordatorio_1h', 'recordatorio_1h']
];

function instalar() {
  marcarConfirmadas_();
  var handlers = ['revisarCitas', 'revisarBandeja'];
  ScriptApp.getProjectTriggers().forEach(function (t) { if (handlers.indexOf(t.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('revisarCitas').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('revisarBandeja').timeBased().everyMinutes(10).create();
  // Toca Gmail y la red una vez, para que el permiso quede pedido desde acá.
  GmailApp.getInboxUnreadCount();
  return { listo: true, cuenta: Session.getEffectiveUser().getEmail(), quedan_hoy: MailApp.getRemainingDailyQuota() };
}

/* ------------------------------------------------------------------ */
/* 1. Recordatorios de las citas                                       */
/* ------------------------------------------------------------------ */

function leer_() {
  var hoja = SpreadsheetApp.openById(REC.sheetId).getSheetByName(REC.hoja);
  if (!hoja || hoja.getLastRow() < 2) return null;
  var valores = hoja.getDataRange().getValues();
  var titulos = valores[0];
  var mapa = {};
  COLUMNAS.forEach(function (c) { var i = titulos.indexOf(c[0]); if (i !== -1) mapa[c[1]] = i; });
  ['email', 'estado', 'cita_inicio', 'recordatorio_24h', 'recordatorio_1h'].forEach(function (k) {
    if (mapa[k] === undefined) throw new Error('Falta la columna "' + k + '" en ' + REC.hoja);
  });
  var citas = [];
  for (var i = 1; i < valores.length; i++) {
    var fila = valores[i];
    var o = { fila: i + 1 };
    Object.keys(mapa).forEach(function (k) { var v = fila[mapa[k]]; o[k] = v instanceof Date ? v.toISOString() : String(v == null ? '' : v); });
    o.email = o.email.trim().toLowerCase();
    if (o.estado === 'Agendado' && o.cita_inicio && o.meet && o.email) citas.push(o);
  }
  return { hoja: hoja, mapa: mapa, citas: citas };
}

/** Citas que ya se confirmaron: email → cita_inicio. Así un cambio de hora se avisa una vez. */
function confirmadas_() {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty('confirmadas') || '{}');
}

function guardarConfirmadas_(mapa) {
  // Solo las que no han pasado, para que no crezca sin fin.
  var ahora = Date.now();
  Object.keys(mapa).forEach(function (email) { if (new Date(mapa[email]).getTime() < ahora - 86400000) delete mapa[email]; });
  PropertiesService.getScriptProperties().setProperty('confirmadas', JSON.stringify(mapa));
}

function marcarConfirmadas_() {
  var datos = leer_();
  var mapa = confirmadas_();
  if (datos) datos.citas.forEach(function (c) { mapa[c.email] = c.cita_inicio; });
  guardarConfirmadas_(mapa);
}

// Disparador cada 5 minutos.
function revisarCitas() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var datos = leer_();
    if (!datos) return;
    var confirmadas = confirmadas_();
    var ahora = Date.now();
    datos.citas.forEach(function (c) {
      var falta = new Date(c.cita_inicio).getTime() - ahora;
      if (!(falta > 0)) return;
      try {
        if (confirmadas[c.email] !== c.cita_inicio) {
          var cambio = Boolean(confirmadas[c.email]);
          enviarCita_(c, cambio ? 'cambio' : 'confirmacion');
          confirmadas[c.email] = c.cita_inicio;
          guardarConfirmadas_(confirmadas);
          return; // el recordatorio, en la próxima vuelta
        }
        var tipo = falta <= 75 * 60000 && !c.recordatorio_1h ? '1h' : (falta <= 24 * 3600000 && falta > 3 * 3600000 && !c.recordatorio_24h ? '24h' : '');
        if (!tipo) return;
        enviarCita_(c, tipo);
        // La fila se vuelve a buscar por email justo antes de escribir: el script de la agenda puede haber movido filas.
        marcar_(datos, c.email, tipo === '1h' ? 'recordatorio_1h' : 'recordatorio_24h');
      } catch (err) {
        console.error('No pude escribirle a ' + c.email, err);
      }
    });
  } finally {
    lock.releaseLock();
  }
}

function marcar_(datos, email, columna) {
  var correos = datos.hoja.getRange(2, datos.mapa.email + 1, datos.hoja.getLastRow() - 1, 1).getValues();
  for (var i = correos.length - 1; i >= 0; i--) {
    if (String(correos[i][0]).replace(/^'/, '').trim().toLowerCase() === email) {
      datos.hoja.getRange(i + 2, datos.mapa[columna] + 1).setValue(new Date());
      return;
    }
  }
}

/** El correo de la cita con el diseño del panel; si el panel no responde, la versión sencilla. */
function enviarCita_(c, tipo) {
  var correo = null;
  try {
    var r = UrlFetchApp.fetch(REC.panel + '/api/agente/correo/plantilla', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ secret: REC.clave, kind: tipo, nombre: c.nombre, cita_inicio: c.cita_inicio, meet: c.meet })
    });
    var json = JSON.parse(r.getContentText());
    if (r.getResponseCode() === 200 && json.ok) correo = json;
    else console.warn('El panel no armó el correo (' + r.getResponseCode() + '): ' + r.getContentText().slice(0, 200));
  } catch (err) {
    console.warn('El panel no respondió, sale la versión sencilla', err);
  }
  if (!correo) correo = sencillo_(c, tipo);
  MailApp.sendEmail({ to: c.email, name: REC.remitente, subject: correo.subject, htmlBody: correo.html, body: correo.text || '' });
}

function nombre_(c) { return esc_(String(c.nombre || '').split(' ')[0] || 'hola'); }

function sencillo_(c, tipo) {
  var hola = '<p>Hola ' + nombre_(c) + ',</p>';
  var link = '<p>Entra a la llamada desde este link: <a href="' + esc_(c.meet) + '">' + esc_(c.meet) + '</a></p>';
  if (tipo === 'confirmacion' || tipo === 'cambio') {
    var cambio = tipo === 'cambio';
    return {
      subject: (cambio ? 'Cambiamos la hora de tu llamada · ' : 'Tu llamada quedó agendada · ') + c.cita + ' (hora Colombia)',
      html: hola + (cambio
        ? '<p>Tu conversación con el equipo de Luciano Musella cambió de hora. Ahora es el <b>' + esc_(c.cita) + ' (hora Colombia)</b>.</p>'
        : '<p>Tu conversación de ' + REC.duracionMin + ' minutos con el equipo de Luciano Musella quedó agendada para el <b>' + esc_(c.cita) + ' (hora Colombia)</b>.</p>') +
        link + '<p>También te llegó la invitación de Google Calendar para que la guardes.</p>' +
        (cambio ? '' : '<p>Mientras tanto, únete a la comunidad: <a href="' + REC.whatsappComunidad + '">grupo de WhatsApp</a>.</p>') +
        '<p>Nos vemos pronto.</p>'
    };
  }
  return {
    subject: (tipo === '1h' ? 'En 1 hora: ' : 'Mañana: ') + 'tu llamada con el equipo de Luciano Musella',
    html: hola + '<p>Te recordamos tu llamada del <b>' + esc_(c.cita) + ' (hora Colombia)</b>.</p>' + link
  };
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; });
}

/* ------------------------------------------------------------------ */
/* 2. Correos de seguimiento que decide el panel                       */
/* ------------------------------------------------------------------ */

function responder_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Web app: el panel manda { secret, action: 'enviar', to, subject, html, text }. */
function doPost(e) {
  var datos;
  try {
    datos = JSON.parse(e.postData.contents);
  } catch (err) {
    return responder_({ ok: false, error: 'JSON inválido' });
  }
  if (!datos || datos.secret !== REC.clave) return responder_({ ok: false, error: 'No autorizado' });
  if (datos.action !== 'enviar') return responder_({ ok: false, error: 'Acción desconocida' });
  if (!datos.to || !datos.subject || !datos.html) return responder_({ ok: false, error: 'Falta to, subject o html' });
  try {
    MailApp.sendEmail({ to: datos.to, name: REC.remitente, subject: datos.subject, htmlBody: datos.html, body: datos.text || '' });
    return responder_({ ok: true, quota: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return responder_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return responder_({ ok: true, servicio: 'Correos de Forth (recordatorios@)' });
}

/* ------------------------------------------------------------------ */
/* 3. Respuestas y rebotes                                             */
/* ------------------------------------------------------------------ */

var AUTOMATICO = /^(respuesta autom[aá]tica|automatic reply|auto(matic)?[- ]?reply|out of office|fuera de la oficina|ausente)/i;

// Disparador cada 10 minutos.
function revisarBandeja() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var yo = Session.getEffectiveUser().getEmail().toLowerCase();
    GmailApp.search('in:inbox is:unread newer_than:7d', 0, 50).forEach(function (hilo) {
      hilo.getMessages().forEach(function (m) {
        if (!m.isUnread()) return;
        try {
          procesar_(m, yo);
        } catch (err) {
          console.error('No pude procesar un correo de ' + m.getFrom(), err);
          return; // queda sin leer: se intenta en la próxima vuelta
        }
        m.markRead();
      });
    });
  } finally {
    lock.releaseLock();
  }
}

function correoDe_(texto) {
  var m = String(texto || '').match(/[A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return m ? m[0].toLowerCase() : '';
}

function procesar_(m, yo) {
  var de = correoDe_(m.getFrom());
  if (!de || de === yo) return;
  var asunto = m.getSubject() || '';

  // Rebote: el correo no existe o el buzón no recibe.
  if (/^(mailer-daemon|postmaster)@/.test(de)) {
    var fallido = correoDe_(m.getHeader('X-Failed-Recipients')) || correoDe_((m.getPlainBody() || '').replace(new RegExp(yo, 'gi'), ''));
    if (fallido) avisar_({ type: 'bounce', email: fallido, subject: asunto, at: m.getDate().toISOString() });
    return;
  }
  // Respuestas automáticas (vacaciones, fuera de la oficina): no son una respuesta del lead.
  if (AUTOMATICO.test(asunto) || /auto-replied|auto-generated/i.test(m.getHeader('Auto-Submitted') || '')) return;

  var texto = (m.getPlainBody() || '').split(/\n\s*(El .+ escribió:|On .+ wrote:|-{2,}\s*Original)/)[0].replace(/\s+/g, ' ').trim();
  var r = avisar_({ type: 'reply', email: de, subject: asunto, snippet: texto.slice(0, 300), at: m.getDate().toISOString() });
  // A admin@ le llega todo lo de los leads y cualquier respuesta a un correo nuestro.
  if ((r && r.lead) || /^(re|rv|aw)\s*:/i.test(asunto)) {
    m.forward(REC.reenviarA, { name: REC.remitente, replyTo: de });
  }
}

function avisar_(evento) {
  evento.secret = REC.clave;
  var r = UrlFetchApp.fetch(REC.panel + '/api/agente/correo/eventos', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(evento)
  });
  if (r.getResponseCode() !== 200) throw new Error('El panel respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText());
}

/* ------------------------------------------------------------------ */
/* Pruebas manuales                                                    */
/* ------------------------------------------------------------------ */

/** Manda la confirmación y el recordatorio de 24 h de ejemplo a la cuenta que lo ejecuta. */
function probar() {
  var yo = Session.getEffectiveUser().getEmail();
  var c = { email: yo, nombre: 'Prueba', cita: '04/12/2026 15:00', cita_inicio: '2026-12-04T20:00:00.000Z', meet: 'https://meet.google.com/abc-defg-hij' };
  enviarCita_(c, 'confirmacion');
  enviarCita_(c, '24h');
  return { enviado_a: yo };
}
