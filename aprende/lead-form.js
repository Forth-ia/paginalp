/* /aprende — agenda integrada en la sección "Cómo empezar" (estilo acquisition.com).
   1. Contacto: apenas está completo se despliegan las preguntas en el mismo panel, y queda
      guardado en el Sheets MAESTRO aunque abandone (FormularioIniciado).
   2. Preguntas: la regla de aprende-qualify.js decide en el navegador, así el calendario abre
      al instante; el servidor guarda y manda Lead / LeadNoCalificado en segundo plano.
      Prioritarios: solo horarios de admin@getforth.ai.
   3. Agenda: horario libre de los closers -> Schedule. Cada evento va por pixel + API de
      Conversiones con el mismo event_id.
   Línea: sin data-linea en el formulario son las preguntas del programa (aprende-qualify.js);
   con data-linea="empresas", las de la agenda para empresas (empresas-qualify.js). */
(function () {
  'use strict';
  var d = document, w = window;
  var form = d.getElementById('leadForm');
  var LINEA = form ? form.getAttribute('data-linea') || '' : '';
  var rules = LINEA === 'empresas' ? w.empresasQualify : w.aprendeQualify;
  if (!form || !rules) return;
  // El campo trampa se quita: el autocompletado del celular lo llenaba y el lead se perdía.
  if (form.elements.website) form.elements.website.remove();
  var Q = rules.QUESTIONS, qualify = rules.qualify, priority = rules.priority, QKEYS = Object.keys(Q);
  // Nombre del contenido en los eventos de Meta (el del programa se queda como estaba).
  var CONTENT = LINEA || 'aprende';
  // Empresas se trata de usted; el programa, de tú.
  function say(tu, usted) { return LINEA === 'empresas' ? usted : tu; }
  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
  var book = d.getElementById('agenda'), summary = d.getElementById('lfSummary');
  var more = d.getElementById('lfMore'), errBox = d.getElementById('lfErr'), el = form.elements;

  // UTMs de la visita: se conservan si la persona navega antes de llenar el formulario.
  var utm = {};
  try {
    var qs = new URLSearchParams(location.search);
    UTM_KEYS.forEach(function (k) { if (qs.get(k)) utm[k] = qs.get(k); });
    // ID del anuncio de Meta: utm_id={{ad.id}} o, en anuncios más viejos, h_ad_id={{ad.id}}.
    if (!utm.utm_id && /^\d{6,25}$/.test(qs.get('h_ad_id') || '')) utm.utm_id = qs.get('h_ad_id');
    if (Object.keys(utm).length) sessionStorage.setItem('ap_utm', JSON.stringify(utm));
    else utm = JSON.parse(sessionStorage.getItem('ap_utm') || '{}');
  } catch (e) {}

  // Preguntas como listas desplegables, generadas desde aprende-qualify.js.
  var holder = d.getElementById('lfQuestions');
  QKEYS.forEach(function (name) {
    var html = '<div class="lf__field" data-field="' + name + '"><label class="lf__label" for="lf_' + name + '">' + Q[name].label + ' <i>*</i></label>' +
      '<select id="lf_' + name + '" name="' + name + '" class="is-empty"><option value="">' + say('Selecciona', 'Seleccione') + '</option>';
    Object.keys(Q[name].options).forEach(function (value) { html += '<option value="' + value + '">' + Q[name].options[value] + '</option>'; });
    holder.insertAdjacentHTML('beforeend', html + '</select></div>');
  });

  el.pais.innerHTML = rules.COUNTRIES.map(function (c) {
    return '<option value="' + c[0] + '">' + c[0] + ' +' + c[1] + '</option>';
  }).join('');

  var contact = null, sentKey = '', qualifyReq = null, retryQualify = null, sending = false;

  function bookStep(n) {
    book.querySelectorAll('[data-bstep]').forEach(function (x) { x.classList.toggle('is-on', Number(x.getAttribute('data-bstep')) <= n); });
  }
  function newId(prefix) { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function firstName() { return contact.nombre.split(' ')[0]; }
  function names(root) { root.querySelectorAll('[data-name]').forEach(function (x) { x.textContent = firstName(); }); }
  /* ---------- Embudo fino de la agenda (solo PostHog y solo empresas; Meta no los recibe) ----------
     FormularioVisto, CampoLleno {campo}, PreguntasVistas, PreguntaRespondida {pregunta} y, al irse,
     SalidaAgenda {ultimo_paso, campos, preguntas}: en qué paso exacto se fue cada persona. */
  var PASOS = ['vio_formulario', 'empezo', 'datos_completos', 'respondiendo', 'termino', 'vio_horarios', 'eligio_horario'];
  var PASO_DE = { FormularioTocado: 'empezo', FormularioIniciado: 'datos_completos', Lead: 'termino', HorariosVistos: 'vio_horarios', HorarioElegido: 'eligio_horario' };
  var CONTACTO = ['telefono', 'nombre', 'apellido', 'email'];
  var paso = 'llego', cerrado = false, phSent = {};
  function ph(name, params, beacon) {
    var key = name + JSON.stringify(params || {});
    if (LINEA !== 'empresas' || phSent[key] || !(w.posthog && w.posthog.capture)) return;
    phSent[key] = true;
    try { w.posthog.capture(name, params || {}, beacon ? { transport: 'sendBeacon' } : undefined); } catch (err) {}
  }
  function avanzar(p) { if (PASOS.indexOf(p) > PASOS.indexOf(paso)) paso = p; }
  // No calificar o agendar cierra el recorrido: ya no es una salida a mitad de camino.
  function seguir(name) {
    if (PASO_DE[name]) avanzar(PASO_DE[name]);
    if (name === 'LeadNoCalificado' || name === 'Schedule') cerrado = true;
  }

  function pixel(kind, name, params, id) {
    seguir(name);
    // Los mismos pasos van a PostHog (solo getforth.ai lo carga), para el embudo por versión.
    if (w.posthog && w.posthog.capture) try { w.posthog.capture(name, params || {}); } catch (err) {}
    if (typeof w.fbq !== 'function') return;
    try { w.fbq(kind, name, params, { eventID: id }); } catch (err) {}
  }
  // Pasos del embudo de empresas en el pixel (el programa se queda como estaba).
  var stepsSent = {};
  function funnel(name, params) {
    var key = name + JSON.stringify(params || {});
    if (LINEA !== 'empresas' || stepsSent[key]) return;
    stepsSent[key] = true;
    pixel('trackCustom', name, Object.assign({ content_name: CONTENT }, params), newId('paso'));
  }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
  }

  function cookie(name) {
    var m = d.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function fbc() {
    var value = cookie('_fbc');
    if (value) return value;
    try { var id = new URLSearchParams(location.search).get('fbclid'); if (id) return 'fb.1.' + Date.now() + '.' + id; } catch (e) {}
    return '';
  }
  function withContact(extra) {
    var data = { nombre: contact.nombre, email: contact.email, telefono: contact.telefono, pais: contact.pais,
      source_url: location.href.split('#')[0], fbp: cookie('_fbp'), fbc: fbc(), utm: utm };
    if (LINEA) data.linea = LINEA;
    Object.keys(extra).forEach(function (k) { data[k] = extra[k]; });
    return data;
  }

  /* ---------- paso 1: contacto ---------- */
  // Campos de contacto que están mal (vacío = todo bien).
  function contactErrors() {
    var tel = el.telefono.value.trim(), digits = tel.replace(/\D/g, ''), email = el.email.value.trim(), bad = [];
    if (!/^[+\d\s().-]+$/.test(tel) || digits.length < 6 || digits.length > 15) bad.push('telefono');
    ['nombre', 'apellido'].forEach(function (k) {
      var v = el[k].value.trim();
      if (!v || /^[=+@-]/.test(v)) bad.push(k);
    });
    if (!EMAIL_RE.test(email) || /^[=+@-]/.test(email)) bad.push('email');
    return bad;
  }
  function readContact() {
    return { nombre: (el.nombre.value.trim() + ' ' + el.apellido.value.trim()).trim(), email: el.email.value.trim(),
      telefono: el.telefono.value.trim(), pais: el.pais.value };
  }
  function mark(fields) {
    form.querySelectorAll('[data-field]').forEach(function (f) { f.classList.toggle('is-invalid', fields.indexOf(f.getAttribute('data-field')) !== -1); });
  }
  function showErr(text) { errBox.textContent = text || ''; errBox.hidden = !text; }

  // Con el contacto completo se despliegan las preguntas, sin botón de por medio.
  function reveal() {
    if (!more.hidden || contactErrors().length) return;
    more.hidden = false;
    preguntasVistas();
    loadSlots();
  }
  function preguntasVistas() { avanzar('datos_completos'); ph('PreguntasVistas'); }
  // FormularioIniciado + guardado en MAESTRO, una vez por cada contacto distinto.
  function saveContact() {
    if (contactErrors().length) return;
    contact = readContact();
    var key = [contact.nombre, contact.email, contact.telefono, contact.pais].join('|');
    if (key === sentKey) return;
    sentKey = key;
    var id = newId('form');
    pixel('trackCustom', 'FormularioIniciado', { content_name: CONTENT }, id);
    post('/api/aprende-lead', withContact({ step: 'contacto', event_id: id })).catch(function () {});
  }

  function answers() {
    var a = { reto: el.reto.value.trim() };
    QKEYS.forEach(function (k) { a[k] = el[k].value; });
    return a;
  }
  // Si las respuestas ya lo hacen prioritario, sus horarios se van cargando.
  function prefetchPriority() { if (priority(answers())) loadSlots(false, true); }

  // El autocompletado puede dejar el país en blanco: vuelve al primero de la lista.
  function fixCountry() { if (!el.pais.value) el.pais.selectedIndex = 0; }

  form.addEventListener('input', function (e) {
    fixCountry(); funnel('FormularioTocado');
    var f = e.target.closest('[data-field]');
    if (f) f.classList.remove('is-invalid');
    showErr('');
    reveal();
  });
  form.addEventListener('change', function (e) {
    if (e.target.tagName === 'SELECT') e.target.classList.toggle('is-empty', !e.target.value);
    reveal();
    if (more.contains(e.target)) prefetchPriority();
  });
  // Embudo fino: cada dato de contacto bien escrito y cada pregunta respondida, una vez.
  function llenos() {
    var bad = contactErrors();
    return CONTACTO.filter(function (k) { return el[k].value.trim() && bad.indexOf(k) === -1; });
  }
  function respondidas() {
    var a = answers();
    return QKEYS.filter(function (k) { return a[k]; }).concat(a.reto.length >= 3 ? ['reto'] : []);
  }
  function medirCampo(e) {
    var name = e.target && e.target.name;
    if (CONTACTO.indexOf(name) !== -1 && llenos().indexOf(name) !== -1) ph('CampoLleno', { campo: name });
    if ((QKEYS.indexOf(name) !== -1 || name === 'reto') && respondidas().indexOf(name) !== -1) {
      avanzar('respondiendo'); ph('PreguntaRespondida', { pregunta: name });
    }
  }
  form.addEventListener('change', medirCampo);
  form.addEventListener('focusout', medirCampo);
  if ('IntersectionObserver' in w) {
    var visto = new IntersectionObserver(function (entries) {
      if (!entries.some(function (x) { return x.isIntersecting; })) return;
      visto.disconnect(); avanzar('vio_formulario'); ph('FormularioVisto');
    }, { threshold: 0.3 });
    visto.observe(form);
  } else { avanzar('vio_formulario'); ph('FormularioVisto'); }
  // Al salir (cerrar, cambiar de app o de pestaña) queda el último paso; si vuelve y avanza, se manda el nuevo.
  function salida() {
    if (cerrado || d.visibilityState === 'visible') return;
    ph('SalidaAgenda', { ultimo_paso: paso, campos: llenos().length, preguntas: respondidas().length }, true);
  }
  d.addEventListener('visibilitychange', salida);
  w.addEventListener('pagehide', function () { if (!cerrado) ph('SalidaAgenda', { ultimo_paso: paso, campos: llenos().length, preguntas: respondidas().length }, true); });

  // Al pasar a las preguntas (o salir del contacto ya completo) queda guardado el contacto.
  form.addEventListener('focusout', function () {
    setTimeout(function () { if (!more.hidden) saveContact(); }, 0);
  });

  /* ---------- paso 2: calificación ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    fixCountry();
    var bad = contactErrors();
    if (bad.length) { funnel('ErrorFormulario', { campos: bad.join(',') }); mark(bad); showErr(say('Revisa los campos marcados.', 'Revise los campos marcados.')); return; }
    if (more.hidden) { more.hidden = false; preguntasVistas(); loadSlots(); }
    var a = answers();
    bad = QKEYS.filter(function (k) { return !a[k]; });
    // Empresas: la pregunta abierta es opcional.
    if (LINEA !== 'empresas' && a.reto.length < 3) bad.push('reto');
    if (bad.length) {
      funnel('ErrorFormulario', { campos: bad.join(',') });
      mark(bad); showErr(say('Responde las preguntas marcadas para continuar.', 'Responda las preguntas marcadas para continuar.'));
      var first = form.querySelector('[data-field="' + bad[0] + '"] select, [data-field="' + bad[0] + '"] textarea');
      if (first) first.focus();
      return;
    }
    mark([]); showErr('');
    saveContact();
    contact = readContact();
    sending = true;

    var data = withContact(a);
    data.step = 'calificacion'; data.event_id = newId('lead');
    var qualified = qualify(a);
    if (qualified) pixel('track', 'Lead', { content_name: CONTENT, lead_status: 'calificado' }, data.event_id);
    else pixel('trackCustom', 'LeadNoCalificado', { content_name: CONTENT, lead_status: 'no_calificado' }, data.event_id);
    // Se guarda en segundo plano (el Sheets acepta contacto y calificación en cualquier orden);
    // agendar espera a que termine.
    var sendQualify = function () {
      return post('/api/aprende-lead', data).then(function (r) {
        if (!r.ok) throw new Error(r.status === 400 ? 'datos' : 'lead');
        return r.json();
      });
    };
    retryQualify = sendQualify;
    qualifyReq = sendQualify().catch(function () { return sendQualify(); });
    // Si el servidor no acepta los datos, vuelve al formulario en vez de dejar elegir una hora que no se puede confirmar.
    qualifyReq.catch(function (err) { if (err.message === 'datos') backToForm(); });

    form.hidden = true;
    if (qualified) return openCalendar(priority(a));
    var notFit = d.getElementById('lfNotFit');
    cal.hidden = true; book.classList.add('book--single');
    names(notFit); notFit.hidden = false;
    book.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function backToForm() {
    funnel('ErrorFormulario', { campos: 'servidor' });
    sending = false; form.hidden = false; summary.hidden = true; bookStep(1);
    d.getElementById('lfNotFit').hidden = true; book.classList.remove('book--single');
    cal.hidden = false; cal.classList.add('is-locked');
    mark(['telefono', 'email']);
    showErr(say('No pudimos guardar tus datos. Revisa tu WhatsApp y tu email, por favor.', 'No pudimos guardar sus datos. Revise su WhatsApp y su email, por favor.'));
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- paso 3: calendario ---------- */
  var cal = d.getElementById('lfCal');
  var $ = function (sel) { return cal.querySelector(sel); };
  var byDay = {}, monthCursor = null, firstMonth = null, lastMonth = null, selectedDay = '', selectedSlot = '', booking = false;
  var TZ = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'tu zona').replace(/_/g, ' ');
  var dayKey = function (date) { return date.getFullYear() + '-' + ('0' + (date.getMonth() + 1)).slice(-2) + '-' + ('0' + date.getDate()).slice(-2); };
  var upper = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var fmtDay = function (date) { return date.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }); };
  var fmtTime = function (date) { return date.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' }); };

  // Horarios generales y los del closer prioritario (admin@getforth.ai), cada uno se pide una
  // sola vez y antes de que la persona termine el formulario. force: saltar el caché (409).
  var slotsReq = {}, prioritySlots = false;
  function loadSlots(force, prio) {
    // Empresas: las llamadas son solo con el closer principal, califique como prioritario o no.
    if (LINEA === 'empresas') prio = 'principal';
    var key = prio === 'principal' ? 'e' : prio ? 'p' : 'g';
    if (slotsReq[key] && !force) return slotsReq[key];
    var qs = [prio === 'principal' ? 'p=2' : prio ? 'p=1' : '', force ? 't=' + Date.now() : ''].filter(Boolean).join('&');
    var req = fetch('/api/aprende-agenda' + (qs ? '?' + qs : ''))
      .then(function (r) { if (!r.ok) throw new Error('slots'); return r.json(); })
      .then(function (r) { return r.slots || []; });
    slotsReq[key] = req;
    req.catch(function () { if (slotsReq[key] === req) delete slotsReq[key]; });
    return req;
  }

  // El calendario se ve (bloqueado) desde que la sección se acerca a la pantalla.
  $('[data-tz]').textContent = TZ;
  monthCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  firstMonth = lastMonth = monthCursor;
  renderMonth();
  $('[data-cal-loading]').hidden = true;
  var preload = function () { loadSlots().then(function (s) { if (cal.classList.contains('is-locked')) renderSlots(s); }, function () {}); };
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); preload(); } }, { rootMargin: '600px 0px' });
    io.observe(book);
  } else preload();

  function openCalendar(prio) {
    names(cal); names(summary);
    $('[data-cal-closed]').hidden = true; $('[data-cal-open]').hidden = false;
    summary.querySelector('[data-summary-who]').textContent = contact.nombre + ' · ' + contact.email;
    summary.hidden = false; bookStep(2);
    prioritySlots = prio;
    cal.classList.remove('is-locked'); cal.classList.add('is-loading'); $('[data-cal-loading]').hidden = false;
    if (w.matchMedia('(max-width: 900px)').matches) cal.scrollIntoView({ behavior: 'smooth', block: 'start' });
    loadSlots(false, prio).catch(function () { return loadSlots(true, prio); }).then(renderSlots, function () {
      showError(say('No pudimos cargar los horarios. Recarga la página o escríbenos por WhatsApp para agendar.', 'No pudimos cargar los horarios. Recargue la página o escríbanos por WhatsApp para agendar.'));
    });
  }

  function renderSlots(slots) {
    cal.classList.remove('is-loading'); $('[data-cal-loading]').hidden = true;
    byDay = {};
    slots.forEach(function (iso) { var t = new Date(iso); (byDay[dayKey(t)] = byDay[dayKey(t)] || []).push(t); });
    var days = Object.keys(byDay).sort();
    if (!days.length) {
      if (cal.classList.contains('is-locked')) return;
      cal.querySelector('.cal__grid').hidden = true;
      return showError(say('En este momento no hay horarios libres en los próximos días. Te escribiremos por WhatsApp para agendar tu llamada.', 'En este momento no hay horarios libres en los próximos días. Le escribiremos por WhatsApp para agendar la conversación.'));
    }
    var first = new Date(days[0] + 'T12:00:00'), last = new Date(days[days.length - 1] + 'T12:00:00');
    firstMonth = new Date(first.getFullYear(), first.getMonth(), 1);
    lastMonth = new Date(last.getFullYear(), last.getMonth(), 1);
    if (!monthCursor || monthCursor < firstMonth || monthCursor > lastMonth) monthCursor = firstMonth;
    if (!byDay[selectedDay]) { selectedDay = days[0]; selectedSlot = ''; }
    renderMonth(); renderTimes();
    if (!cal.classList.contains('is-locked')) funnel('HorariosVistos');
  }

  function renderMonth() {
    $('[data-month]').textContent = upper(monthCursor.toLocaleDateString('es', { month: 'long', year: 'numeric' }));
    $('[data-month-prev]').disabled = monthCursor <= firstMonth;
    $('[data-month-next]').disabled = monthCursor >= lastMonth;
    var y = monthCursor.getFullYear(), m = monthCursor.getMonth();
    var offset = (new Date(y, m, 1).getDay() + 6) % 7, total = new Date(y, m + 1, 0).getDate(), html = '';
    for (var i = 0; i < offset; i++) html += '<span></span>';
    for (var day = 1; day <= total; day++) {
      var key = dayKey(new Date(y, m, day)), open = !!byDay[key];
      html += '<button type="button" data-day="' + key + '" class="' + (open ? 'is-open' : '') + (key === selectedDay ? ' is-sel' : '') + '"' +
        (open ? '' : ' disabled') + ' aria-label="' + fmtDay(new Date(y, m, day)) + (open ? '' : ', sin horarios') + '">' + day + '</button>';
    }
    $('[data-days]').innerHTML = html;
  }

  function renderTimes() {
    var times = byDay[selectedDay] || [];
    $('[data-day-label]').textContent = times.length ? upper(fmtDay(times[0])) : say('Elige un día disponible', 'Elija un día disponible');
    $('[data-times]').innerHTML = times.map(function (t) {
      var iso = t.toISOString();
      return '<button type="button" data-slot="' + iso + '" class="' + (iso === selectedSlot ? 'is-sel' : '') + '">' + fmtTime(t) + '</button>';
    }).join('');
    var confirm = $('[data-confirm]');
    confirm.hidden = !selectedSlot;
    if (selectedSlot) $('[data-pick]').textContent = fmtDay(new Date(selectedSlot)) + ' · ' + fmtTime(new Date(selectedSlot));
  }

  function showError(text) { var el = $('[data-cal-err]'); el.textContent = text; el.hidden = !text; cal.classList.remove('is-loading'); $('[data-cal-loading]').hidden = true; }

  $('[data-month-prev]').addEventListener('click', function () { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1); renderMonth(); });
  $('[data-month-next]').addEventListener('click', function () { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1); renderMonth(); });
  $('[data-days]').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-day]');
    if (!b || b.disabled) return;
    selectedDay = b.getAttribute('data-day'); selectedSlot = '';
    renderMonth(); renderTimes();
  });
  $('[data-times]').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-slot]');
    if (!b) return;
    selectedSlot = b.getAttribute('data-slot'); showError(''); funnel('HorarioElegido');
    renderTimes();
    $('[data-book]').focus({ preventScroll: true });
  });

  $('[data-book]').addEventListener('click', function () {
    if (booking || !selectedSlot) return;
    booking = true;
    var button = $('[data-book]'), label = button.textContent, id = newId('schedule');
    button.disabled = true; button.textContent = say('Confirmando, unos segundos…', 'Confirmando, unos segundos…'); showError('');
    // Primero tiene que quedar guardada la calificación (normalmente ya terminó).
    // Si no se pudo guardar (sin conexión), se reintenta aquí.
    qualifyReq = (qualifyReq || Promise.resolve()).catch(function () { return retryQualify(); });
    qualifyReq.catch(function () {})
      .then(function () { return post('/api/aprende-agenda', withContact({ inicio: selectedSlot, event_id: id })); })
      .then(function (r) { return r.json().then(function (body) { return { status: r.status, body: body }; }); })
      .then(function (r) {
        if (r.status === 409) {
          selectedSlot = '';
          showError(say('Ese horario se acaba de ocupar. Elige otro, por favor.', 'Ese horario se acaba de ocupar. Elija otro, por favor.'));
          return loadSlots(true, prioritySlots).then(renderSlots);
        }
        if (!r.body.ok) throw new Error('book');
        if (!r.body.ya_agendado && !r.body.cambiada) pixel('track', 'Schedule', { content_name: CONTENT }, id);
        done(r.body.cita);
      })
      .catch(function () { funnel('ErrorAgendar'); showError(say('No pudimos confirmar tu llamada. Inténtalo de nuevo en unos segundos.', 'No pudimos confirmar la conversación. Inténtelo de nuevo en unos segundos.')); })
      .then(function () { booking = false; button.disabled = false; button.textContent = label; });
  });

  function done(cita) {
    var start = new Date(cita.inicio);
    var panel = d.getElementById('lfDone');
    names(panel);
    panel.querySelector('[data-when]').textContent = fmtDay(start) + ' · ' + fmtTime(start) + ' (' + TZ + ')';
    panel.querySelector('[data-email]').textContent = contact.email;
    var meet = panel.querySelector('[data-meet]');
    if (cita.meet) { meet.href = cita.meet; meet.hidden = false; }
    summary.querySelector('[data-summary-who]').textContent = fmtDay(start) + ' · ' + fmtTime(start);
    cal.hidden = true; panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

})();
