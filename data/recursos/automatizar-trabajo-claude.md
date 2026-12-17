# Cómo automatizar tu trabajo con Claude

Las 3 piezas de toda automatización y los 6 pasos para construirla, mejorarla y decidir si vale la pena.

---

## La base: toda automatización tiene 3 piezas

- Disparador (qué la hace correr): rutinas de Claude
- Lógica (qué hace): skills de Claude
- Monitoreo (dónde ves qué pasó): app de escritorio de Claude

---

## Paso 1: Prueba rápida (spike)

Haz la versión más rápida y fea que conecte todo de principio a fin. Objetivo: comprobar que sí es posible antes de pulirla.

```
Quiero automatizar esto: [describe la tarea]. Dime qué piezas, conexiones y permisos se necesitan, si se puede hacer de principio a fin en la app de Claude y cómo. Sé conciso y señala los bloqueos.
```

Después conecta las herramientas y ejecútalo de verdad. No te quedes con que Claude dijo que se puede.

---

## Paso 2: Conviértelo en skill

No pegues el prompt original en la rutina. Crea un skill y haz que la rutina lo llame: si mejoras el skill, la rutina se actualiza sola.

```
Con base en esta conversación, crea un skill llamado [nombre] que haga este proceso tal como funcionó.
```

Luego, en la rutina: `/[nombre]`

---

## Paso 3: Cuándo, cada cuánto y dónde

- Cuándo: en el momento en que más valor te da.
- Cada cuánto: la menor frecuencia posible.
- Dónde: en local por defecto; en la nube solo si no puede fallar ni una ejecución.

---

## Paso 4: Mejórala (4 formas)

### A) Calibrar (el loop de mejora)

Ejecutar → revisar → corregir → repetir → guardar en el skill.

```
Actualiza el skill [nombre] con los cambios que acordamos y agrega una sección de 'Errores a evitar' con lo que aprendimos.
```

### B) Agregar funciones nuevas

```
Quiero que este skill también [función]. Dime cómo hacerlo y qué necesito conectar. Revisa si hay un plugin o MCP que ya lo resuelva.
```

### C) Cambiar el formato de salida

```
Ajusta el skill para que entregue [texto / HTML / artifact].
```

### D) Mejorar el diseño del sistema

Autocorrección:

```
Define cómo validar que el resultado de [nombre] está bien. Si no cumple, corrígelo y vuelve a validar, máximo [3] intentos. Si sigue fallando, detente y explícame por qué.
```

Autofrenado:

```
Antes de hacer nada, el skill debe verificar que todas las conexiones funcionan. Si alguna falla, detente, avísame y dime exactamente cómo arreglarla.
```

---

## Paso 5: Prepárala para escalar

1. Skills reutilizables: lo que se repite va en un solo skill.
2. Un solo lugar para notificaciones: el que ya revisas.
3. Reportes explícitos: no "lo ejecuté", sino qué hizo y cuánto.

```
Revisa todos mis skills e identifica qué partes repetidas deberían ser skills reutilizables.
```

```
Haz que cada automatización termine con un reporte: qué revisó, cuántos elementos de cuántos, qué hizo y qué falló.
```

---

## Paso 6: Qué vale la pena automatizar

Automatiza solo si:

- Quita una restricción (un cuello de botella), o
- Mejora el valor que entregas.

Si no hace ninguna de las dos, no la construyas. Revisa cada tanto y elimina las que ya no sirven.
