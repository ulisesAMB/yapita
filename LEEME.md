# Yapita · Q-Learning vs SARSA

Una app web con 4 pestañas:

| Pestaña | Qué hace |
|---|---|
| 🧠 Q-Learning | Dashboard en vivo con indicadores, 5 gráficas, la última decisión del bot, la explicación del método y los resultados del notebook. Botones: **▶ Ver partida en vivo** y **🎮 Jugar contra Q-Learning**. |
| 🧬 SARSA | Lo mismo para SARSA. |
| 🎮 Jugar | Juego independiente, sin datos: nombre → jugadores → personaje → método → ¡a cocinar! |
| 📒 Bitácora | Línea de tiempo y tabla académica del proyecto. |

## Cómo abrirla
1. Abre la carpeta `yapita` en VS Code.
2. Haz clic derecho en `index.html` y elige **Open with Live Server**. También puedes abrir el archivo con doble clic.
3. Para ver el aprendizaje en vivo: pestaña 🧠 → velocidad **⏩ Ultra** → **▶ Ver partida en vivo**.

## Estructura para este proyecto 

yapita/
├── index.html            ← estructura de la app (pestañas + mesa de juego)
├── css/styles.css        ← estilos (al final: dashboards, asistente, bitácora, cartas nuevas)
├── js/
│   ├── data.js           ← cartas y recetas
│   ├── engine.js         ← reglas del juego
│   ├── bot.js            ← bot de reglas fijas
│   ├── rl.js             ← Q-Learning / SARSA: decidir, aprender en vivo, telemetría
│   ├── personajes.js     ← 6 personajes SVG con expresiones y frases
│   ├── audio.js          ← sonidos y música sintetizados (Web Audio, sin archivos)
│   ├── graficas.js       ← gráficas en canvas (sin librerías)
│   ├── app.js            ← pestañas, dashboards, asistente Jugar, bitácora
│   └── ui.js             ← mesa, animaciones, reacciones 👊💋🤚😂👏
└── ia/
    ├── entrenamiento_yapita.ipynb   ← entrenamiento en Python
    └── modelos/          ← tablas Q exportadas (qlearning.js / sarsa.js)
```

## Notas
- **Seguir aprendiendo** solo actúa en las partidas que se lanzan desde un dashboard. Modifica la tabla en memoria; con **💾 Descargar tabla Q** la guardas en un archivo.
- Las estadísticas en vivo se guardan en el navegador (localStorage). Para borrarlas usa **↺ Reiniciar datos**.
- El interruptor 😏 **+18** activa el humor pícaro de los personajes.

## Diseño neón e imágenes de Canva
- El tema visual está en `css/neon.css`. Se carga después de `styles.css` y cambia solo lo visual.
- Las letras (Bungee y Rubik) vienen de Google Fonts, así que necesitas internet para verlas.
- Pon en la carpeta `img/` las imágenes de Canva: `fondo_aguayo.jpg`, `dorso_carta.jpg` y `emblema.png`. La app las detecta sola.
- El botón ☰ del menú lo pliega o lo despliega, y la app recuerda cómo lo dejaste.
