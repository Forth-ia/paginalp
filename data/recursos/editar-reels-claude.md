# Instala y usa el skill para Editar Reels con Claude

Con este skill, Claude edita tus reels: corta silencios y tomas falsas, pone subtítulos con palabra clave, motion graphics, zooms, efectos de sonido y música, y deja el audio listo para Instagram y TikTok. Tú solo copias y pegas los mensajes de esta guía.

Descarga: /recursos/editar-reels-claude.zip

---

## Antes de empezar

Necesitas:

- Una cuenta de Claude con plan **Pro** o superior (el plan gratuito no incluye Claude Code).
- **Claude Code** instalado. Lo encuentras en la app de escritorio de Claude (pestaña **Code**) o en la terminal. Funciona en Windows y Mac.
- Un video tuyo

> Todo lo demás (ffmpeg, Python, Node, etc.) lo instala Claude por ti, pidiéndote permiso antes de cada cosa.

---

## Paso 1. Descarga el zip

Descarga el archivo **editar-reels-claude.zip** y déjalo en tu carpeta de Descargas. No lo descomprimas todavía.

---

## Paso 2. Instala el skill

### Opción A: que Claude lo instale (la fácil)

Abre Claude Code, escribe este mensaje y cambia la ruta por la de tu zip:

```
Instala la skill que hay en este zip: «C:\Users\TU_USUARIO\Downloads\editar-reels-claude.zip». Descomprímela en mi carpeta de skills de Claude Code (.claude/skills), comprueba que queda editar-reels-claude/SKILL.md y avísame cuando esté lista.
```

En Mac la ruta se parece a esto: `/Users/TU_USUARIO/Downloads/editar-reels-claude.zip`.

### Opción B: a mano

1. Descomprime el zip.
2. Copia la carpeta **editar-reels-claude** dentro de:
    - Windows: `C:\Users\TU_USUARIO\.claude\skills\`
    - Mac: `~/.claude/skills/`
3. Debe quedar así: `.claude/skills/editar-reels-claude/SKILL.md`

> La carpeta `.claude` está oculta. En Windows: pestaña Vista, Mostrar, Elementos ocultos. En Mac: pulsa Cmd + Mayús + punto.

### Importante

Cierra Claude Code y abre una **sesión nueva** para que cargue el skill.

---

## Paso 3. Comprueba tu equipo (una sola vez)

En la sesión nueva, pega:

```
Usa el skill editar-reels-claude para comprobar mi equipo. Dime qué me falta y para qué sirve cada cosa, y ayúdame a instalarlo paso a paso. Pídeme permiso antes de instalar nada.
```

Claude te dirá qué falta. Esto es lo que puede pedirte instalar:

| Programa | Para qué sirve |
| --- | --- |
| ffmpeg | Procesar video y audio |
| Python 3.10+ con PyTorch y Whisper | Transcribir y cortar |
| Node.js 18+ | Música, efectos y gráficos |
| Chrome o Edge | Generar música y efectos |
| Modelo de recorte (unos 100 MB) | Poner texto detrás de tu cabeza |

Responde que sí a cada permiso. Si instala ffmpeg o Node, puede que te pida abrir una sesión nueva.

---

## Paso 4. Crea tu carpeta de reels (una sola vez)

```
Usa el skill editar-reels-claude para crear mi carpeta de reels en Documentos.
```

Claude crea esto:

```
Reels con Claude/
  Mi estilo/   tu guía de estilo, referencias, tipografías y logos
  Tomas/       tus videos grabados
  Música/      opcional
  Reels/       un proyecto por reel, con el video FINAL
```

**Desde ahora, abre Claude Code siempre dentro de la carpeta "Reels con Claude".**

---

## Paso 5. Edita tu primer reel

1. Copia tu video grabado a la carpeta **Tomas**.
2. Abre Claude Code en la carpeta "Reels con Claude".
3. Pega:

```
Usa el skill editar-reels-claude para editar mi última toma de la carpeta Tomas.
```

> Claude te hará unas preguntas con opciones: qué toma, calidad (4K o 1080p), estilo, música, cuántos gráficos y para qué red. Elige y sigue.

Luego trabaja por pasadas y te muestra una vista previa en cada una:

1. Preparar el video
2. Transcribir y cortar silencios
3. Recortar tu figura (solo si quieres texto detrás de la cabeza)
4. Subtítulos con palabra clave
5. Motion graphics (te muestra el plan y espera tu aprobación)
6. Sonido y música

En cada vista previa puedes dar notas en tus palabras, por ejemplo: "el texto tapa mi barbilla" o "quita ese gráfico". Cada nota la aplica a todo el video.

Al final te entrega un archivo **FINAL - tema.mp4** y una **portada.png** dentro de `Reels/` y te dice dónde están.

---

## Paso 6. Antes de publicar

- Mira el reel dos veces en tu celular: con sonido y sin sonido.
- Revisa que nada importante quede bajo los botones de la red social.
- Cuando publiques, puedes borrar la carpeta `trabajo/` del proyecto: ocupa varios GB.

Si quieres, pídele a Claude una revisión final:

```
Haz una revisión final de este reel antes de publicar: textos y gráficos dentro de la zona segura, que no tapen mi cara, audio a -14 LUFS y duración correcta. Dame un informe con ✓ o ✗.
```

---

## Tu propio estilo (opcional)

La primera vez, Claude puede crear tu guía de estilo (colores, tipografías, tipo de gráficos) a partir de capturas de reels que te gusten. Guarda esas capturas, tus fuentes y tus logos en la carpeta **Mi estilo**, y dile:

```
Crea mi guía de estilo con las referencias que dejé en Mi estilo.
```

---

## Problemas frecuentes

**Claude no reconoce el skill.** Cierra y abre una sesión nueva. Si sigue igual, pega: "Comprueba que existe la carpeta .claude/skills/editar-reels-claude/SKILL.md y dime dónde está".

**Va muy lento.** Pídele 1080p en vez de 4K, y que no recorte tu figura (sin texto detrás de la cabeza).

**Se cortó la sesión a la mitad.** Abre una sesión nueva en la misma carpeta y escribe: "Retoma la edición del último reel donde quedó". El avance queda guardado en el proyecto.

**Mi video es horizontal.** Claude lo detecta, mira un fotograma y lo gira o recorta solo.

## Créditos y licencia

Este skill fue creado por Viegas Estudio. Los scripts y plantillas se pueden usar en tus videos; no se pueden revender. Las fuentes incluidas (Anton, Rajdhani, Cascadia Mono) son libres bajo licencia SIL OFL. El modelo de recorte (RobustVideoMatting) es GPL-3.0 y se descarga de su página oficial.
