// Los leads de ManyChat van a "ManyChat - Orgánicos" del Sheets central, vía el
// Apps Script de agenda (apps-script-agenda.gs). URL y clave solo en Vercel.
const { parseUtm } = require('./_lib/lead.js');
const RESOURCES = new Map([
  ['chatgpt-skydive', 'ChatGPT Skydive: qué es, cómo activarlo y qué pedirle para tu negocio'],
  ['vender-mas-claude', 'Cómo vender más utilizando Claude'],
  ['claude-duet', 'Claude Duet: guía completa para instalarlo y ponerlo a trabajar'],
  ['mejorar-app-claude', 'Cómo hacer mejor tu propia app con Claude'],
  ['astra-demos-prompts', 'Astra 6.3: las demos y los prompts para empezar'],
  ['widget-claude', 'Cómo crear tu propio widget con Claude'],
  ['dirigir-video-ia-astra-happywan', 'Cómo dirigir un video con IA: Astra + C++ + HappyWan'],
  ['loop-productivo-panel-equipo', 'El loop productivo: guía para montar el panel de tu equipo con Claude'],
  ['astra-vs-opus-comparaciones', 'Astra 6.3 vs. Opus 5.6: las comparaciones completas'],
  ['robale-clientes-competencia-ia', 'Róbale clientes a tu competencia con IA'],
  ['arm-crm-agente-ia', 'ARM: un CRM con un agente de IA que lee tus chats y ordena tus leads solo'],
  ['jefe-operaciones-ia', 'Construye tu jefe de operaciones con IA en Code'],
  ['sistema-operativo-agentes-ia', 'Cómo crear tu propio sistema operativo de agentes de IA (Content OS)'],
  ['ejercito-7-agentes-contenido', 'El ejército de 7 agentes que crea contenido por ti'],
  ['automatizar-trabajo-claude', 'Cómo automatizar tu trabajo con Claude'],
  ['editar-reels-claude', 'Instala y usa el skill para Editar Reels con Claude'],
  ['mapa-5-agentes-contenido', 'El mapa de mis 5 agentes de contenido'],
  ['checklist-geo-chatgpt', 'Checklist GEO: cómo aparecer en las recomendaciones de ChatGPT'],
  ['agente-ia-whatsapp-prompt', 'Ten tu propio agente de IA en WhatsApp: prompt'],
  ['servicio-con-ia-3-piezas', 'Cómo convertir lo que ya haces en un servicio con IA'],
  ['empresa-agentes-ia-relay', 'Cómo montar tu propia empresa operada por agentes de IA'],
  ['3-skills-diseno-web', '3 skills de diseño para mejorar tus páginas web'],
  ['claude-meetings-google-meet', 'Cómo meter a Claude en tus reuniones de Google Meet'],
  ['seguimiento-leads-ia', 'Cómo automatizar el seguimiento de tus leads con IA (sistema de 14 días)'],
  ['second-brain-obsidian-claude', 'Obsidian + Nexus + Claude: Construye un Second Brain que realmente recuerda tu trabajo'],
  ['5-agentes-meta-ads', 'El prompt de los 5 agentes que vigilan tu pauta'],
  ['3-sistemas-ia-contenido', 'Los 3 sistemas de IA que tienes que construir'],
  ['small-business-claude', 'Small Business: El plugin de Claude que gestiona tu negocio completo'],
  ['diseno-web-claude', 'Diseño Web con Claude: Los 3 Recursos que Eliminan los Resultados Genéricos'],
  ['oficina-virtual-claude-code', 'Cómo crear tu propia oficina virtual'],
  ['skills-marketing-claude', '6 habilidades que hacen de Claude un genio del Marketing'],
  ['3-automatizaciones-recuperar-tiempo', '3 automatizaciones para recuperar tiempo'],
  ['jev-analizar-anuncios-competencia', 'Cómo usar Jev para analizar los anuncios de tu competencia'],
  ['presentaciones-claude-lovable', 'Cómo crear presentaciones increíbles con Claude + Lovable'],
  ['virality-predictor-higgsfield', 'Virality Predictor de Higgsfield + Claude'],
  ['gestion-archivos-ia', 'Gestión de archivos con AI'],
  ['5-mcps-claude', '5 MCPs que vuelven a Claude un agente'],
  ['120-apps-con-ia', '120 apps para construir con IA'],
  ['firecrawl-claude', 'Claude + Firecrawl'],
  ['ugc-arcads-claude-code', 'Anuncios UGC con Claude Code y Arcads'],
  ['github-primer-repo', 'Tu primer REPO con GitHub'],
  ['ai-stack-tyler-denk', 'AI Stack de Tyler Denk (beehiiv)'],
  ['skill-escritura-linkedin', 'Skill de escritura para LinkedIn'],
  ['skill-debrief-claude', 'Skill Debrief en Claude (Notion + Google Calendar)'],
  ['4-mcps-agente-real', '4 MCPs que convierten a Claude en un agente real'],
  ['stanford-ai-index-2026', 'AI Index 2026 de Stanford'],
  ['video-explicativo-hyperframes', 'Video explicativo con HyperFrames'],
  ['alternativa-adobe-craft', 'Alternativa a Adobe con Claude'],
  ['roast-room', 'Roast Room'],
  ['mods-claude-code', 'Mods para Claude Code'],
  ['obscura-claude-code', 'Obscura + Claude Code'],
  ['chatgpt-dots', 'ChatGPT Dots'],
  ['5-trucos-ocultos-claude', '5 trucos ocultos de Claude: los prompts'],
  ['claude-maquina-de-leads', 'Convierte Claude en una máquina de leads'],
  ['sales-coach-assistant', 'Sales Coach Assistant'],
  ['everything-claude-code', '63 agentes de AI · ECC'],
  ['skillspector', 'SkillSpector'],
  ['claude-productivity', 'Claude Productivity'],
  ['claude-for-legal', 'Claude for Legal'],
  ['google-skills-claude', 'Google Skills para Claude'],
  ['linkedin-skills', '11 LinkedIn Skills'],
  ['claude-human-resources', 'Claude for Human Resources'],
  ['higgsfield-codex-cli', 'Crea contenido con Higgsfield + Codex CLI'],
  ['claude-code-codex-plugin', 'Claude Code + Codex: Plugin Oficial'],
  ['fable-orquesta-codex-ejecuta', 'Fable orquesta, Codex ejecuta'],
  ['instagram-agent-skill-claude', 'Instagram Agent Skill en Claude']
  ,['la-maquina-de-uno', 'La máquina de UNO']
  ,['jarvis-claude-code', 'Cómo construir tu propio Jarvis con Claude Code y ElevenLabs']
]);
// Pregunta "¿Quién eres?" de los formularios que la piden (mismas opciones que el <select> del acceso).
const PERFILES = {
  dueno: 'Dueño de negocio', emprender: 'Quiero emprender',
  empresa: 'Trabajo en una empresa y quiero implementar IA en sus procesos',
  aprendiendo: 'Estoy aprendiendo IA', otro: 'Otro'
};
const PIDEN_PERFIL = new Set(['chatgpt-skydive', 'vender-mas-claude', 'claude-duet', 'mejorar-app-claude', 'astra-demos-prompts', 'widget-claude', 'dirigir-video-ia-astra-happywan', 'loop-productivo-panel-equipo', 'astra-vs-opus-comparaciones', 'robale-clientes-competencia-ia', 'arm-crm-agente-ia', 'jefe-operaciones-ia', 'sistema-operativo-agentes-ia', 'ejercito-7-agentes-contenido', 'automatizar-trabajo-claude', 'editar-reels-claude', 'mapa-5-agentes-contenido', 'checklist-geo-chatgpt', 'agente-ia-whatsapp-prompt', 'servicio-con-ia-3-piezas', 'second-brain-obsidian-claude', 'empresa-agentes-ia-relay', '3-skills-diseno-web', 'claude-meetings-google-meet', 'instagram-agent-skill-claude', 'jarvis-claude-code']);

function collectorError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

async function readConfirmation(response) {
  if (!response.ok) throw collectorError('collector_http_' + response.status);
  let result;
  try { result = await response.json(); }
  catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') throw error;
    throw collectorError('collector_invalid_response');
  }
  if (result.ok !== true) throw collectorError('collector_rejected');
}

async function saveLead(data) {
  const started = Date.now();
  let stage = 'save';
  try {
    // Apps Script writes on POST, then redirects to a separate confirmation URL.
    // Retry only the confirmation GET: repeating the POST could duplicate a lead.
    if (!process.env.AGENDA_SCRIPT_URL || !process.env.AGENDA_SECRET) throw collectorError('collector_not_configured');
    const response = await fetch(process.env.AGENDA_SCRIPT_URL, {
      method: 'POST', redirect: 'manual',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      // Allow cold starts, leaving 27 seconds for confirmation within the 90s limit.
      body: JSON.stringify({ ...data, action: 'organico', secret: process.env.AGENDA_SECRET }), signal: AbortSignal.timeout(60000)
    });
    if (![301, 302, 303].includes(response.status)) return await readConfirmation(response);
    const location = response.headers.get('location');
    const confirmation = location && new URL(location);
    if (!confirmation || confirmation.protocol !== 'https:' || confirmation.hostname !== 'script.googleusercontent.com') {
      throw collectorError('collector_unexpected_redirect');
    }
    stage = 'confirmation';
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        // Do not immediately repeat a transient 404/HTML response from Google.
        if (attempt > 0) await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        const result = await fetch(confirmation.href, {
          cache: 'no-store',
          headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
          signal: AbortSignal.timeout(8000)
        });
        await readConfirmation(result);
        return;
      } catch (error) {
        if (error.code === 'collector_rejected' || attempt === 2) throw error;
      }
    }
  } catch (error) {
    error.stage = stage;
    error.elapsedMs = Date.now() - started;
    throw error;
  }
}

// Only confirm access after the existing collector confirms the row was saved.
module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  let data;
  try {
    data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch (_) {
    return res.status(400).json({ ok: false });
  }
  if (!data || typeof data.nombre !== 'string' || typeof data.email !== 'string' || typeof data.telefono !== 'string') {
    return res.status(400).json({ ok: false });
  }
  // Preserve submissions from previously cached Productivity pages.
  const resource = data.resource === undefined ? 'claude-productivity' : data.resource;
  if (!RESOURCES.has(resource)) return res.status(400).json({ ok: false });
  const nombre = data.nombre.trim();
  const email = data.email.trim();
  const telefono = data.telefono.replace(/\D/g, '');
  if (nombre.length < 2 || nombre.length > 120 || /^[=+@-]/.test(nombre) ||
      email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || /^[=+@-]/.test(email) ||
      !/^[+\d\s().-]+$/.test(data.telefono) || telefono.length < 7 || telefono.length > 15) {
    return res.status(400).json({ ok: false });
  }
  const perfil = data.perfil === undefined || data.perfil === '' ? undefined : data.perfil;
  if (perfil !== undefined && !Object.prototype.hasOwnProperty.call(PERFILES, perfil)) return res.status(400).json({ ok: false });
  if (PIDEN_PERFIL.has(resource) && perfil === undefined) return res.status(400).json({ ok: false });
  try {
    // utm_content del link de ManyChat = qué reel o publicación trajo al lead.
    await saveLead({ nombre, email, telefono, fuente: 'ManyChat · ' + RESOURCES.get(resource), recurso: RESOURCES.get(resource), perfil: perfil && PERFILES[perfil], utm: parseUtm(data.utm) });
    return res.status(200).json({ ok: true, redirect: '/recursos/' + resource + '/' });
  } catch (error) {
    const code = error.name === 'TimeoutError' || error.name === 'AbortError' || error.code === 23
      ? 'collector_timeout'
      : (error.code || 'collector_unavailable');
    console.error('resource_lead_failed', { code, stage: error.stage, elapsedMs: error.elapsedMs });
    return res.status(502).json({ ok: false, code });
  }
};
