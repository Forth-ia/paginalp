const { readBody, parseContact, contactIssues, addAnswers, answerLabels, sheetFields, rulesFor } = require('./_lib/lead.js');
const { sendEvent, clientOf } = require('./_lib/meta.js');
const { callAgenda } = require('./_lib/agenda.js');

// Paso "contacto": el lead queda guardado en MAESTRO aunque abandone el formulario.
// Paso "calificacion": calificado -> Lead (lo que optimizan las campañas);
// no calificado -> LeadNoCalificado, solo para medir.
module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  const data = readBody(req);
  // Sin campo trampa: el autocompletado de los celulares lo llenaba y se perdían leads reales.
  const lead = parseContact(data);
  if (!lead) {
    console.warn('aprende_lead_rejected', { step: data && data.step, linea: data && data.linea === 'empresas' ? 'empresas' : '', campos: contactIssues(data) });
    return res.status(400).json({ ok: false, error: 'contacto' });
  }
  const person = { email: lead.email, nombre: lead.nombre, telefonoMeta: lead.telefonoMeta, fbp: lead.fbp, fbc: lead.fbc };
  // Línea "empresas": agenda de getforth.ai (preguntas de empresas-qualify.js). Sin línea: el programa.
  const linea = data.linea === 'empresas' ? 'empresas' : '';
  const content = linea || 'aprende';
  const fuente = linea ? 'Web · Empresas (getforth.ai)' : undefined;
  const meta = { person, req, id: lead.event_id, url: lead.source_url, custom: { content_name: content }, linea };
  // Empresas: IP y navegador quedan con el lead para mandar el Purchase desde el panel.
  const client = linea ? clientOf(req) : {};

  if (data.step === 'contacto') {
    // Meta primero, para dejar anotado en el Sheets si el evento salió.
    const [event] = await Promise.allSettled([sendEvent({ ...meta, name: 'FormularioIniciado' })]);
    const [sheet] = await Promise.allSettled([
      callAgenda('contacto', { ...sheetFields(lead), ...client, fuente, linea: linea ? 'Empresas' : undefined, evento_meta: event.status === 'fulfilled' ? 'FormularioIniciado' : undefined })
        .then(r => { if (!r.ok) throw new Error(r.error); })
    ]);
    logFailures('contacto', event, sheet);
    return res.status(200).json({ ok: true });
  }

  // Páginas en caché de antes del paso de contacto mandan todo junto, sin "step".
  if (!addAnswers(lead, data)) return res.status(400).json({ ok: false });
  const { qualify, priority } = rulesFor(lead.linea);
  const qualified = qualify(lead);
  const eventName = qualified ? 'Lead' : 'LeadNoCalificado';
  // Meta primero, para dejar anotado en el Sheets si el evento salió.
  const [event] = await Promise.allSettled([
    sendEvent({ ...meta, name: eventName, custom: { content_name: content, lead_status: qualified ? 'calificado' : 'no_calificado' } })
  ]);
  const [sheet] = await Promise.allSettled([
    callAgenda('calificacion', {
      ...sheetFields(lead), ...client, ...answerLabels(lead), reto: lead.reto, calificado: qualified, prioridad: priority(lead),
      fuente, linea: linea ? 'Empresas' : undefined,
      evento_meta: event.status === 'fulfilled' ? eventName : undefined
    }).then(r => { if (!r.ok) throw new Error(r.error); })
  ]);
  logFailures('calificacion', event, sheet);
  return res.status(200).json({ ok: true, qualified });
};

function logFailures(step, ...results) {
  results.forEach(r => { if (r.status === 'rejected') console.error('aprende_lead_failed', { step, error: r.reason && r.reason.message }); });
}
