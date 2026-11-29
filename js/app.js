const APP = {
  tab: 'q', ultimaCfg: null, graficas: {}, _pendiente: {},
  cfgDash: {
    q: { n: 4, rivales: 'heuristico', vel: 400, auto: true },
    sarsa: { n: 4, rivales: 'heuristico', vel: 400, auto: true },
  },
  wiz: { paso: 1, nombre: 'Ulises', n: 4, pj: null, metodo: 'q', vel: 800 },
};

let _logoN = 0;

function logoSVG(alto = 60) {
  const n = ++_logoN;
  return `<svg class="logo-svg" viewBox="0 0 300 96" height="${alto}" xmlns="http://www.w3.org/2000/svg" aria-label="Yapita">
    <defs>
      <linearGradient id="lg-t${n}" x1="0" x2="1"><stop offset="0" stop-color="#ff2e88"/><stop offset=".35" stop-color="#ffe500"/><stop offset=".7" stop-color="#00f0ff"/><stop offset="1" stop-color="#7dff3a"/>
        <animate attributeName="x1" values="0;-1;0" dur="6s" repeatCount="indefinite"/><animate attributeName="x2" values="1;2;1" dur="6s" repeatCount="indefinite"/></linearGradient>
      <filter id="lg-b${n}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="lg-c${n}"><path d="M14 34 h80 l-6 38 q-2 10 -14 10 h-40 q-12 0 -14 -10z"/></clipPath>
    </defs>
    <g class="vapor" filter="url(#lg-b${n})"><path d="M40 24 q-6 -8 0 -14 q6 -6 0 -12"/><path d="M54 24 q-6 -8 0 -14 q6 -6 0 -12"/><path d="M68 24 q-6 -8 0 -14 q6 -6 0 -12"/></g>
    <g filter="url(#lg-b${n})">
      <ellipse cx="54" cy="34" rx="40" ry="7" fill="none" stroke="#ffe500" stroke-width="3"/>
      <g clip-path="url(#lg-c${n})"><g class="aguayo-mov">
        ${[0, 1].map(k => `<g transform="translate(${k * 90} 0)"><rect x="0" y="34" width="90" height="50" fill="#2a0b3d"/>
          <path d="M0 46 h90" stroke="#ff2e88" stroke-width="6"/><path d="M0 56 h90" stroke="#00f0ff" stroke-width="4"/><path d="M0 66 h90" stroke="#ffe500" stroke-width="6"/><path d="M0 75 h90" stroke="#7dff3a" stroke-width="3"/>
          <path d="M5 56 l8 -6 8 6 -8 6z M35 56 l8 -6 8 6 -8 6z M65 56 l8 -6 8 6 -8 6z" fill="#ff7a00"/></g>`).join('')}
      </g></g>
      <path d="M14 34 h80 l-6 38 q-2 10 -14 10 h-40 q-12 0 -14 -10z" fill="none" stroke="#ff2e88" stroke-width="3"/>
      <rect x="3" y="38" width="12" height="6" rx="3" fill="#ff2e88"/><rect x="93" y="38" width="12" height="6" rx="3" fill="#ff2e88"/>
    </g>
    <text x="114" y="66" class="logo-txt" font-size="44" fill="url(#lg-t${n})" filter="url(#lg-b${n})">YAPITA</text>
    <text x="116" y="86" class="logo-sub" font-size="11" fill="#00f0ff">COCINA · CARTAS · IA</text>
  </svg>`;
}

function irTab(t) {
  APP.tab = t;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('sel', b.dataset.tab === t));
  document.querySelectorAll('.vista').forEach(v => v.classList.toggle('activa', v.id === 'tab-' + t));
  if (t === 'q' || t === 'sarsa') { pintarDashboard(t); }
  if (t === 'jugar') pintarWizard();
  SFX.click();
}

function initApp() {
  $('#navLogo').innerHTML = logoSVG(52);

  [['fondo_aguayo.jpg', 'con-fondo'], ['dorso_carta.jpg', 'con-dorso'], ['emblema.png', 'con-emblema']].forEach(([f, c]) => { const im = new Image(); im.onload = () => document.body.classList.add(c); im.src = 'img/' + f; });

  const plegar = v => { document.body.classList.toggle('nav-plegado', v); try { localStorage.setItem('yapita_nav', v ? '1' : '0'); } catch (e) {} };
  try { plegar(localStorage.getItem('yapita_nav') === '1'); } catch (e) {}
  $('#navToggle').onclick = () => { plegar(!document.body.classList.contains('nav-plegado')); SFX.click(); setTimeout(() => APP.tab === 'q' || APP.tab === 'sarsa' ? pintarDashboard(APP.tab) : 0, 380); };
  document.querySelectorAll('.nav-btn').forEach(b => b.onclick = () => irTab(b.dataset.tab));
  $('#swMusica').onchange = e => { SFX.iniciar(); SFX.musica(e.target.checked); };
  $('#swEfectos').onchange = e => { SFX.efectosOn = e.target.checked; SFX.click(); };
  $('#swPicaro').onchange = e => { PJ.picaro = e.target.checked; };
  PJ.picaro = $('#swPicaro').checked;
  document.addEventListener('pointerdown', () => SFX.iniciar(), { once: true });
  RL.cargarTele();
  RL.alCambiar = m => programarActualizacion(m);
  construirDashboard('q'); construirDashboard('sarsa'); construirBitacora();
  window.addEventListener('resize', () => { ['q', 'sarsa'].forEach(m => pintarDashboard(m)); pintarDrawer(); });
  irTab('q');
}

function programarActualizacion(m) {
  if (APP._pendiente[m]) return;
  APP._pendiente[m] = setTimeout(() => { APP._pendiente[m] = null; if (APP.tab === m) pintarDashboard(m); pintarDrawer(); }, 250);
}

const INFO_METODO = {
  q: { nombre: 'Q-Learning', icono: '🧠', tipo: 'off-policy', color: '#b04dff', neon: '#ff2e88',
    formula: 'Q(s,a) ← Q(s,a) + α · [ r + γ · max<sub>a\'</sub> Q(s\',a\') − Q(s,a) ]',
    idea: 'Aprende el valor de la <b>mejor</b> jugada siguiente, aunque esté explorando. Es el método más ambicioso: apunta a la política óptima.' },
  sarsa: { nombre: 'SARSA', icono: '🧬', tipo: 'on-policy', color: '#00c9b7', neon: '#7dff3a',
    formula: 'Q(s,a) ← Q(s,a) + α · [ r + γ · Q(s\',a\') − Q(s,a) ]',
    idea: 'Aprende de la jugada que <b>de verdad</b> va a hacer (Estado, Acción, Recompensa, Estado\', Acción\'). Es más prudente porque cuenta con sus propios errores al explorar.' },
};

function construirDashboard(m) {
  const I = INFO_METODO[m], C = APP.cfgDash[m], M = MODELOS[m];
  const opt = (v, t, s) => `<option value="${v}" ${s ? 'selected' : ''}>${t}</option>`;
  $('#tab-' + m).innerHTML = `
  <header class="dash-head" style="--acento:${I.color}">
    <div class="dash-logo">${logoSVG(46)}</div>
    <div class="dash-tit"><h1>${I.icono} ${I.nombre} <span class="pill">${I.tipo}</span></h1>
      <p>${M ? `Tabla Q entrenada en Python · ${M.hiperparametros.episodios.toLocaleString('es')} episodios · ${M.fecha}` : '⚠️ Falta el modelo: ejecuta el notebook (bloque 10)'}</p></div>
    <div class="dash-btns">
      <button class="btn grande-2" id="${m}-vivo">▶ Ver partida en vivo</button>
      <button class="btn sec grande-2" id="${m}-yo">🎮 Jugar contra ${I.nombre}</button>
    </div>
  </header>
  <div class="dash-cuerpo">
  <aside class="kpis lado" id="${m}-kpis"></aside>
  <div class="dash-grid">
    <section class="panel controles">
      <h3>⚙️ Configuración en vivo</h3>
      <label class="switch-fila"><span><b>Seguir aprendiendo</b><small>Actualiza la tabla Q con cada jugada</small></span>
        <input type="checkbox" class="sw" id="${m}-aprender" ${RL.aprender[m] ? 'checked' : ''}></label>
      <label class="switch-fila"><span><b>Partidas seguidas</b><small>En “Ver en vivo”, empieza otra sola al terminar</small></span>
        <input type="checkbox" class="sw" id="${m}-auto" ${C.auto ? 'checked' : ''}></label>
      <label class="rango">ε exploración <b id="${m}-epsV">${RL.epsilon}</b><input type="range" id="${m}-eps" min="0" max="0.3" step="0.01" value="${RL.epsilon}"></label>
      <label class="rango">α aprendizaje <b id="${m}-alfV">${RL.alpha}</b><input type="range" id="${m}-alf" min="0.01" max="0.5" step="0.01" value="${RL.alpha}"></label>
      <div class="sel-fila"><label>Jugadores<select id="${m}-n">${[2, 3, 4, 5, 6].map(n => opt(n, n, n === C.n)).join('')}</select></label>
        <label>Rivales<select id="${m}-riv">${opt('heuristico', '⚙️ Reglas fijas', C.rivales === 'heuristico')}${opt('aleatorio', '🎲 Azar', C.rivales === 'aleatorio')}${opt(m, '🪞 Sí mismo', C.rivales === m)}${opt(m === 'q' ? 'sarsa' : 'q', m === 'q' ? '🧬 SARSA' : '🧠 Q-Learning', C.rivales === (m === 'q' ? 'sarsa' : 'q'))}</select></label>
        <label>Velocidad<select id="${m}-vel">${opt(800, '🙂 Normal', C.vel == 800)}${opt(400, '⚡ Rápida', C.vel == 400)}${opt(150, '🚀 Turbo', C.vel == 150)}${opt(35, '⏩ Ultra', C.vel == 35)}</select></label></div>
      <div class="fila-btn"><button class="btn mini verde" id="${m}-desc">💾 Descargar tabla Q</button><button class="btn mini gris" id="${m}-reset">↺ Reiniciar datos</button></div>
    </section>
    <section class="panel"><h3>🏆 % de victorias en vivo <small>línea punteada = reparto justo</small></h3><canvas id="${m}-g-win"></canvas></section>
    <section class="panel"><h3>💰 Recompensa promedio por partida</h3><canvas id="${m}-g-rec"></canvas></section>
    <section class="panel"><h3>📈 Valor Q de la jugada elegida <small>últimas 300 decisiones</small></h3><canvas id="${m}-g-q"></canvas></section>
    <section class="panel"><h3>🎯 Error de aprendizaje |δ| <small>se mueve si “seguir aprendiendo” está activo</small></h3><canvas id="${m}-g-td"></canvas></section>
    <section class="panel ancho"><h3>🃏 Acciones que más elige</h3><canvas id="${m}-g-acc" class="alta"></canvas></section>
    <section class="panel decision" id="${m}-decision"></section>
    <section class="panel ancho como">
      <h3>🔍 ¿Cómo funciona ${I.nombre}?</h3>
      <div class="como-grid"><div>${cicloSVG(I.color)}</div>
        <div><p class="formula">${I.formula}</p><p>${I.idea}</p>
          <ol class="pasos"><li><b>Observa</b> el estado: 12 datos de la partida (qué le falta, qué poderes tiene, qué tan avanzado va el rival…).</li>
          <li><b>Elige</b> con ε-greedy: casi siempre la acción con mayor Q, y a veces una al azar para explorar.</li>
          <li><b>Recibe</b> la recompensa: +5 por ingrediente, +10 receta lista, +100 si gana, −50 si pierde, −0,5 por turno.</li>
          <li><b>Actualiza</b> Q(s,a) con la fórmula (ecuación de Bellman con diferencias temporales).</li></ol></div></div>
    </section>
    <section class="panel ancho"><h3>📚 Resultado del entrenamiento (notebook de Python)</h3><div id="${m}-entreno"></div></section>
  </div></div>`;
  const on = (id, ev, fn) => $(`#${m}-${id}`).addEventListener(ev, fn);
  on('vivo', 'click', () => lanzarDesdeDash(m, true));
  on('yo', 'click', () => lanzarDesdeDash(m, false));
  on('aprender', 'change', e => { RL.aprender[m] = e.target.checked; SFX.click(); });
  on('eps', 'input', e => { RL.epsilon = +e.target.value; document.querySelectorAll('[id$="-epsV"]').forEach(x => x.textContent = RL.epsilon); });
  on('alf', 'input', e => { RL.alpha = +e.target.value; document.querySelectorAll('[id$="-alfV"]').forEach(x => x.textContent = RL.alpha); });
  on('auto', 'change', e => { C.auto = e.target.checked; });
  on('n', 'change', e => { C.n = +e.target.value; });
  on('riv', 'change', e => { C.rivales = e.target.value; });
  on('vel', 'change', e => { C.vel = +e.target.value; });
  on('desc', 'click', () => descargarTabla(m));
  on('reset', 'click', () => { if (confirm('¿Borrar las estadísticas en vivo de ' + I.nombre + '?')) { RL.reiniciarTele(m); pintarDashboard(m); } });
  const G = APP.graficas[m] = {
    win: new Grafica($(`#${m}-g-win`), { min: 0, max: 100, sufijo: '%', colores: [I.neon] }),
    rec: new Grafica($(`#${m}-g-rec`), { colores: ['#ffe500'] }),
    q: new Grafica($(`#${m}-g-q`), { colores: [m === 'q' ? '#00f0ff' : '#ff2e88'] }),
    td: new Grafica($(`#${m}-g-td`), { min: 0, colores: ['#ff7a00'] }),
    acc: new Grafica($(`#${m}-g-acc`), { tipo: 'barras', etiquetas: ACCION_TEXTO, min: 0 }),
  };
  $(`#${m}-entreno`).innerHTML = tablaEntrenamiento(m);
}

function cicloSVG(col) {
  return `<svg viewBox="0 0 300 260" class="ciclo" role="img" aria-label="Ciclo del aprendizaje por refuerzo">
    <defs><marker id="fl-${col.slice(1)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker></defs>
    <circle cx="150" cy="130" r="88" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width="14"/>
    <path id="orb-${col.slice(1)}" d="M150 42 a88 88 0 1 1 -0.1 0" fill="none"/>
    ${[['Estado s', 150, 34], ['Elige a (ε-greedy)', 252, 130], ['Recompensa r, estado s\'', 150, 232], ['Actualiza Q(s,a)', 48, 130]]
      .map(([t, x, y]) => `<g><rect x="${x - 62}" y="${y - 16}" width="124" height="32" rx="16" fill="#fff" stroke="${col}" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="12" font-weight="700" fill="#3a2414">${t}</text></g>`).join('')}
    <circle r="7" fill="${col}"><animateMotion dur="5s" repeatCount="indefinite"><mpath href="#orb-${col.slice(1)}"/></animateMotion></circle>
    <text x="150" y="126" text-anchor="middle" font-size="26">🍲</text><text x="150" y="148" text-anchor="middle" font-size="11" fill="#3a2414" font-weight="700">tabla Q</text>
  </svg>`;
}

function tablaEntrenamiento(m) {
  const M = MODELOS[m]; if (!M) return '<p>Sin modelo todavía.</p>';
  const h = M.hiperparametros, comp = M.comparacion || [];
  return `<div class="entreno-grid"><div><table class="tabla-ia"><tr>${Object.keys(comp[0] || {}).map(k => `<th>${k}</th>`).join('')}</tr>
    ${comp.map(f => `<tr class="${(f.Bot || '').includes(M.metodo) ? 'resalta' : ''}">${Object.values(f).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>
    <p class="nota-s">% de partidas ganadas contra bots de reglas fijas (2000 partidas por celda, sin explorar). Reparto justo: 50% · 25% · 16,7%.</p></div>
    <div class="hiper">${[['Episodios', h.episodios.toLocaleString('es')], ['α', h.alpha], ['γ', h.gamma], ['ε inicial', h.epsilon_max ?? 1], ['ε mínimo', h.epsilon_min], ['Decaimiento', h.decay_rate], ['Estados', Object.keys(M.q).length.toLocaleString('es')]]
      .map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div></div>`;
}

function kpisHTML(m) {
  const T = RL.tele[m], M = MODELOS[m];
  const wr = T.partidas ? (100 * T.victorias / T.partidas).toFixed(1) + '%' : '—';
  return [['🗂️', 'Estados en la tabla Q', M ? Object.keys(M.q).length.toLocaleString('es') : '—'], ['🎲', 'Partidas en vivo', T.partidas], ['🏆', '% victorias', wr],
    ['🧩', 'Decisiones', T.decisiones.toLocaleString('es')], ['✏️', 'Actualizaciones de Q', T.actualizaciones.toLocaleString('es')], ['✨', 'Estados nuevos', T.nuevos]]
    .map(([i, t, v], k) => `<div class="kpi" style="--k:${k}"><span>${i}</span><div><b>${v}</b><small>${t}</small></div></div>`).join('')
    + `<div class="kpi estado-ap ${RL.aprender[m] ? 'on' : ''}"><span>${RL.aprender[m] ? '🟢' : '⚪'}</span><div><b>${RL.aprender[m] ? 'Aprendiendo' : 'Solo usa lo entrenado'}</b><small>ε = ${RL.epsilon} · α = ${RL.alpha}</small></div></div>`;
}

function decisionHTML(m) {
  const u = RL.tele[m].ultimo;
  if (!u) return '<h3>🤔 Última decisión</h3><p class="vacio-s">Cuando un bot de este método juegue, aquí verás qué vio y por qué eligió su jugada.</p>';
  const d = u.d, orden = d.q ? d.leg.slice().sort((a, b) => d.q[b] - d.q[a]).slice(0, 5) : [d.a];
  const max = d.q ? Math.max(...orden.map(a => Math.abs(d.q[a])), 1) : 1;
  return `<h3>🤔 Última decisión</h3><div class="dec-cab"><div class="av-s">${PJ.svg(u.pj, 'normal')}</div><div><b>${u.nombre}</b><small>decide por: ${d.fuente}</small></div></div>
    <div class="estado-rl">${d.est.map((v, i) => `<span class="chip-rl ${v ? 'on' : ''}">${CARACT_TEXTO[i]}: <b>${textoCaracteristica(i, v)}</b></span>`).join('')}</div>
    <div class="lista-q">${orden.map(a => `<div class="fila-q ${a === d.a ? 'elegida' : ''}"><span>${a === d.a ? '👉 ' : ''}${ACCION_TEXTO[a]}</span>
      ${d.q ? `<i style="width:${Math.max(4, 80 * Math.abs(d.q[a]) / max)}px" class="${d.q[a] < 0 ? 'neg' : ''}"></i><b>${d.q[a].toFixed(1)}</b>` : '<i></i><b>—</b>'}</div>`).join('')}</div>`;
}

function pintarDashboard(m) {
  const T = RL.tele[m], G = APP.graficas[m]; if (!G) return;
  $(`#${m}-kpis`).innerHTML = kpisHTML(m);
  const nRef = APP.cfgDash[m].n;
  G.win.op.referencia = 100 / nRef;
  G.win.datos([{ valores: T.winrate }]);
  G.rec.datos([{ valores: T.recompensas }]);
  G.q.datos([{ valores: T.qElegida }]);
  G.td.datos([{ valores: T.td }]);
  G.acc.datos([{ valores: T.acciones, colores: ['#ff2e88', '#ffe500', '#ff7a00', '#7dff3a', '#00f0ff', '#b04dff', '#00c9b7', '#ff3b3b', '#4da3ff', '#ffb000', '#c9b6ff', '#ffffff'] }]);
  $(`#${m}-decision`).innerHTML = decisionHTML(m);
}

function descargarTabla(m) {
  const M = MODELOS[m]; if (!M) return;
  const blob = new Blob([JSON.stringify(M)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `${m === 'q' ? 'qlearning' : 'sarsa'}_actualizada.json`; a.click(); URL.revokeObjectURL(a.href);
}

function lanzarDesdeDash(m, espectador) {
  const C = APP.cfgDash[m];
  iniciarPartida({ origen: m, metodo: m, espectador, n: C.n, rivales: espectador ? C.rivales : m, vel: C.vel, telemetria: true, autoSeguir: espectador && C.auto,
    nombre: APP.wiz.nombre || 'Tú', pj: APP.wiz.pj, cerebro: m });
}

function pintarDrawer() {
  const dr = $('#drawer'); if (!dr || !dr.classList.contains('abierto') || !APP.ultimaCfg || !APP.ultimaCfg.telemetria) return;
  const m = APP.ultimaCfg.metodo, T = RL.tele[m], I = INFO_METODO[m];
  if (!dr.dataset.m || dr.dataset.m !== m) {
    dr.dataset.m = m;
    dr.innerHTML = `<h3>${I.icono} ${I.nombre} en vivo</h3><div class="kpis mini" id="dr-kpis"></div>
      <h4>🏆 % victorias</h4><canvas id="dr-win"></canvas><h4>📈 Valor Q elegido</h4><canvas id="dr-q"></canvas>
      <h4>🃏 Acciones</h4><canvas id="dr-acc" class="alta"></canvas><div id="dr-dec" class="decision"></div>`;
    APP.graficas.drawer = { win: new Grafica($('#dr-win'), { min: 0, max: 100, sufijo: '%', colores: [I.neon] }),
      q: new Grafica($('#dr-q'), { colores: ['#00f0ff'] }), acc: new Grafica($('#dr-acc'), { tipo: 'barras', etiquetas: ACCION_TEXTO, min: 0 }) };
  }
  const G = APP.graficas.drawer;
  $('#dr-kpis').innerHTML = kpisHTML(m);
  G.win.op.referencia = 100 / APP.ultimaCfg.n;
  G.win.datos([{ valores: T.winrate }]); G.q.datos([{ valores: T.qElegida }]);
  G.acc.datos([{ valores: T.acciones, colores: [I.neon] }]);
  $('#dr-dec').innerHTML = decisionHTML(m);
}

function pintarWizard() {
  const W = APP.wiz, v = $('#tab-jugar');
  const pasos = ['Tu nombre', 'Jugadores', 'Personaje', 'Método'];
  let cuerpo = '';
  if (W.paso === 1) cuerpo = `<h2>👋 ¿Cómo te llamas, cocinero?</h2>
    <input id="wNombre" class="in-grande" maxlength="14" value="${W.nombre}" autocomplete="off" placeholder="Tu nombre">
    <div class="wiz-nav"><span></span><button class="btn" id="wSig">Siguiente →</button></div>`;
  if (W.paso === 2) cuerpo = `<h2>👥 ¿Cuántos jugadores en la mesa?</h2><p class="sub2">Tú + bots de la computadora.</p>
    <div class="opc-n">${[2, 3, 4, 5, 6].map(n => `<button class="tarj-n ${W.n === n ? 'sel' : ''}" data-n="${n}"><div class="caritas">${PERSONAJES.slice(0, n).map(p => `<span>${PJ.svg(p.id, 'feliz')}</span>`).join('')}</div><b>${n}</b><small>${n === 2 ? 'mano a mano' : n > 4 ? 'límite de mano 6' : 'límite de mano 5'}</small></button>`).join('')}</div>
    <div class="wiz-nav"><button class="btn gris" id="wAnt">← Atrás</button><button class="btn" id="wSig">Siguiente →</button></div>`;
  if (W.paso === 3) {
    const sel = W.pj && PJ.datos(W.pj);
    cuerpo = `<h2>🧑‍🍳 Elige tu personaje</h2><div class="elige-pj"><div class="rejilla-pj">${PERSONAJES.map(p => `<button class="tarj-pj ${W.pj === p.id ? 'sel' : ''}" data-pj="${p.id}" style="--c:${p.color}">${PJ.svg(p.id, W.pj === p.id ? 'feliz' : 'normal')}<b>${p.nombre}</b></button>`).join('')}</div>
      <div class="perfil-pj">${sel ? `<div class="perfil-av">${PJ.svg(sel.id, 'risa')}</div><h3>${sel.nombre}</h3><span class="pill" style="background:${sel.color}">${sel.titulo}</span>
        <p><b>Personalidad:</b> ${sel.personalidad}</p><blockquote>“${sel.frase}”</blockquote>` : '<p class="vacio-s">Toca un personaje para ver su perfil.</p>'}</div></div>
      <div class="wiz-nav"><button class="btn gris" id="wAnt">← Atrás</button><button class="btn" id="wSig" ${W.pj ? '' : 'disabled'}>Siguiente →</button></div>`;
  }
  if (W.paso === 4) cuerpo = `<h2>🤖 ¿Con qué cerebro juegan los bots?</h2><div class="opc-met">
      ${['q', 'sarsa'].map(m => `<button class="tarj-met ${W.metodo === m ? 'sel' : ''}" data-m="${m}" style="--c:${INFO_METODO[m].color}"><span class="ico-met">${INFO_METODO[m].icono}</span><b>${INFO_METODO[m].nombre}</b>
        <small>${m === 'q' ? 'Más ambicioso: busca siempre la mejor jugada.' : 'Más prudente: aprende de lo que realmente hace.'}</small></button>`).join('')}</div>
    <div class="sel-fila centro"><label>Velocidad de los bots<select id="wVel"><option value="1300" ${W.vel == 1300 ? 'selected' : ''}>🐢 Lenta</option><option value="800" ${W.vel == 800 ? 'selected' : ''}>🙂 Normal</option><option value="400" ${W.vel == 400 ? 'selected' : ''}>⚡ Rápida</option></select></label></div>
    <label class="switch-fila pic-wiz"><span><b>😏 Humor pícaro (+18)</b><small>Chistes de doble sentido suaves</small></span><input type="checkbox" class="sw" id="wPic" ${PJ.picaro ? 'checked' : ''}></label>
    <div class="resumen-wiz">${PJ.svg(W.pj, 'feliz')}<span><b>${W.nombre}</b> como <b>${PJ.datos(W.pj).nombre}</b> · ${W.n} jugadores · bots ${INFO_METODO[W.metodo].nombre}</span></div>
    <div class="wiz-nav"><button class="btn gris" id="wAnt">← Atrás</button><button class="btn grande" id="wJugar">🍳 ¡A cocinar!</button></div>`;
  v.innerHTML = `<div class="wizard"><div class="wiz-logo">${document.body.classList.contains('con-emblema') ? '<img class="emblema" src="img/emblema.png" alt="">' : ''}${logoSVG(70)}</div>
    <div class="wiz-pasos">${pasos.map((p, i) => `<span class="${i + 1 === W.paso ? 'act' : i + 1 < W.paso ? 'ok' : ''}"><b>${i + 1 < W.paso ? '✓' : i + 1}</b>${p}</span>`).join('')}</div>
    <div class="wiz-cuerpo">${cuerpo}</div></div>`;
  const sig = $('#wSig'), ant = $('#wAnt');
  if (sig) sig.onclick = () => { if (W.paso === 1) W.nombre = ($('#wNombre').value.trim() || 'Cocinero'); W.paso++; SFX.click(); pintarWizard(); };
  if (ant) ant.onclick = () => { W.paso--; SFX.click(); pintarWizard(); };
  if ($('#wNombre')) { $('#wNombre').focus(); $('#wNombre').onkeydown = e => { if (e.key === 'Enter') sig.click(); }; }
  v.querySelectorAll('.tarj-n').forEach(b => b.onclick = () => { W.n = +b.dataset.n; SFX.click(); pintarWizard(); });
  v.querySelectorAll('.tarj-pj').forEach(b => b.onclick = () => { W.pj = b.dataset.pj; SFX.voz(W.pj); pintarWizard(); });
  v.querySelectorAll('.tarj-met').forEach(b => b.onclick = () => { W.metodo = b.dataset.m; SFX.click(); pintarWizard(); });
  if ($('#wPic')) $('#wPic').onchange = e => { PJ.picaro = e.target.checked; $('#swPicaro').checked = PJ.picaro; };
  if ($('#wVel')) $('#wVel').onchange = e => { W.vel = +e.target.value; };
  if ($('#wJugar')) $('#wJugar').onclick = () => iniciarPartida({ origen: 'jugar', espectador: false, n: W.n, nombre: W.nombre, pj: W.pj,
    cerebro: W.metodo, metodo: W.metodo, vel: W.vel, telemetria: false });
}

const BITACORA = [
  { f: '10/11/2026', t: 'Análisis del juego físico', i: '🔍', h: 'PDF con fotos, transcripción del video',
    d: 'Se leyó el PDF con fotos de las cartas, libros de recetas y la transcripción de cómo se juega. Se detectaron contradicciones (límite de mano, acciones por turno, cuchillo) y se resolvieron con el autor.',
    r: 'Reglas completas y sin ambigüedades', e: 'JUEGO_YAPITA.pdf' },
  { f: '11/11/2026', t: 'Manual del juego', i: '📘', h: 'Word (docx) + PDF',
    d: 'Manual de 17 páginas con portada, contenido de las 85 cartas, las 4 recetas paso a paso con imágenes, preparación, turno, poderes, eventos y reglas aclaradas.',
    r: 'Manual listo para imprimir y compartir', e: 'Yapita_Manual.docx / .pdf' },
  { f: '11/11/2026', t: 'Versión web v1', i: '💻', h: 'HTML, CSS, JavaScript (VS Code)',
    d: 'Motor de reglas (engine.js), bots de reglas fijas (bot.js) e interfaz con menú, ayudante que explica cada carta y animaciones. Se simularon 300 partidas bot contra bot para validar.',
    r: '300/300 partidas sin errores; 85 cartas siempre contabilizadas', e: 'js/engine.js, js/bot.js, js/ui.js' },
  { f: '11/11/2026', t: 'Mesa redonda y animaciones', i: '🎡', h: 'CSS, Web Animations API',
    d: 'Jugadores sentados alrededor de una mesa con aguayo, cartas que vuelan con una manito, salero que sacude ingredientes, moscas, rata, mezcla de mazo y elección de objetivos tocando la mesa.',
    r: 'Partidas completas probadas con 4 y 6 jugadores', e: 'css/styles.css, ui.js' },
  { f: '12/11/2026', t: 'Planificación: online y recursos', i: '🗺️', h: 'Firebase (plan), documento de recursos',
    d: 'Diseño del modo online (salas públicas/privadas con código, login anónimo) y lista completa de recursos: arte, animaciones, reacciones, chat con censura, sonidos y formatos.',
    r: 'Hoja de ruta del proyecto', e: 'Documento “Yapita — Lista completa de recursos”' },
  { f: '25/11/2026', t: 'Aprendizaje por refuerzo en Python', i: '🧪', h: 'Python, NumPy, Matplotlib, Pandas (Jupyter)',
    d: 'El juego se modeló como un Proceso de Decisión de Markov: 12 características de estado, 12 acciones y recompensas. Se entrenaron Q-Learning y SARSA (40.000 episodios cada uno, α=0,1, γ=0,95, ε 1→0,05). Se corrigió un sesgo de asiento en los empates.',
    r: 'Q-Learning 57,1% / 29,4% / 22,2% y SARSA 60,1% / 26,3% / 21,4% vs. reglas 49,8% / 26,4% / 16,4% (2, 4 y 6 jugadores)', e: 'ia/entrenamiento_yapita.ipynb' },
  { f: '25/11/2026', t: 'Integración de la IA al juego web', i: '🔌', h: 'JavaScript (rl.js), tablas Q exportadas',
    d: 'Las tablas Q se exportan del notebook y el juego las usa para decidir. Se verificó que el bot en JavaScript rinde igual que en Python (57,8% vs 57,1% con 2 jugadores).',
    r: 'Bots Q-Learning y SARSA jugables, modo espectador y panel “qué piensa el bot”', e: 'js/rl.js, ia/modelos/*.js' },
  { f: '29/11/2026', t: 'Dashboards en vivo y rediseño', i: '📊', h: 'Canvas, SVG, Web Audio API',
    d: 'Pestañas de Q-Learning y SARSA con gráficas que avanzan mientras se juega, aprendizaje en línea con interruptor, pestaña Jugar independiente, 6 personajes ilustrados con expresiones y frases, cartas rediseñadas, reacciones y sonidos sintetizados.',
    r: 'Aplicación completa: aprendizaje visible en vivo + juego', e: 'index.html, js/app.js, js/personajes.js, js/audio.js, js/graficas.js' },
];

function construirBitacora() {
  $('#tab-bitacora').innerHTML = `<header class="bit-head"><div>${logoSVG(50)}</div><div><h1>📒 Bitácora del proyecto</h1>
    <p>Aduviri Monasterios Brandon Ulises · Carrera de Informática · UMSA</p></div></header>
    <div class="linea-tiempo">${BITACORA.map((b, k) => `<details class="hito" style="--k:${k}" ${k === BITACORA.length - 1 ? 'open' : ''}><summary><div class="hito-pt">${b.i}</div>
      <span class="fecha">${b.f}</span><h3>${b.t}</h3><i class="flecha">▾</i></summary>
      <div class="hito-c"><p>${b.d}</p><p class="res">✅ ${b.r}</p><small>🛠️ ${b.h}</small></div></details>`).join('')}</div>
    <div class="fila-btn bit-btns"><button class="btn mini" id="bitAbrir">➕ Abrir todo</button><button class="btn mini gris" id="bitCerrar">➖ Cerrar todo</button></div>
    <details class="bit-tabla"><summary><h2 class="h2-bit">📋 Registro académico <i class="flecha">▾</i></h2></summary>
    <div class="tabla-scroll"><table class="tabla-ia bit"><tr><th>N°</th><th>Fecha</th><th>Actividad</th><th>Herramientas</th><th>Resultado</th><th>Evidencia</th></tr>
    ${BITACORA.map((b, k) => `<tr><td>${k + 1}</td><td>${b.f}</td><td><b>${b.t}</b></td><td>${b.h}</td><td>${b.r}</td><td><code>${b.e}</code></td></tr>`).join('')}</table></div></details>`;
  $('#bitAbrir').onclick = () => document.querySelectorAll('#tab-bitacora details').forEach(d => d.open = true);
  $('#bitCerrar').onclick = () => document.querySelectorAll('#tab-bitacora details').forEach(d => d.open = false);
  document.querySelectorAll('#tab-bitacora details').forEach(d => d.addEventListener('toggle', () => SFX.click()));
}
