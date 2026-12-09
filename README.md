# Cénit

## 👉 [ABRIR LA APP](https://mgm010009.github.io/cenit/)

Centro de control académico para el móvil: asignaturas, exámenes, plan de estudio, calendario, tareas, notas y cronómetro.

React + Vite, sin servidor. Los datos se guardan solo en el navegador del dispositivo (`localStorage`, clave `cenit:datos`).

## Usarla en el ordenador

```
npm install
npm run dev       # http://localhost:5280
npm test          # pruebas de los cálculos
npm run build     # versión final en dist/
```

## Publicarla

Está en https://mgm010009.github.io/cenit/

`npm run publicar` prueba, compila y sube la versión final a la rama `gh-pages`.

## Cómo está organizada

- `src/data`: modelo de datos, operaciones (`reducer.js`), cálculos (`selectors.js`), reparto de horas (`planner.js`) y guardado.
- `src/features`: una carpeta por apartado.
- `src/ui`: piezas comunes (paneles, botones, campos, progreso).
- `src/styles`: colores y estilos.

Reglas que conviene mantener:

- **Previsto y estudiado no se mezclan.** Lo previsto es `plannedMin` en el día de la sesión. Lo estudiado sale de `realEntries()`: los registros del cronómetro o, si la sesión solo se marcó como hecha, su tiempo previsto.
- **Cada examen tiene como mucho una nota**, guardada en `grades` con su `examId`.
- **Las notas se ordenan por evaluación (`term`) y número de examen (`number`)**, no por fecha. El número lo pone siempre `placeGrades()`, contando dentro de cada asignatura y evaluación.
- **Borrar un examen o una tarea no borra el tiempo ya estudiado.**
- Las notas llevan `weight: 1`. Para añadir ponderaciones basta con dejar editar ese valor: `average()` ya lo usa.
