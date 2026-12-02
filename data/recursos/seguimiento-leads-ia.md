# Cómo automatizar el seguimiento de tus leads con IA (sistema de 14 días)

Un estudio de Harvard Business Review (2011) sobre 1,25 millones de leads encontró que las empresas que contactaban al lead en la primera hora tenían casi 7 veces más probabilidades de calificarlo que las que esperaban una hora más.

Responder rápido es la mitad. La otra mitad es responder bien: con contexto, con los datos de cada persona y sin sonar a robot.

---

## Cómo funciona el sistema

1. Mides cuánto tardas hoy.
2. Conectas Fathom con Claude: Fathom graba y transcribe tus llamadas, Claude las lee.
3. Le das a Claude el contexto de tu negocio.
4. Contactas, organizas y programas el seguimiento de 14 días, con mensajes y videos.
5. Después de cada llamada, Claude te deja el seguimiento personalizado.
6. Lo automatizas con una tarea programada.
7. Cada semana revisas y mejoras.

---

## Paso 1. Mide cuánto tardas hoy (10 minutos)

1. Toma los últimos 20 mensajes de prospectos nuevos.
2. Anota la hora en que escribió y la hora de tu primera respuesta.
3. Calcula el promedio y el peor caso.

Registra:

- Tiempo promedio de primera respuesta: ______
- Peor caso: ______
- Mensajes sin responder hoy: ______
- Fuera de horario, ¿quién responde?: ______

---

## Paso 2. Conecta Fathom con Claude

1. Abre Claude en la web (claude.ai) o en la app de escritorio, con tu cuenta.
2. Ve a Configuración y entra a la sección Conectores.
3. Busca "Fathom" en el directorio de conectores y haz clic en Conectar.
4. Se abre una ventana de Fathom: inicia sesión con tu cuenta y autoriza el acceso.
5. Listo. Ya puedes preguntarle a Claude por tus llamadas.

Si no aparece Fathom en la lista:

- Si usas Claude en una cuenta de equipo u organización, el dueño de la cuenta debe habilitar el conector primero. Después, cada persona lo activa en su propia cuenta.
- Alternativa: agrega un conector personalizado con esta dirección: https://api.fathom.ai/mcp. Requiere un plan de pago de Claude.
- Plan B sin conexión: abre la llamada en Fathom, copia la transcripción y pégala en el chat. Todos los prompts de esta guía funcionan igual.

**Pruébalo con una llamada real:**

1. En un chat nuevo, haz clic en el botón + (abajo a la izquierda), entra a Conectores y verifica que Fathom esté activado.
2. Escribe:

```
Muéstrame mis últimas 3 llamadas de Fathom y dame un resumen corto de la más reciente: qué quería la persona, qué objeciones puso y qué quedó pendiente.
```

Si Claude responde con datos de tu llamada, la conexión funciona.

---

## Paso 3. Dale cerebro a Claude: el brief de tu negocio

Crea un proyecto en Claude y pega esto una sola vez como instrucciones del proyecto.

```
Eres el asistente de seguimiento comercial de [nombre de la empresa]. Tu trabajo es escribir los mensajes que enviamos a prospectos por [WhatsApp / Instagram].

Contexto del negocio:
- Qué vendemos: [producto o servicio en dos frases]
- Para quién es: [cliente ideal]
- Qué problema resuelve: [problema principal]
- Precio o rango: [precio, o "se da en llamada"]
- Preguntas frecuentes y sus respuestas: [pega aquí tus 5 a 10 FAQ]
- Objeciones comunes y cómo las respondemos: [lista]

Tono: [ej. cercano, directo, sin tecnicismos, tuteo]. Escribimos como habla una persona, no como un correo corporativo.

Reglas de escritura:
- Máximo 3 líneas por mensaje.
- Una sola pregunta por mensaje.
- Nada de emojis, ni signos de exclamación en exceso.
- Nunca inventes precios, fechas, resultados ni promesas que no estén en este brief.
- Si no sabes algo, dilo y propón pasar la conversación a un humano.
- Siempre usa el nombre del prospecto y algo específico que él dijo.

Cuando te pase datos de un lead, respóndeme solo con el mensaje listo para enviar.
```

---

## Paso 4. Contacta: el primer mensaje

Qué buscas: responder lo que preguntó, en pocas líneas, y hacer una sola pregunta para avanzar.

**Prompt:**

```
Lead nuevo. Esto fue lo que escribió: "[pega aquí el mensaje del lead]".
Canal: [WhatsApp / Instagram]. Hora de llegada: [hora].

Escribe el primer mensaje de respuesta. Responde directo a lo que preguntó y cierra con una sola pregunta de calificación que nos ayude a saber qué busca. Dame 2 versiones: una más breve y una más cálida.
```

**Plantilla base:**

> Hola [nombre], gracias por escribirnos. [Respuesta directa en una o dos frases]. Para orientarte mejor: ¿[una pregunta]?

---

## Paso 5. Organiza: etapas y calificación

Etapas:

1. **Nuevo**: acaba de escribir.
2. **Explorando**: pide información general.
3. **Interesado**: pregunta por precio, fechas o cómo empezar.
4. **Listo**: quiere hablar, pagar o agendar.
5. **Frío**: dejó de responder tras la secuencia.

**Prompt para clasificar una conversación:**

```
Te pego una conversación con un lead. Clasifícala así:
- Etapa: Nuevo / Explorando / Interesado / Listo / Frío
- Interés principal: [qué busca]
- Objeción o duda detectada: [si hay]
- Siguiente paso recomendado
- ¿Debe pasar a un humano? Sí o No, y por qué

Conversación:
[pega la conversación]
```

---

## Paso 6. Programa: la secuencia de 14 días

Combina mensajes y videos. Los videos nutren: responden dudas antes de que la persona las diga.

| Día | Tipo | Objetivo |
| --- | --- | --- |
| 0 (minutos) | Primer mensaje | Responder y calificar |
| 0 (tarde) | Recordatorio | Retomar si no respondió |
| 2 | Video 1 | Educar sobre lo que le interesa |
| 4 | Caso o ejemplo | Mostrar que alguien como él lo resolvió |
| 7 | Pregunta directa | Saber si sigue interesado |
| 9 | Video 2 | Responder la objeción más común |
| 11 | Recurso 3 | Dar valor extra (clase, guía o video) |
| 14 | Cierre | Dejar la puerta abierta |

**Plantillas base:**

Recordatorio (día 0, tarde):

> Hola [nombre], por si se te pasó mi mensaje: [resumen en una línea]. ¿Te cuento más?

Video 1 (día 2):

> [Nombre], te comparto este video donde explico [tema que le interesa]: [link]. Si te surge alguna duda al verlo, escríbeme.

Caso o ejemplo (día 4):

> [Nombre], mira cómo [cliente o ejemplo] resolvió [problema parecido al suyo]: [link o resumen en 2 líneas]. ¿Te pasa algo similar?

Pregunta directa (día 7):

> ¿Sigues interesado en [tema]? Si ya no es prioridad, no hay problema, dime y lo dejamos aquí.

Video 2 (día 9):

> [Nombre], mucha gente nos pregunta [objeción frecuente]. Lo explico aquí: [link].

Recurso 3 (día 11):

> [Nombre], te dejo [guía, clase o video] que le ha servido a quienes están en tu punto: [link]. Cuando quieras, lo conversamos.

Cierre (día 14):

> [Nombre], no quiero llenarte de mensajes. Si más adelante quieres retomarlo, escríbeme por aquí y seguimos.

**Prompt para generar la secuencia personalizada de un lead:**

```
Genera la secuencia de seguimiento de 14 días para este lead, con los mensajes de los días 0 (tarde), 2, 4, 7, 9, 11 y 14.

Datos del lead:
- Nombre: [nombre]
- Qué preguntó al inicio: [mensaje]
- Lo que sabemos de él: [interés, cargo, situación]
- Objeción probable: [si la hay]

Recursos disponibles:
- Video 1: [título y link]
- Video 2: [título y link]
- Recurso 3: [título y link]
- Caso de ejemplo: [resumen]

Reglas: cada mensaje conecta con lo que él dijo, aporta algo útil (no solo "te escribo para saber si..."), y el tono se vuelve más directo con los días. Entrégalos en una tabla: día, mensaje.
```

**Prompt para revivir a un lead frío:**

```
Este lead no respondió a la secuencia de 14 días. Revisa su historial y escribe un último mensaje, distinto a los anteriores, que le dé una razón nueva para responder (una novedad, un dato útil o una pregunta fácil de contestar). Máximo 2 líneas.

Historial:
[pega la conversación]
```

---

## Paso 7. Después de cada llamada: Claude lee Fathom

Con Fathom ya conectado (Paso 2), estos prompts convierten cada llamada en seguimiento personalizado.

**Prompt 1. Resumen de la llamada:**

```
Lee la transcripción de mi llamada con [nombre del lead] y entrégame:
1. Qué quiere lograr, en sus propias palabras (cita frases textuales).
2. Sus 3 principales dolores o frustraciones.
3. Objeciones o dudas que mencionó, y si quedaron resueltas.
4. Señales de compra (cosas que dijo que indican interés real).
5. Acuerdos y próximos pasos con fechas.
6. Qué le falta saber para decidir.
```

**Prompt 2. Mensaje de seguimiento (el mismo día):**

```
Con base en la llamada con [nombre], escribe el mensaje de seguimiento que le envío hoy por [WhatsApp / correo].

Debe:
- Abrir con algo específico que dijo en la llamada (no un "fue un gusto hablar contigo" genérico).
- Resumir en una línea lo que acordamos.
- Responder la duda principal que quedó abierta.
- Cerrar con el siguiente paso claro y una fecha.

Máximo 5 líneas, tono cercano, sin emojis.
```

**Prompt 3. Ajustar la secuencia de 14 días según la llamada:**

```
Con lo que aprendimos de [nombre] en la llamada, reescribe los mensajes que le faltan de la secuencia (días [X, Y, Z]) para que:
- Respondan sus objeciones reales, en orden de importancia.
- Usen sus palabras y su contexto.
- Incluyan el video o recurso más relevante de mi lista: [lista de recursos].

Entrégalos listos para enviar.
```

**Prompt 4. Detector de objeciones (con varias llamadas):**

```
Revisa en Fathom mis últimas 10 llamadas de venta. Analiza:
- Las 5 objeciones más repetidas y con qué frecuencia aparecen.
- Cómo las respondí yo y cuáles respuestas funcionaron mejor.
- Qué preguntas del prospecto me tomaron por sorpresa.
- Qué video o recurso nuevo debería crear para anticipar cada objeción.
```

---

## Paso 8. Automatízalo: que Claude lea tus llamadas solo

En vez de pedirle a Claude cada vez, creas una tarea programada. Claude revisa Fathom cada cierto tiempo, lee las llamadas nuevas y te deja los borradores listos.

Importante: una tarea programada corre a una frecuencia fija (por ejemplo, cada hora), no en el instante en que cuelgas. Cada vez que corre, revisa las llamadas nuevas desde la última corrida.

**Pasos:**

1. Verifica que Fathom esté conectado (Paso 2).
2. En Claude, escribe: "Crea una tarea programada con este prompt, que corra de lunes a viernes cada hora entre las 8 a. m. y las 6 p. m." y pega el prompt de abajo.
3. Claude te muestra la tarea para que la apruebes. Revisa nombre, horario y prompt, y confirma.
4. Verifica que la tarea tenga acceso al conector de Fathom (y a Notion o a donde quieras guardar los borradores).
5. Si la tarea pide aprobación cada vez, puedes activar la aprobación automática en los ajustes de esa tarea.

**Prompt de la tarea programada:**

```
Revisa en Fathom las llamadas con prospectos o clientes potenciales que terminaron desde la última revisión (en las últimas 2 horas). Ignora reuniones internas o del equipo.

Para cada llamada nueva entrégame:
1. Nombre de la persona y empresa.
2. Resumen en 5 líneas: qué quiere, sus dolores, objeciones y señales de compra.
3. Mensaje de seguimiento listo para enviar hoy (máximo 5 líneas, abre con algo específico que dijo, cierra con siguiente paso y fecha, sin emojis).
4. Qué mensajes de la secuencia de 14 días deben cambiar y cuál video o recurso encaja mejor.
5. Una alerta si hay algo urgente (pidió precio, dijo que decide esta semana, mencionó a un competidor).

Reglas:
- No envíes mensajes a nadie. Solo entrega borradores.
- No inventes datos que no estén en la transcripción.
- Si no hay llamadas nuevas, no me envíes nada.
```

**Cómo lo usas en el día a día:** llegan los borradores, los lees en un minuto, ajustas lo que haga falta y los envías tú.

**Si algo no funciona:**

- Claude no ve tus llamadas: en el chat, abre + > Conectores y activa Fathom para esa conversación.
- No aparece el conector: si es cuenta de equipo, pídele al dueño que lo habilite.
- La tarea no encuentra llamadas: confirma que Fathom ya terminó de procesarlas y que la tarea tiene el conector conectado.
- Prefieres no conectar nada: copia y pega la transcripción en el chat y usa los prompts del Paso 7.

---

## Paso 9. Feedback semanal (20 minutos)

Cada semana, revisa qué funcionó y qué no. Una sola mejora por semana.

```
Te paso 10 conversaciones de leads de esta semana: 5 que avanzaron y 5 que se enfriaron. Revisa también mis llamadas de Fathom de la semana.

Analiza:
1. En qué mensaje respondió cada lead y en cuál desapareció.
2. Qué mensajes de la secuencia tuvieron mejor respuesta.
3. Preguntas que se repiten y que no supimos contestar.
4. Una sola mejora para aplicar la próxima semana (un mensaje, un tiempo o un recurso).

Datos: [pega las conversaciones]
```

Métricas para llevar:

- Tiempo promedio de primera respuesta
- % de leads que responden al primer mensaje
- % que llegan a etapa Listo
- % que pasan a una llamada
- En qué día de la secuencia se enfrían más

---

## Cuándo entra un humano

El agente atiende, califica y da seguimiento. Tu equipo habla solo con quienes están listos.

Pasa a un humano cuando:

- El lead pide hablar con una persona.
- Pregunta por precio final, descuentos o condiciones especiales.
- Hace una objeción que no se puede resolver por mensaje.
- Muestra una queja o molestia.
- Llega a etapa Listo.

Al pasar, entrega un resumen de tres líneas: quién es, qué busca y qué se ha hablado.

---

Más sobre IA y negocios en @lucianomusellaa
