# 3 skills de diseño para mejorar tus páginas web

La mayoría de las páginas hechas con IA se ven iguales: mismos colores, mismos botones, mismo estilo genérico. Eso no pasa porque la IA diseñe mal, sino porque nadie le enseñó a diseñar bien.

Estos 3 skills son manuales de diseño escritos por diseñadores de verdad. Los instalas una sola vez y Claude empieza a construir páginas con criterio: pocos colores, jerarquía clara y movimiento fino. Son gratis y están en GitHub.

> 💡 Los skills hacen que tu página se vea premium, pero lo que hace que venda es que el cliente tenga un solo siguiente paso claro.

---

## Skill 1: Apple Design

Sirve para que la página se sienta fluida y física, como una app de Apple. Reúne los principios de interfaz y movimiento fluido de Apple, tomados de sus charlas de diseño y traducidos a la web.

Es el que le da a la página esa sensación de "esto está bien hecho" aunque el usuario no sepa explicar por qué.

Repo: https://github.com/emilkowalski/skills

```
npx skills add https://github.com/emilkowalski/skills --skill apple-design
```

---

## Skill 2: Emil Kowalski (emil-design-eng)

Sirve para el pulido fino de componentes y animaciones.

Le enseña a Claude cuándo animar y cuándo no, qué curva y duración usar, y cómo cuidar los detalles invisibles (estados de hover, presionar un botón, accesibilidad con movimiento reducido). Es lo que evita que las animaciones se vean exageradas o de plantilla.

Repo: https://github.com/emilkowalski/skills

```
npx skills add https://github.com/emilkowalski/skills --skill emil-design-eng
```

---

## Skill 3: Taste

Sirve para el diseño general y anti-genérico de la página. Es el skill principal para código frontend premium: cubre layout, tipografía, colores, espaciado y movimiento.

Repo: https://github.com/Leonxlnx/taste-skill

```
npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"
```

---

## Cómo usarlos

1. Corre los tres comandos (uno por uno).
2. Abre Claude Code en tu proyecto.
3. Pídele: "Construye mi landing usando los skills apple-design, emil-design-eng y design-taste-frontend. Un fondo, un color de texto y un solo color de acento. Hero con promesa clara, una prueba y un solo botón."

> ✅ Antes de publicar, decide cuál es el único siguiente paso del cliente (agendar, comprar o confiar) y haz que ese botón sea lo único que pueda hacer.

---

Más sobre IA y negocios en @lucianomusellaa
