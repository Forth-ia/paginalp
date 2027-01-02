(function () {
  'use strict';
  var form = document.getElementById('resource-access-form');
  if (!form) return;
  var resource = form.elements.resource ? form.elements.resource.value : 'claude-productivity';
  if (['chatgpt-skydive', 'vender-mas-claude', 'claude-duet', 'mejorar-app-claude', 'astra-demos-prompts', 'widget-claude', 'dirigir-video-ia-astra-happywan', 'loop-productivo-panel-equipo', 'astra-vs-opus-comparaciones', 'robale-clientes-competencia-ia', 'arm-crm-agente-ia', 'jefe-operaciones-ia', 'sistema-operativo-agentes-ia', 'ejercito-7-agentes-contenido', 'automatizar-trabajo-claude', 'editar-reels-claude', 'mapa-5-agentes-contenido', 'checklist-geo-chatgpt', 'agente-ia-whatsapp-prompt', 'servicio-con-ia-3-piezas', 'empresa-agentes-ia-relay', '3-skills-diseno-web', 'claude-meetings-google-meet', 'seguimiento-leads-ia', 'second-brain-obsidian-claude', '5-agentes-meta-ads', '3-sistemas-ia-contenido', 'small-business-claude', 'diseno-web-claude', 'oficina-virtual-claude-code', 'skills-marketing-claude', '3-automatizaciones-recuperar-tiempo', 'jev-analizar-anuncios-competencia', 'presentaciones-claude-lovable', 'virality-predictor-higgsfield', 'gestion-archivos-ia', '5-mcps-claude', '120-apps-con-ia', 'firecrawl-claude', 'ugc-arcads-claude-code', 'github-primer-repo', 'ai-stack-tyler-denk', 'skill-escritura-linkedin', 'skill-debrief-claude', '4-mcps-agente-real', 'stanford-ai-index-2026', 'video-explicativo-hyperframes', 'alternativa-adobe-craft', 'roast-room', 'mods-claude-code', 'obscura-claude-code', 'chatgpt-dots', '5-trucos-ocultos-claude', 'claude-maquina-de-leads', 'sales-coach-assistant', 'everything-claude-code', 'skillspector', 'claude-productivity', 'claude-for-legal', 'google-skills-claude', 'linkedin-skills', 'claude-human-resources', 'higgsfield-codex-cli', 'claude-code-codex-plugin', 'fable-orquesta-codex-ejecuta', 'instagram-agent-skill-claude', 'la-maquina-de-uno', 'jarvis-claude-code'].indexOf(resource) === -1) return;
  // ManyChat puede marcar el link con ?utm_content=<reel> para saber qué contenido trajo al lead.
  function utmFromLink() {
    var utm = {};
    try {
      var q = new URLSearchParams(location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) utm[k] = q.get(k); });
    } catch (_) {}
    return utm;
  }
  var button = form.querySelector('button[type="submit"]');
  var label = button.querySelector('.btn__t');
  var idleLabel = label.textContent;
  var status = document.getElementById('access-status');
  var pending = false;

  // Keep keyboard focus inside the required form. Background links are inert.
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;
    var fields = Array.prototype.slice.call(form.querySelectorAll('input:not([type="hidden"]), select, button:not(:disabled)'));
    var first = fields[0], last = fields[fields.length - 1];
    if (event.shiftKey && (document.activeElement === first || !form.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !form.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });

  form.addEventListener('change', function (event) {
    if (event.target.setCustomValidity) event.target.setCustomValidity('');
  });
  form.addEventListener('input', function (event) {
    if (event.target.setCustomValidity) event.target.setCustomValidity('');
    status.textContent = '';
  });
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (pending) return;
    var nombre = form.elements.nombre.value.trim();
    var email = form.elements.email.value.trim();
    var telefono = form.elements.telefono.value.trim();
    var digits = telefono.replace(/\D/g, '');
    form.elements.nombre.setCustomValidity(nombre.length >= 2 && !/^[=+@-]/.test(nombre) ? '' : 'Escribe tu nombre.');
    form.elements.email.setCustomValidity(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && !/^[=+@-]/.test(email) ? '' : 'Escribe un email válido.');
    form.elements.telefono.setCustomValidity(/^[+\d\s().-]+$/.test(telefono) && digits.length >= 7 && digits.length <= 15 ? '' : 'Escribe un celular válido con el indicativo de tu país.');
    // Pregunta opcional "¿Quién eres?": solo la envían los accesos que la incluyen.
    var perfil = form.elements.perfil ? form.elements.perfil.value : undefined;
    if (form.elements.perfil) form.elements.perfil.setCustomValidity(perfil ? '' : 'Elige una opción.');
    if (!form.reportValidity()) return;
    pending = true;
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    label.textContent = 'Guardando tus datos…';
    status.textContent = '';
    try {
      var response = await fetch('/api/resource-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nombre, email: email, telefono: telefono, resource: resource, perfil: perfil, utm: utmFromLink() })
      });
      var result = await response.json();
      if (!response.ok || result.ok !== true) {
        var failure = new Error('Submission failed');
        failure.code = result.code;
        throw failure;
      }
      // This flag only suppresses the existing optional popup after registration.
      // It never skips the required form when opening the ManyChat link again.
      try { localStorage.setItem('lm_lead_captured', '1'); } catch (_) {}
      window.location.replace('/recursos/' + resource + '/');
    } catch (error) {
      status.textContent = error.code === 'collector_timeout'
        ? 'El registro está tardando más de lo esperado. Inténtalo de nuevo en unos segundos.'
        : 'No pudimos confirmar el registro. Inténtalo de nuevo en unos segundos.';
      pending = false;
      button.disabled = false;
      form.removeAttribute('aria-busy');
      label.textContent = idleLabel;
    }
  });
})();
