# Acceso a recursos desde ManyChat

## Fable orquesta, Codex ejecuta

Enlace para el botón o mensaje de ManyChat:

https://www.lucianomusella.com/acceso/fable-orquesta-codex-ejecuta/

Muestra la guía de fondo con un formulario obligatorio de nombre, email y
celular. Solo abre la guía después de que el recolector confirma el guardado,
con la fuente `ManyChat · Fable orquesta, Codex ejecuta`.

El enlace público del catálogo sigue abierto, sin formulario:

https://www.lucianomusella.com/recursos/fable-orquesta-codex-ejecuta/

Usa el enlace `/acceso/` exclusivamente en ManyChat. La distinción depende de
la URL enviada: quien reciba el enlace público puede leer la guía normalmente.

## Claude Code + Codex: Plugin Oficial

Enlace para el botón o mensaje de ManyChat:

https://www.lucianomusella.com/acceso/claude-code-codex-plugin/

Muestra la guía de fondo con un formulario obligatorio de nombre, email y
celular. Solo abre la guía después de que el recolector confirma el guardado,
con la fuente `ManyChat · Claude Code + Codex: Plugin Oficial`.

El enlace público del catálogo sigue abierto, sin formulario:

https://www.lucianomusella.com/recursos/claude-code-codex-plugin/

Usa el enlace `/acceso/` exclusivamente en ManyChat. La distinción depende de
la URL enviada: quien reciba el enlace público puede leer la guía normalmente.

## Claude for Legal

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/claude-for-legal/

Muestra la guía Legal de fondo con el mismo formulario obligatorio. Los datos
se guardan con la fuente `ManyChat · Claude for Legal` y, después de confirmar
el guardado, abre `/recursos/claude-for-legal/`. El catálogo mantiene ese enlace
público, sin registro obligatorio.

## Claude Productivity

Enlace para el botón o mensaje de ManyChat:

https://www.lucianomusella.com/acceso/claude-productivity/

Esta página utiliza el diseño del formulario de leads y exige nombre, email y
celular. Muestra la guía de fondo, con la navegación y el contenido bloqueados
por un formulario superpuesto que no se puede cerrar. Solo redirige
cuando `/api/resource-lead` recibe `{ "ok": true }` del recolector existente
de Google Sheets. Si falla, conserva el formulario y permite reintentar.
La confirmación redirigida de Google se puede consultar hasta tres veces sin
repetir el POST que guarda el lead. La función dispone de 90 segundos y sus
diagnósticos registran códigos de error, sin nombres, emails ni teléfonos.

Los registros se guardan en la misma hoja, con la fuente
`ManyChat · Claude Productivity`. No hace falta modificar Apps Script.
Los datos se envían por POST; no se agregan a la URL ni al almacenamiento del
navegador. La marca existente `lm_lead_captured` evita el popup opcional tras
el registro, pero no omite este formulario si se vuelve a abrir el enlace.

El catálogo sigue apuntando al enlace público:

https://www.lucianomusella.com/recursos/claude-productivity/

El formulario es obligatorio en el recorrido de ManyChat; no es un control de
acceso privado sobre el recurso público. Quien conozca o reciba el enlace
público puede leerlo directamente. No se verifica la titularidad del email o
celular mediante códigos.

Validación del servidor: `node --test tests/resource-lead.test.cjs`.

## SkillSpector

Enlace para ManyChat: https://www.lucianomusella.com/acceso/skillspector/

Muestra la guía de fondo y exige nombre, email y celular. Solo abre la guía
cuando el recolector confirma el guardado, con fuente `ManyChat · SkillSpector`.
El catálogo conserva el acceso público `/recursos/skillspector/`.

## 63 agentes de AI de ECC

Enlace para ManyChat: https://www.lucianomusella.com/acceso/everything-claude-code/

Muestra la guía de fondo y exige nombre, email y celular. Solo abre la guía
cuando el recolector confirma el guardado, con fuente `ManyChat · 63 agentes de AI · ECC`.
El catálogo conserva el acceso público `/recursos/everything-claude-code/`.

## Sales Coach Assistant

Enlace para el botón o mensaje de ManyChat:

https://www.lucianomusella.com/acceso/sales-coach-assistant/

Muestra la guía al fondo con el formulario existente obligatorio de nombre,
email y celular. No se puede cerrar ni omitir por un registro anterior.
Solo abre la guía después de confirmar el guardado en la hoja existente,
con la fuente `ManyChat · Sales Coach Assistant`. Si el guardado falla,
conserva el formulario y permite reintentar.

El catálogo y los visitantes normales mantienen el enlace público sin bloqueo:

https://www.lucianomusella.com/recursos/sales-coach-assistant/

Utiliza el enlace `/acceso/` en ManyChat: no se detecta el origen automáticamente.
El recurso público sigue abierto para quien conozca o reciba su enlace.

## Convierte Claude en una máquina de leads

Enlace para el botón de ManyChat:

https://www.lucianomusella.com/acceso/claude-maquina-de-leads/

El formulario existente exige nombre, correo y celular con la guía visible al
fondo. No se puede cerrar y un registro anterior no permite saltarlo. Solo abre
la guía tras confirmar el guardado en la hoja existente, con la fuente
`ManyChat · Convierte Claude en una máquina de leads`. Si falla, permite reintentar.

El enlace público sigue abierto y es el que utiliza el catálogo:

https://www.lucianomusella.com/recursos/claude-maquina-de-leads/

La distinción depende del enlace enviado, no del navegador ni del referrer.
Quien tenga el enlace público puede leer la guía directamente.

### Diagnóstico de confirmación de Google

El recolector espera hasta 60 segundos para guardar. Tras la redirección de
Google, consulta la confirmación hasta tres veces, con 8 segundos por intento,
pausas de 1 y 2 segundos y sin caché. No repite automáticamente el POST.
El límite de Vercel es 90 segundos. Los errores registran fase y duración,
sin datos de contacto. No se desbloquea la guía si Google no confirma `ok: true`.

## 5 trucos ocultos de Claude: los prompts

Enlace para el botón de ManyChat:

https://www.lucianomusella.com/acceso/5-trucos-ocultos-claude/

Exige nombre, correo y celular cada vez que se abre. Muestra la guía al fondo
y solo abre el recurso después de confirmar el guardado en el recolector existente,
con fuente `ManyChat · 5 trucos ocultos de Claude: los prompts`. Si falla, permite reintentar.

El catálogo conserva el enlace público sin formulario obligatorio:

https://www.lucianomusella.com/recursos/5-trucos-ocultos-claude/

La distinción depende de la URL, sin cookies ni detección del navegador de Instagram.
El formulario utiliza el envío al servidor del mismo dominio y redirección normal,
con campos de 16px para evitar zoom de entrada en iOS y altura vh/dvh adaptable.


## ChatGPT Dots

Enlace para el botón o mensaje de ManyChat:

https://www.lucianomusella.com/acceso/chatgpt-dots/

Muestra la guía de fondo con el formulario existente obligatorio de nombre,
correo y celular. No se puede cerrar ni omitir por un registro anterior.
Solo abre la guía después de confirmar el guardado en la hoja existente,
con fuente `ManyChat · ChatGPT Dots`. Si falla, conserva el formulario y permite reintentar.

El catálogo mantiene el acceso público sin formulario obligatorio:

https://www.lucianomusella.com/recursos/chatgpt-dots/

La distinción depende del enlace enviado. El enlace público continúa abierto
para quien lo conozca. No se comprueba la titularidad del correo o celular.
Reutiliza el envío al mismo dominio y los ajustes móviles existentes para iOS,
Android y navegadores integrados: campos de 16px, altura vh/dvh y scroll del formulario.


## Obscura + Claude Code

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/obscura-claude-code/

Exige nombre, correo y celular en cada visita, incluso tras un registro anterior.
Muestra la guía de fondo sin permitir interactuar con ella ni cerrar el formulario.
Solo redirige después de confirmar el guardado en el recolector existente, con
fuente `ManyChat · Obscura + Claude Code`. Si falla, permite reintentar.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/obscura-claude-code/

La distinción depende de la URL enviada, no del referrer, cookies ni navegador.
Reutiliza POST al mismo dominio, redirección normal y ajustes móviles existentes:
campos de 16px, vh/dvh, scroll y área segura. No se verifica la titularidad de los
contactos y quien conozca el enlace público puede acceder directamente.


## Mods para Claude Code

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/mods-claude-code/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Mods para Claude Code`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/mods-claude-code/

La distinción depende de la URL enviada.


## Roast Room

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/roast-room/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Roast Room`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/roast-room/

La distinción depende de la URL enviada.


## Alternativa a Adobe con Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/alternativa-adobe-craft/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Alternativa a Adobe con Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/alternativa-adobe-craft/

La distinción depende de la URL enviada.


## Video explicativo con HyperFrames

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/video-explicativo-hyperframes/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Video explicativo con HyperFrames`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/video-explicativo-hyperframes/

La distinción depende de la URL enviada.


## AI Index 2026 de Stanford

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/stanford-ai-index-2026/

Exige nombre, correo y celular en cada visita. Muestra el análisis de fondo sin permitir
interactuar con él ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · AI Index 2026 de Stanford`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/stanford-ai-index-2026/

La distinción depende de la URL enviada.


## 4 MCPs que convierten a Claude en un agente real

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/4-mcps-agente-real/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · 4 MCPs que convierten a Claude en un agente real`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/4-mcps-agente-real/

La distinción depende de la URL enviada.


## Skill Debrief en Claude (Notion + Google Calendar)

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/skill-debrief-claude/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Skill Debrief en Claude (Notion + Google Calendar)`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/skill-debrief-claude/

La distinción depende de la URL enviada.


## Skill de escritura para LinkedIn

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/skill-escritura-linkedin/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Skill de escritura para LinkedIn`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/skill-escritura-linkedin/

La distinción depende de la URL enviada.


## AI Stack de Tyler Denk (beehiiv)

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/ai-stack-tyler-denk/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · AI Stack de Tyler Denk (beehiiv)`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/ai-stack-tyler-denk/

La distinción depende de la URL enviada.


## Tu primer REPO con GitHub

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/github-primer-repo/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Tu primer REPO con GitHub`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/github-primer-repo/

La distinción depende de la URL enviada.


## Anuncios UGC con Claude Code y Arcads

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/ugc-arcads-claude-code/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Anuncios UGC con Claude Code y Arcads`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/ugc-arcads-claude-code/

La distinción depende de la URL enviada.


## Claude + Firecrawl

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/firecrawl-claude/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Claude + Firecrawl`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/firecrawl-claude/

La distinción depende de la URL enviada.


## 120 apps para construir con IA

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/120-apps-con-ia/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · 120 apps para construir con IA`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/120-apps-con-ia/

La distinción depende de la URL enviada.


## 5 MCPs que vuelven a Claude un agente

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/5-mcps-claude/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · 5 MCPs que vuelven a Claude un agente`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/5-mcps-claude/

La distinción depende de la URL enviada.


## Gestión de archivos con AI

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/gestion-archivos-ia/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Gestión de archivos con AI`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/gestion-archivos-ia/

La distinción depende de la URL enviada.


## Virality Predictor de Higgsfield + Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/virality-predictor-higgsfield/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Virality Predictor de Higgsfield + Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/virality-predictor-higgsfield/

La distinción depende de la URL enviada.


## Cómo crear presentaciones increíbles con Claude + Lovable

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/presentaciones-claude-lovable/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Cómo crear presentaciones increíbles con Claude + Lovable`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/presentaciones-claude-lovable/

La distinción depende de la URL enviada.


## Cómo usar Jev para analizar los anuncios de tu competencia

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/jev-analizar-anuncios-competencia/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Cómo usar Jev para analizar los anuncios de tu competencia`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/jev-analizar-anuncios-competencia/

La distinción depende de la URL enviada.


## 3 automatizaciones para recuperar tiempo

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/3-automatizaciones-recuperar-tiempo/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · 3 automatizaciones para recuperar tiempo`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/3-automatizaciones-recuperar-tiempo/

La distinción depende de la URL enviada.


## 6 habilidades que hacen de Claude un genio del Marketing

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/skills-marketing-claude/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · 6 habilidades que hacen de Claude un genio del Marketing`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/skills-marketing-claude/

La distinción depende de la URL enviada.


## Cómo crear tu propia oficina virtual

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/oficina-virtual-claude-code/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Cómo crear tu propia oficina virtual`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/oficina-virtual-claude-code/

La distinción depende de la URL enviada.


## Diseño Web con Claude: Los 3 Recursos que Eliminan los Resultados Genéricos

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/diseno-web-claude/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Diseño Web con Claude: Los 3 Recursos que Eliminan los Resultados Genéricos`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/diseno-web-claude/

La distinción depende de la URL enviada.


## Small Business: El plugin de Claude que gestiona tu negocio completo

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/small-business-claude/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Small Business: El plugin de Claude que gestiona tu negocio completo`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/small-business-claude/

La distinción depende de la URL enviada.


## Los 3 sistemas de IA que tienes que construir

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/3-sistemas-ia-contenido/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Los 3 sistemas de IA que tienes que construir`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/3-sistemas-ia-contenido/

La distinción depende de la URL enviada.


## El prompt de los 5 agentes que vigilan tu pauta

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/5-agentes-meta-ads/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · El prompt de los 5 agentes que vigilan tu pauta`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/5-agentes-meta-ads/

La distinción depende de la URL enviada.


## Obsidian + Nexus + Claude: Construye un Second Brain que realmente recuerda tu trabajo

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/second-brain-obsidian-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente `ManyChat · Obsidian + Nexus + Claude: Construye un Second Brain que realmente recuerda tu trabajo`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/second-brain-obsidian-claude/

La distinción depende de la URL enviada.


## Cómo automatizar el seguimiento de tus leads con IA (sistema de 14 días)

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/seguimiento-leads-ia/

Exige nombre, correo y celular en cada visita. Muestra la guía de fondo sin permitir
interactuar con ella ni cerrar el formulario. Solo redirige después de confirmar el
guardado, con fuente `ManyChat · Cómo automatizar el seguimiento de tus leads con IA (sistema de 14 días)`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/seguimiento-leads-ia/

La distinción depende de la URL enviada.


## Cómo meter a Claude en tus reuniones de Google Meet

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/claude-meetings-google-meet/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo meter a Claude en tus reuniones de Google Meet`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/claude-meetings-google-meet/

La distinción depende de la URL enviada.


## Guía de instalación: Instagram Agent Skill en Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/instagram-agent-skill-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Instagram Agent Skill en Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/instagram-agent-skill-claude/

La distinción depende de la URL enviada.


## Caso construido: Cómo construir tu propio Jarvis con Claude Code y ElevenLabs

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/jarvis-claude-code/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo construir tu propio Jarvis con Claude Code y ElevenLabs`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/jarvis-claude-code/

La distinción depende de la URL enviada.


## 3 skills de diseño para mejorar tus páginas web

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/3-skills-diseno-web/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · 3 skills de diseño para mejorar tus páginas web`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/3-skills-diseno-web/

La distinción depende de la URL enviada.


## Cómo montar tu propia empresa operada por agentes de IA

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/empresa-agentes-ia-relay/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo montar tu propia empresa operada por agentes de IA`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/empresa-agentes-ia-relay/

La distinción depende de la URL enviada.


## Cómo convertir lo que ya haces en un servicio con IA

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/servicio-con-ia-3-piezas/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo convertir lo que ya haces en un servicio con IA`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/servicio-con-ia-3-piezas/

La distinción depende de la URL enviada.


## Ten tu propio agente de IA en WhatsApp: prompt

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/agente-ia-whatsapp-prompt/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Ten tu propio agente de IA en WhatsApp: prompt`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/agente-ia-whatsapp-prompt/

La distinción depende de la URL enviada.


## Checklist GEO: cómo aparecer en las recomendaciones de ChatGPT

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/checklist-geo-chatgpt/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Checklist GEO: cómo aparecer en las recomendaciones de ChatGPT`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/checklist-geo-chatgpt/

La distinción depende de la URL enviada.


## El mapa de mis 5 agentes de contenido

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/mapa-5-agentes-contenido/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · El mapa de mis 5 agentes de contenido`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/mapa-5-agentes-contenido/

La distinción depende de la URL enviada.


## Instala y usa el skill para Editar Reels con Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/editar-reels-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Instala y usa el skill para Editar Reels con Claude`. La guía abre con un botón
grande para descargar `editar-reels-claude.zip` (servido en
https://www.lucianomusella.com/recursos/editar-reels-claude.zip).

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/editar-reels-claude/

La distinción depende de la URL enviada.


## Cómo automatizar tu trabajo con Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/automatizar-trabajo-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo automatizar tu trabajo con Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/automatizar-trabajo-claude/

La distinción depende de la URL enviada.


## El ejército de 7 agentes que crea contenido por ti

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/ejercito-7-agentes-contenido/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · El ejército de 7 agentes que crea contenido por ti`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/ejercito-7-agentes-contenido/

La distinción depende de la URL enviada.


## Cómo crear tu propio sistema operativo de agentes de IA (Content OS)

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/sistema-operativo-agentes-ia/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo crear tu propio sistema operativo de agentes de IA (Content OS)`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/sistema-operativo-agentes-ia/

La distinción depende de la URL enviada.


## Construye tu jefe de operaciones con IA en Code

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/jefe-operaciones-ia/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Construye tu jefe de operaciones con IA en Code`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/jefe-operaciones-ia/

La distinción depende de la URL enviada.


## ARM: un CRM con un agente de IA que lee tus chats y ordena tus leads solo

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/arm-crm-agente-ia/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · ARM: un CRM con un agente de IA que lee tus chats y ordena tus leads solo`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/arm-crm-agente-ia/

La distinción depende de la URL enviada.


## Róbale clientes a tu competencia con IA

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/robale-clientes-competencia-ia/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Róbale clientes a tu competencia con IA`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/robale-clientes-competencia-ia/

La distinción depende de la URL enviada.


## Astra 6.3 vs. Opus 5.6: las comparaciones completas

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/astra-vs-opus-comparaciones/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Astra 6.3 vs. Opus 5.6: las comparaciones completas`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/astra-vs-opus-comparaciones/

La distinción depende de la URL enviada.


## El loop productivo: guía para montar el panel de tu equipo con Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/loop-productivo-panel-equipo/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · El loop productivo: guía para montar el panel de tu equipo con Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/loop-productivo-panel-equipo/

La distinción depende de la URL enviada.


## Cómo dirigir un video con IA: Astra + C++ + HappyWan

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/dirigir-video-ia-astra-happywan/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo dirigir un video con IA: Astra + C++ + HappyWan`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/dirigir-video-ia-astra-happywan/

La distinción depende de la URL enviada.


## Cómo crear tu propio widget con Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/widget-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo crear tu propio widget con Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/widget-claude/

La distinción depende de la URL enviada.



## Astra 6.3: las demos y los prompts para empezar

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/astra-demos-prompts/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Astra 6.3: las demos y los prompts para empezar`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/astra-demos-prompts/

La distinción depende de la URL enviada.


## Cómo hacer mejor tu propia app con Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/mejorar-app-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo hacer mejor tu propia app con Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/mejorar-app-claude/

La distinción depende de la URL enviada.


## Claude Duet: guía completa para instalarlo y ponerlo a trabajar

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/claude-duet/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Claude Duet: guía completa para instalarlo y ponerlo a trabajar`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/claude-duet/

La distinción depende de la URL enviada.


## Cómo vender más utilizando Claude

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/vender-mas-claude/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · Cómo vender más utilizando Claude`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/vender-mas-claude/

La distinción depende de la URL enviada.


## ChatGPT Skydive: qué es, cómo activarlo y qué pedirle para tu negocio

Enlace para ManyChat:

https://www.lucianomusella.com/acceso/chatgpt-skydive/

Exige nombre, correo, celular y la pregunta "¿Quién eres?" (Dueño de negocio, Quiero
emprender, Trabajo en una empresa y quiero implementar IA en sus procesos, Estoy
aprendiendo IA u Otro). La respuesta queda en la columna "¿Quién eres?" de MAESTRO y de
"ManyChat - Orgánicos". Muestra la guía de fondo sin permitir interactuar con ella ni
cerrar el formulario. Solo redirige después de confirmar el guardado, con fuente
`ManyChat · ChatGPT Skydive: qué es, cómo activarlo y qué pedirle para tu negocio`.

Acceso público del catálogo, sin formulario ni popup opcional:

https://www.lucianomusella.com/recursos/chatgpt-skydive/

La distinción depende de la URL enviada.
