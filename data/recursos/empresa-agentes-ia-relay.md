# Cómo montar tu propia empresa operada por agentes de IA

Manual paso a paso de Relay.

Relay: un mapa 3D de nuestra empresa que trabaja con 40 agentes de IA repartidos en 6 áreas y coordinados por un orquestador central. Cada punto es un agente, cada línea es trabajo que pasa de uno a otro.

Este manual explica cómo se arma, en dos capas:

1. El mapa: la parte visual.
2. El motor: los agentes que trabajan de verdad, conectados a tus herramientas.

---

## Paso 1. Dibuja tu empresa como un equipo de agentes

Antes de tocar código, define las áreas y qué hace cada agente. Nosotros usamos 6:

- Marketing: escucha el mercado, compra atención y mide qué canal trae clientes.
- Leads y ventas: captura, califica, nutre y entrega leads listos para cerrar.
- Contenido: produce cada pieza que publica la marca.
- Finanzas: proyecta ingresos, controla el gasto y cobra a tiempo.
- Estrategia: competencia, precios, escenarios y metas trimestrales.
- Operaciones y datos: datos limpios, reportes, automatizaciones y soporte.

Cada área tiene un coordinador y de 5 a 6 agentes especialistas. Encima de todos va el orquestador, que reparte el trabajo y resuelve prioridades.

> 💡 Consejo: empieza con 1 área y 3 agentes, no con 40.

---

## Paso 2. Haz la ficha de cada agente

- Nombre y rol. Ejemplo: Lead Scorer, asigna a cada lead un puntaje de 0 a 100.
- Qué recibe. Ejemplo: leads enriquecidos.
- Qué entrega. Ejemplo: leads con puntaje y prioridad.
- Herramientas que usa. Ejemplo: HubSpot.
- 3 indicadores para medirlo. Ejemplo: precisión del score, tiempo de respuesta, leads calificados por semana.
- Con quién habla. Ejemplo: recibe del Enriquecedor de datos y entrega al SDR Outreach.

> 💡 Si no puedes escribir la ficha, el agente todavía no está claro.

---

## Paso 3. Define los flujos de punta a punta

Disparador: alguien en LinkedIn pregunta por alternativas a su software de facturación.

1. Social Listener detecta la mención y la clasifica como intención de compra.
2. Lead Catcher crea el lead en el CRM.
3. Enriquecedor de datos completa cargo, empresa e industria.
4. Lead Scorer le da un puntaje: 87, listo para ventas.
5. SDR Outreach escribe un primer mensaje personalizado.
6. Sincronizador CRM registra la reunión y mueve la oportunidad.
7. Forecast de ingresos suma el valor al pronóstico del trimestre.

Resultado: reunión agendada y el ingreso ya aparece en el pronóstico.

Nosotros diseñamos 4 flujos: captación de clientes, lanzamiento de campaña, cierre del mes y respuesta a la competencia.

---

## Paso 4. Construye el mapa 3D

- React + Vite para la página.
- Three.js con React Three Fiber para la escena 3D.
- Zustand para el estado.
- Framer Motion para las fichas que se abren.

> 💡 Todo el mapa sale de 2 archivos de datos: uno con los agentes y otro con los flujos.

---

## Paso 5. Publícalo

- Sube el código a GitHub.
- Conecta el repositorio a Vercel.
- Cada cambio que subes se publica solo, en minutos.

---

## Paso 6. Conecta el motor: los agentes reales

Sin código: n8n o Make como orquestador; cada agente es un nodo de IA (por ejemplo Claude) con instrucciones sacadas de su ficha; disparadores reales.

Con código: un orquestador con Claude, agentes con tool use conectados por API o MCP, un modelo potente para decisiones difíciles y uno rápido y barato para alto volumen.

---

## Paso 7. Conecta tus herramientas

- Marketing: Google Ads, Meta Ads, LinkedIn, escucha social y Google Analytics.
- Leads y ventas: HubSpot o tu CRM, formularios web, WhatsApp, Gmail u Outlook y el calendario.
- Contenido: Notion o Google Drive, Canva o Figma y el programador de redes.
- Finanzas: software contable o de facturación electrónica (por ejemplo Siigo), el banco y Google Sheets.
- Estrategia: búsqueda web y datos internos de ventas.
- Operaciones: BigQuery, Supabase o Postgres, Slack y la herramienta de soporte.

> 💡 Regla de oro: cada agente solo tiene acceso a lo que necesita para su trabajo, nada más.

---

## Paso 8. Haz que el mapa muestre la operación real

- Cada acción de un agente guarda un evento en la base de datos (quién, qué, cuándo).
- El mapa escucha esos eventos en tiempo real (por ejemplo con Supabase Realtime).
- Los pulsos, el registro de actividad y los indicadores pasan de simulados a reales.

---

## Paso 9. Control y seguridad

- Humano en el ciclo al principio.
- Registro de todo.
- Límites de gasto en la IA y en la pauta.
- Empieza con un flujo, mídelo dos semanas y solo entonces suma el siguiente.

Más sobre IA y negocios en @lucianomusellaa
