const $ = s => document.querySelector(s);
const esperar = ms => new Promise(r => setTimeout(r, ms));
let vistos = new Set();
let g = null, vel = 800, sel = null, finTurno = null, partida = 0, ocupado = false, cfgActual = null;
const nomCorto = p => p.nombre;
const marcador = {};   

function cartaEl(c, tam = '') {
  const k = c.k || c, C = CARTAS[k], d = document.createElement('div');
  d.className = `carta ${C.tipo} ${k} ${tam}`;
  d.innerHTML = `<span class="tip">${TIPO_NOMBRE[C.tipo]}</span><span class="arte"><span class="ico">${C.icono}</span></span><span class="nom">${C.nombre}</span>`;
  return d;
}
function dorsoEl(tam = '') { const d = document.createElement('div'); d.className = `carta dorso ${tam}`; return d; }
function htmlCarta(c, tam = 'chica') { return cartaEl(c, tam).outerHTML; }
function nombreRecs(k) { const r = recetasQueUsan(k); return r.length ? r.join(' y ') : ''; }


function initJuego() {
  $('#btnIA2').onclick = mostrarIA;
  $('#btnReglas2').onclick = mostrarReglas;
  $('#btnCartas2').onclick = mostrarCartas;
  $('#btnSalir').onclick = () => { if (confirmarSalir()) volverMenu(); };
  $('#btnDatos').onclick = () => { $('#drawer').classList.toggle('abierto'); $('#drawer').dataset.m = ''; pintarDrawer(); SFX.click(); };
  $('#descarte').onclick = verDescarte;
  $('#modal').onclick = e => { if (e.target.id === 'modal' && modalCancel) modalCancel(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalCancel) modalCancel(); });
  $('#reacciones').innerHTML = Object.entries(REACCIONES).map(([k, r]) => `<button data-r="${k}" title="${r.nombre}">${r.emo}</button>`).join('');
  $('#reacciones').onclick = e => { const b = e.target.closest('button'); if (b) elegirReaccion(b.dataset.r); };
}
function confirmarSalir() { return !g || g.ganador || window.confirm('¿Salir de la partida? Se perderá el progreso.'); }
function volverMenu() {
  partida++; cerrarModal(); RL.registrar = false;
  $('#juego').classList.remove('activa'); $('#app').classList.add('activa'); $('#drawer').classList.remove('abierto');
  irTab(cfgActual ? cfgActual.origen : 'jugar');
}


let modalCancel = null;
function abrirModal(html, cancel = null) { $('#modalCaja').innerHTML = html; $('#modal').classList.add('abierto'); modalCancel = cancel; }
function cerrarModal() { $('#modal').classList.remove('abierto'); modalCancel = null; }

function elegirModal(titulo, texto, items, cancelable = true, clase = '') {
  return new Promise(res => {
    const fin = v => { cerrarModal(); res(v); };
    abrirModal(`<h2>${titulo}</h2><p>${texto}</p><div class="elecciones ${clase}"></div>
      <div class="pie">${cancelable ? '<button class="btn gris" id="mCancel">Cancelar</button>' : ''}</div>`, cancelable ? () => fin(null) : null);
    const cont = $('#modalCaja .elecciones');
    items.forEach(it => {
      const w = document.createElement('div'); w.innerHTML = it.html; const el = w.firstElementChild;
      if (it.no) el.classList.add('no'); else el.onclick = () => fin(it.valor);
      cont.appendChild(el);
    });
    if (cancelable) $('#mCancel').onclick = () => fin(null);
  });
}

function mostrarReglas() {
  const sec = {
    '🎯 Objetivo': `<p>Sé el primero en preparar una de las <b>4 recetas</b>: Huminta, Sopa de maní, Api con pastel o Trancapecho.</p>
      <p>Cada receta = <b>1 utensilio + 4 ingredientes</b>. Al turno siguiente de completarla bajas el <b>🔪 cuchillo</b> y ganas.</p>
      ${Object.values(RECETAS).map(r => `<p>${r.icono} <b>${r.nombre}</b> (${CARTAS[r.util].icono} ${CARTAS[r.util].nombre}): ${r.ings.map(k => CARTAS[k].icono + ' ' + CARTAS[k].nombre).join(', ')}</p>`).join('')}`,
    '🃏 Preparación': `<ol><li>Se mezclan las 85 cartas.</li><li>Cada jugador recibe 3 cartas. Nadie empieza con una carta roja: si sale, se devuelve y se saca otra.</li>
      <li>Se voltea la primera carta del mazo: es el <b>descarte</b> (si es roja no se activa).</li><li>Cada jugador tiene su libro de recetas.</li></ol>`,
    '🔄 Tu turno': `<h3>1. Alzar</h3><p>Alzas 1 carta del mazo. Límite de mano: <b>5 cartas</b> (6 si son más de 4 jugadores). Si no tienes espacio, primero descartas.</p>
      <p>Si alzas una carta <b>roja</b>, no te la quedas: su evento pasa de inmediato.</p>
      <h3>2. Acciones (en el orden que quieras)</h3><ul><li><b>1 utensilio</b> por turno (olla o sartén). Al bajarlo eliges tu receta. No se cambia.</li>
      <li><b>Hasta 2 ingredientes</b> por turno, solo si ya tienes utensilio.</li><li><b>1 poder</b> (carta azul) por turno.</li>
      <li><b>Intercambiar</b> una carta de tu mano por la de arriba del descarte.</li><li><b>Descartar</b> cartas.</li></ul>
      <h3>3. Pasar</h3><p>Pulsa “Terminar turno”.</p>`,
    '✨ Poderes': ['sal', 'sobras', 'nueva', 'yapita', 'coima'].map(k => `<p>${CARTAS[k].icono} <b>${CARTAS[k].nombre}:</b> ${CARTAS[k].desc}</p>`).join('') +
      `<p><i>El poder usado queda arriba del descarte y no lo puedes recuperar ese mismo turno. Si te pasas del límite por un poder, descartas al inicio de tu siguiente turno.</i></p>`,
    '🚨 Eventos': ['moscas', 'infestacion', 'fuga', 'nevera', 'reemplazo'].map(k => `<p>${CARTAS[k].icono} <b>${CARTAS[k].nombre}:</b> ${CARTAS[k].desc}</p>`).join(''),
    '🏆 Ganar': `<ol><li>Baja tu utensilio y elige receta.</li><li>Baja los 4 ingredientes (la 🌶️ llajua sirve como cualquiera, puedes usar varias).</li>
      <li>En tu <b>turno siguiente</b> baja el 🔪 cuchillo. ¡Ganas!</li></ol><p>Ojo: los rivales tienen una vuelta para frenarte con Exceso de sal o Moscas.</p>`,
  };
  const claves = Object.keys(sec);
  const pintar = i => {
    abrirModal(`<h2>📖 Cómo se juega Yapita</h2><div class="tabs">${claves.map((c, j) => `<button data-i="${j}" class="${i === j ? 'sel' : ''}">${c}</button>`).join('')}</div>
      <div>${sec[claves[i]]}</div><div class="pie"><button class="btn" id="mOk">¡Entendido!</button></div>`, cerrarModal);
    $('#modalCaja .tabs').onclick = e => { const b = e.target.closest('button'); if (b) pintar(+b.dataset.i); };
    $('#mOk').onclick = cerrarModal;
  };
  pintar(0);
}

function mostrarCartas() {
  const grupos = { ing: 'Ingredientes (amarillas)', util: 'Utensilios (verdes)', cuchillo: 'Cuchillo (verde claro)', poder: 'Poderes (azules)', evento: 'Eventos (rojas)' };
  let h = '<h2>🃏 Las 85 cartas</h2>';
  for (const t in grupos) {
    h += `<h3>${grupos[t]}</h3><div class="tabla-cartas">`;
    for (const k in CARTAS) if (CARTAS[k].tipo === t) {
      const C = CARTAS[k], extra = C.desc || `Va en: ${nombreRecs(k)}.`;
      h += `<div class="item">${htmlCarta(k)}<div><b>${C.nombre} ×${C.cant}</b>${extra}</div></div>`;
    }
    h += '</div>';
  }
  abrirModal(h + '<div class="pie"><button class="btn" id="mOk">Cerrar</button></div>', cerrarModal);
  $('#mOk').onclick = cerrarModal;
}

function verDescarte() {
  if (!g) return;
  const items = g.descarte.slice().reverse().map(c => htmlCarta(c)).join('');
  abrirModal(`<h2>🗑️ Mazo de descarte (${g.descarte.length})</h2><p>La primera es la de arriba.</p><div class="elecciones">${items}</div>
    <div class="pie"><button class="btn" id="mOk">Cerrar</button></div>`, cerrarModal);
  $('#mOk').onclick = cerrarModal;
}

function ayudar(html) { const b = $('#ayuda'); b.innerHTML = html; b.style.animation = 'none'; b.offsetHeight; b.style.animation = ''; }

function explicarCarta(c) {
  const p = g.jug[0], C = CARTAS[c.k], miTurno = esMiTurno();
  let h = `<span class="t">${C.icono} ${C.nombre}</span><small>${TIPO_NOMBRE[C.tipo]}</small><br>`;
  if (C.tipo === 'ing') {
    h += c.k === 'llajua' ? `${C.desc} ` : `Ingrediente de <b>${nombreRecs(c.k)}</b>. `;
    if (miTurno) { const e = g.errIng(p, c); h += e ? `<br>⚠️ ${e}` : `<br>✅ Puedes bajarlo a tu receta.`; }
  } else if (C.tipo === 'util') {
    const rs = Object.values(RECETAS).filter(r => r.util === c.k).map(r => r.nombre).join(' o ');
    h += `Sirve para <b>${rs}</b>. Al bajarlo eliges cuál vas a preparar. `;
    if (miTurno) { const e = g.errUtil(p, c); h += e ? `<br>⚠️ ${e}` : `<br>✅ Puedes bajarlo ahora.`; }
  } else if (C.tipo === 'cuchillo') {
    h += C.desc;
    if (miTurno) { const e = g.errCuchillo(p, c); h += e ? `<br>⚠️ ${e}` : `<br>🏆 ¡Bájalo y ganas!`; }
  } else if (C.tipo === 'poder') {
    h += `<b>Qué hace:</b> ${C.desc}`;
    const consejo = { sal: 'Úsalo contra quien esté por terminar su receta.', sobras: 'Mira el descarte: si hay algo que te falta, ¡tómalo!',
      nueva: 'Útil para buscar otra carta sin esperar tu siguiente turno.', yapita: 'Pide el ingrediente que más te falta… ¡nadie puede mentir!',
      coima: 'Róbale a quien tenga más cartas.' }[c.k];
    h += `<br>💡 ${consejo}`;
    if (miTurno) { const e = g.f.poder ? 'Ya usaste un poder este turno.' : (!g.puedeUsarPoder(p, c) ? 'Ahora no tiene ningún objetivo válido.' : null); h += e ? `<br>⚠️ ${e}` : ''; }
  }
  ayudar(h);
}

function resumenTurno() {
  const p = g.jug[0];
  let h = `<span class="t">¡Es tu turno, ${p.nombre}!</span>`;
  if (!p.util) {
    const u = p.mano.find(c => CARTAS[c.k].tipo === 'util');
    h += u ? `Tienes ${CARTAS[u.k].icono} <b>${CARTAS[u.k].nombre}</b>: tócala y bájala para elegir tu receta.` : 'Necesitas una <b>olla</b> o un <b>sartén</b> para empezar una receta.';
  } else if (g.completa(p)) {
    h += g.errCuchillo(p, { k: 'cuchillo' }) ? '¡Receta completa! Espera tu próximo turno para el cuchillo.' :
      (p.mano.some(c => c.k === 'cuchillo') ? '🔪 ¡Tienes el cuchillo! Bájalo y <b>GANAS</b>.' : 'Tu receta está lista: consigue un <b>🔪 cuchillo</b> (prueba con Yapita o Sobras).');
  } else {
    h += `Preparas <b>${RECETAS[p.receta].nombre}</b>. Te falta: ${g.faltan(p).map(k => CARTAS[k].icono + ' ' + CARTAS[k].nombre).join(', ')}.`;
  }
  h += '<br><small>Toca una carta de tu mano para ver qué puedes hacer con ella.</small>';
  ayudar(h);
}

function esMiTurno() { return g && !g.ganador && g.actual === 0 && !!finTurno; }

const io = {
  log(t, tipo = '') { const p = document.createElement('p'); p.className = tipo; p.textContent = t; const r = $('#registro'); r.appendChild(p); r.scrollTop = r.scrollHeight; },
  update() { render(); },
  anim(t, d) { return animar(t, d); },
  pensar(p, d) { mostrarPensamiento(p, d); },
  async evento(c, p) {
    const quien = p === g.jug[0] ? '¡Alzaste' : `¡${p.nombre} alzó`;
    await new Promise(res => {
      abrirModal(`<div class="evento-show"><h2>${quien} un evento!</h2>${cartaEl(c).outerHTML}<p><b>${CARTAS[c.k].desc}</b></p>
        <div class="pie" style="justify-content:center"><button class="btn rojo" id="mOk">¡Vamos!</button></div></div>`);
      const t = setTimeout(fin, (c.k === 'fuga' ? 1700 : 3200) * Math.max(.35, fac()));
      function fin() { clearTimeout(t); cerrarModal(); res(); }
      $('#mOk').onclick = fin;
    });
  },
  async elegir(p, tipo, ops, texto) {
    if (tipo === 'moscasSlot') {
      return elegirModal('🪰 ¡Moscas!', texto, ops.map(k => ({ html: htmlCarta(p.slots[k], ''), valor: k })), false);
    }
    const t = tipo === 'descartarLimite' ? '🗑️ Mano llena' : '🪰 ¡Moscas!';
    return elegirModal(t, texto, ops.map(c => ({ html: htmlCarta(c, ''), valor: c })), false);
  },
  reaccion(g) {
    return new Promise(res => {
      const t0 = performance.now(), tiempos = {}, ids = [], dur = g.jug[0].bot ? Math.max(.4, fac()) : 1;
      abrirModal(`<div class="evento-show"><h2>🔥 ¡FUGA DE GAS!</h2><p>¡Pon la mano sobre el descarte lo más rápido que puedas!</p>
        <button class="btn rojo reaccion" id="btnMano">✋ ¡MANO AL DESCARTE!</button>
        <div class="barra-tiempo"><div style="animation-duration:${3 * dur}s"></div></div><div class="manos-lista" id="manos"></div></div>`);
      const marcar = (i, t) => { if (i in tiempos) return; tiempos[i] = t; ids.push(i); const s = document.createElement('span'); s.textContent = `✋ ${g.jug[i].nombre}`; $('#manos') && $('#manos').appendChild(s); };
      if (g.jug[0].bot) $('#btnMano').style.display = 'none';
      $('#btnMano').onclick = () => { marcar(0, performance.now() - t0); $('#btnMano').disabled = true; $('#btnMano').textContent = '✅ ¡Listo!'; };
      g.jug.filter(p => p.bot).forEach(p => { const t = (450 + Math.random() * 1900) * dur; setTimeout(() => marcar(p.i, t), t); });
      setTimeout(async () => {
        if (!(0 in tiempos)) marcar(0, 1e9);
        const orden = Object.keys(tiempos).map(Number).sort((a, b) => tiempos[a] - tiempos[b]);
        const ult = g.jug[orden[orden.length - 1]];
        $('#manos').insertAdjacentHTML('afterend', `<h3>😱 ${ult === g.jug[0] && !ult.bot ? '¡Fuiste el último!' : ult.nombre + ' fue el último'}</h3>`);
        await esperar(1500 * dur); cerrarModal(); res(orden);
      }, 3000 * dur);
    });
  },
};

async function banner(txt, ms = 1100) {
  const b = $('#banner'); b.textContent = txt; b.classList.remove('ver'); b.offsetHeight; b.classList.add('ver'); await esperar(ms);
}

function iniciarPartida(cfg = cfgActual) {
  cfgActual = APP.ultimaCfg = cfg; partida++; const id = partida;
  vel = cfg.vel || 800;

  const libres = barajar(PERSONAJES.map(p => p.id).filter(x => x !== cfg.pj));
  const pjs = cfg.espectador ? (cfg.pj ? [cfg.pj, ...libres] : libres) : [cfg.pj || libres.pop(), ...libres];
  const nombres = pjs.slice(0, cfg.n).map((x, i) => (!cfg.espectador && i === 0) ? cfg.nombre : PJ.datos(x).nombre);
  g = new Juego(nombres, io); sel = null; finTurno = null;
  g.jug.forEach((p, i) => {
    p.pj = pjs[i]; p.bot = cfg.espectador || i > 0;
    // en los dashboards: los bots pares usan el método y el resto los "rivales" elegidos
    if (p.bot) p.cerebro = cfg.origen === 'jugar' ? cfg.cerebro : ((cfg.espectador ? i : i - 1) % 2 === 0 ? cfg.metodo : cfg.rivales);
  });

  RL.registrar = !!cfg.telemetria;
  $('#btnDatos').style.display = cfg.telemetria ? '' : 'none';
  $('#drawer').classList.toggle('abierto', !!cfg.telemetria && innerWidth > 1100); $('#drawer').dataset.m = '';
  $('#btnSalir').textContent = cfg.origen === 'jugar' ? '← Salir' : `← ${INFO_METODO[cfg.origen].nombre}`;
  $('#registro').innerHTML = '';
  g.preparar();
  $('#app').classList.remove('activa'); $('#juego').classList.add('activa');
  construirMesa();
  ayudar(cfg.espectador
    ? `<span class="t">👀 Modo espectador</span>${cfg.n} bots juegan solos. Aquí verás <b>qué piensa cada uno</b>: su estado y los valores Q de cada acción posible. Toca a un personaje para lanzarle una reacción.`
    : `<span class="t">¡Bienvenido a la cocina, ${cfg.nombre}!</span>Junta <b>1 utensilio + 4 ingredientes</b> de una receta y ciérrala con el 🔪 cuchillo. Toca a un rival para lanzarle una reacción 👊💋🤚😂👏`);
  render(); pintarDrawer(); SFX.barajar();
  bucle(id);
}

async function bucle(id) {
  await esperar(900);
  while (id === partida && !g.ganador) {
    const p = g.yo;
    if (!p.bot) SFX.turno();
    await banner(p.bot ? `${p.nombre} · ${CEREBROS[p.cerebro].icono}` : '🍳 ¡Tu turno!', p.bot ? Math.min(800, vel) : 1000);
    if (id !== partida) return;
    await g.iniciarTurno();
    if (id !== partida) return;
    if (!g.ganador) {
      if (p.bot) {
        ayudar(`<span class="t">${caraMini(p)} Turno de ${p.nombre}</span>Cerebro: <b>${CEREBROS[p.cerebro].icono} ${CEREBROS[p.cerebro].nombre}</b>. Mira cómo decide…`);
        render(); await esperar(vel * .6);
        await RL.turno(g, p, () => esperar(vel * .5));
      } else {
        await new Promise(res => { finTurno = res; sel = null; render(); resumenTurno(); });
        finTurno = null;
      }
    }
    if (id !== partida) return;
    render();
    if (g.ganador) break;
    g.terminarTurno();
  }
  if (id === partida && g.ganador) victoria();
}

function construirMesa() {
  const m = $('#mesaR');
  m.querySelectorAll('.asiento, .plato').forEach(e => e.remove());
  const n = g.jug.length;
  g.jug.forEach((p, i) => {
    const ang = (90 + i * 360 / n) * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang);
    const as = document.createElement('div');
    as.className = 'asiento' + (c > 0.35 ? ' der' : ''); as.id = `seat-${i}`;
    as.style.left = (50 + 45 * c) + '%'; as.style.top = (50 + 44 * s) + '%';
    as.innerHTML = `<div class="dice" id="dice-${i}"></div>
      <div class="ava-circ" id="ava-${i}" data-i="${i}" style="--pj:${PJ.datos(p.pj).color}"><div class="pj-cara" id="pjsvg-${i}">${PJ.svg(p.pj, 'normal')}</div><span class="emo" id="emo-${i}"></span>${i ? `<div class="manoR" id="manoR-${i}"></div>` : ''}</div>
      <div class="nomb">${p.nombre}${p.bot ? '' : ' (tú)'}</div>${p.bot ? `<div class="cerebro ${CEREBROS[p.cerebro].clase}">${CEREBROS[p.cerebro].icono} ${CEREBROS[p.cerebro].corto}</div>` : ''}`;
    const pl = document.createElement('div');
    pl.className = 'plato' + (i ? '' : ' mio'); pl.id = `plato-${i}`;
    pl.style.left = (50 + (i ? 30 : 0) * c) + '%'; pl.style.top = (i ? 50 + 26 * s : 76) + '%';
    m.appendChild(pl); m.appendChild(as);
  });
  m.onclick = e => {
    if (!objetivo) { const a = e.target.closest('.ava-circ'); if (a) abrirReacciones(+a.dataset.i); return; }
    const t = e.target.closest('[data-obj]'); if (!t) return;
    const [i, k] = t.dataset.obj.split(':');
    const fin = objetivo.res; objetivo = null; $('#avisoObj').classList.remove('ver');
    render();
    fin(k ? { obj: g.jug[+i], slot: k } : { obj: g.jug[+i] });
  };
}

function htmlPlato(p) {
  const mio = p.i === 0, R = p.receta && RECETAS[p.receta], lista = g.completa(p);
  const apuntaSal = objetivo && objetivo.tipo === 'sal';
  const slot = (id, cont, clase = '', obj = '') =>
    `<div class="s ${clase} ${obj ? 'apuntable' : ''}" id="slot-${p.i}-${id}" ${obj ? `data-obj="${obj}"` : ''}>${cont}</div>`;
  let h = `<div class="rt">${R ? `${R.icono} ${R.nombre}${lista ? ' ✅' : ''}` : (mio && !p.bot ? '👩‍🍳 Tu cocina' : 'Sin receta')}</div><div class="fs">`;

  h += p.util ? (mio ? `<div class="slot-wrap" id="slot-0-util">${htmlCarta(p.util)}</div>` : slot('util', CARTAS[p.util.k].icono, 'util lleno'))
    : slot('util', mio ? '🍲<small>OLLA/SARTÉN</small>' : '<span class="fant">🍲</span>', 'util');

  const claves = R ? R.ings : ['q0', 'q1', 'q2', 'q3'];
  claves.forEach(k => {
    const c = p.slots[k], obj = c && apuntaSal ? `${p.i}:${k}` : '';
    if (c && mio) h += `<div class="slot-wrap ${obj ? 'apuntable' : ''}" id="slot-0-${k}" ${obj ? `data-obj="${obj}"` : ''}>${htmlCarta(c)}${c.k === 'llajua' ? `<div class="como">= ${CARTAS[k].nombre}</div>` : ''}</div>`;
    else if (c) h += slot(k, CARTAS[c.k].icono, 'lleno', obj);
    else if (R) h += slot(k, `<span class="fant">${CARTAS[k].icono}</span>${mio ? `<small>${CARTAS[k].nombre.toUpperCase()}</small>` : ''}`);
    else h += slot(k, mio ? '❔<small>INGREDIENTE</small>' : '<span class="fant">❔</span>');
  });
  h += slot('cuchillo', `<span class="${lista ? '' : 'fant'}">🔪</span>`, '', '');
  h += '</div>';
  if (mio && p.util && !Object.keys(p.slots).length && esMiTurno() && !objetivo) h += '<button class="btn mini sec" id="btnCambRec" style="margin-top:6px">Cambiar receta</button>';
  return h;
}

function render() {
  if (!g) return;
  const yo = g.jug[0], mi = esMiTurno();
  $('#turnoInfo').innerHTML = g.ganador ? `🏆 ¡${g.ganador.nombre} ganó!` :
    `${mi ? '🍳 Tu turno' : `${caraMini(g.yo)} Turno de ${g.yo.nombre}`}<span class="chips">` +
    (mi ? `Ingredientes ${g.f.ings}/2 · Utensilio ${g.f.util || yo.util ? '✔' : '—'} · Poder ${g.f.poder ? 'usado' : 'disponible'} · ` : '') +
    `Mano ${yo.mano.length}/${g.limite}</span>`;

  g.jug.forEach(p => {
    const as = $(`#seat-${p.i}`); if (!as) return;
    as.classList.toggle('turno', g.actual === p.i && !g.ganador);
    as.classList.toggle('lista', g.completa(p));
    const av = $(`#ava-${p.i}`);
    const apunta = objetivo && objetivo.tipo === 'coima' && p.i !== 0 && p.mano.length;
    av.classList.toggle('apuntable', !!apunta);
    if (apunta) av.dataset.obj = `${p.i}`; else delete av.dataset.obj;
    const mr = $(`#manoR-${p.i}`);
    if (mr) { const n = p.mano.length; mr.innerHTML = p.mano.map((_, j) => `<div class="carta dorso mini" style="transform:rotate(${(j - (n - 1) / 2) * 13}deg) translateY(${Math.abs(j - (n - 1) / 2) * 2}px)"></div>`).join(''); }
    const pl = $(`#plato-${p.i}`); pl.innerHTML = htmlPlato(p); pl.classList.toggle('lista', g.completa(p));
  });
  const bc = $('#btnCambRec'); if (bc) bc.onclick = () => { if (!ocupado) { ocupado = true; cambiarReceta().finally(() => { ocupado = false; render(); }); } };
  // centro
  $('#mazoN').textContent = g.mazo.length;
  const top = g.descarte[g.descarte.length - 1], dEl = $('#descarte'), nuevoTop = top ? top.id : 0;
  if (dEl.dataset.top != nuevoTop) { dEl.innerHTML = top ? htmlCarta(top, 'media') : '<div class="vacio">vacío</div>'; dEl.dataset.top = nuevoTop; }
  dEl.title = 'Ver todo el descarte';
  $('#descN').textContent = g.descarte.length;

  const m = $('#mano'); m.innerHTML = '';
  vistos = new Set([...vistos].filter(id => yo.mano.some(c => c.id === id)));
  m.classList.toggle('bloqueada', !mi);
  yo.mano.forEach(c => {
    const el = cartaEl(c); el.dataset.id = c.id; if (sel === c) el.classList.add('sel');
    if (!vistos.has(c.id)) { el.classList.add('nueva'); vistos.add(c.id); }
    el.onclick = () => { if (ocupado || yo.bot) return; sel = sel === c ? null : c; render(); if (sel) explicarCarta(c); else if (mi) resumenTurno(); };
    m.appendChild(el);
  });
  if (!yo.mano.length) m.innerHTML = '<p style="opacity:.6">No tienes cartas en la mano.</p>';
  renderAcciones();
}

function boton(txt, clase, fn, err) {
  const b = document.createElement('button'); b.className = `btn ${clase}`; b.textContent = txt;
  if (err) { b.disabled = true; b.title = err; } else b.onclick = async () => { if (ocupado) return; ocupado = true; try { await fn(); } finally { ocupado = false; render(); } };
  return b;
}

function renderAcciones() {
  const a = $('#acciones'); a.innerHTML = '';
  if (g.ganador) return;
  if (objetivo) { a.innerHTML = '<span class="razon">👆 Elige tu objetivo tocando la mesa…</span>'; return; }
  if (ocupado && esMiTurno()) { a.innerHTML = '<span class="razon">✨ …</span>'; return; }
  if (g.jug[0].bot) { a.innerHTML = `<span class="razon">👀 Modo espectador · abajo están las cartas de ${g.jug[0].nombre} (${CEREBROS[g.jug[0].cerebro].nombre})</span>`; return; }
  if (!esMiTurno()) { a.innerHTML = `<span class="razon">⏳ Esperando a ${g.yo.nombre}…</span>`; return; }
  const p = g.jug[0];
  let razon = '';
  if (sel) {
    const t = CARTAS[sel.k].tipo;
    if (t === 'ing') { const e = g.errIng(p, sel); razon = e || ''; a.appendChild(boton('⬇️ Bajar a mi receta', 'verde', accIng, e)); }
    if (t === 'util') { const e = g.errUtil(p, sel); razon = e || ''; a.appendChild(boton('⬇️ Bajar utensilio', 'verde', accUtil, e)); }
    if (t === 'cuchillo') { const e = g.errCuchillo(p, sel); razon = e || ''; a.appendChild(boton('🔪 Bajar cuchillo y ganar', 'verde', accCuchillo, e)); }
    if (t === 'poder') {
      const e = g.f.poder ? 'Ya usaste un poder este turno.' : (!g.puedeUsarPoder(p, sel) ? 'Este poder no tiene objetivo ahora.' : null);
      razon = e || ''; a.appendChild(boton(`✨ Usar ${CARTAS[sel.k].nombre}`, 'sec', accPoder, e));
    }
    a.appendChild(boton('🔁 Cambiar por el descarte', '', accCambiar, g.errCambio(p, sel)));
    a.appendChild(boton('🗑️ Descartar', 'gris', accDescartar));
  }
  a.appendChild(boton('✅ Terminar turno', 'rojo', async () => { sel = null; finTurno && finTurno(); }));
  const r = document.createElement('span'); r.className = 'razon';
  r.textContent = sel ? (razon ? '⚠️ ' + razon : '') : 'Selecciona una carta de tu mano para ver tus opciones.';
  a.appendChild(r);
}


let objetivo = null;
function elegirEnMesa(tipo, texto) {
  return new Promise(res => {
    objetivo = { tipo, res };
    const av = $('#avisoObj');
    av.innerHTML = `<span>${texto}</span><button class="btn mini gris" id="cancelObj">Cancelar</button>`;
    av.classList.add('ver');
    $('#cancelObj').onclick = e => { e.stopPropagation(); objetivo = null; av.classList.remove('ver'); res(null); render(); };
    render();
  });
}


const fac = () => Math.min(1.25, Math.max(.04, vel / 800));
function centro(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
const ava = p => $(`#ava-${p.i}`);
function elMano(p, c) {
  if (p.i === 0) return (c && $(`#mano .carta[data-id="${c.id}"]`)) || $('#mano');
  return $(`#manoR-${p.i}`) || ava(p);
}
const elSlot = (p, k) => $(`#slot-${p.i}-${k}`) || $(`#plato-${p.i}`);

async function volar(desde, hacia, html, o = {}) {
  if (!desde || !hacia || !$('#juego').classList.contains('activa')) return;
  const { dur = 560, mano = true, escala = 1, arco = 70, giro = 0, clase = '' } = o;
  const a = desde.x !== undefined ? desde : centro(desde), b = hacia.x !== undefined ? hacia : centro(hacia);
  const el = document.createElement('div'); el.className = 'volador ' + clase;
  el.innerHTML = html + (mano ? '<span class="manito">🤚</span>' : '');
  $('#capaAnim').appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight, mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - arco;
  const T = (x, y, s, r) => `translate(${x - w / 2}px,${y - h / 2}px) scale(${s}) rotate(${r}deg)`;
  const an = el.animate([
    { transform: T(a.x, a.y, escala * .7, 0), opacity: .5 },
    { transform: T(mx, my, escala * 1.12, giro / 2), opacity: 1, offset: .5 },
    { transform: T(b.x, b.y, escala, giro), opacity: 1 }],
    { duration: dur * fac(), easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
  await an.finished; el.remove();
}

function caraMini(p) { return `<span class="cara-mini">${PJ.svg(p.pj, 'feliz')}</span>`; }
function expresar(p, expr, ms = 1600) {
  const el = $(`#pjsvg-${p.i}`); if (!el) return;
  if (el.dataset.e !== expr) { el.innerHTML = PJ.svg(p.pj, expr); el.dataset.e = expr; }
  clearTimeout(el._t); el._t = setTimeout(() => { el.innerHTML = PJ.svg(p.pj, g && g.completa(p) ? 'feliz' : 'normal'); el.dataset.e = ''; }, ms * fac());
}

function hablar(p, evento, emo, expr = 'feliz', nombre = '') {
  const t = PJ.frase(p.pj, evento, nombre); if (!t) return;
  decir(p, t, emo, 2300); expresar(p, expr, 2300); SFX.voz(p.pj);
}
function decir(p, txt, emo, ms = 1800) {
  const d = $(`#dice-${p.i}`), s = $(`#seat-${p.i}`), e = $(`#emo-${p.i}`); if (!d) return;
  d.textContent = txt; d.classList.add('ver');
  s.classList.remove('habla'); void s.offsetWidth; s.classList.add('habla');
  if (emo) { e.textContent = emo; e.classList.add('ver'); }
  clearTimeout(d._t); d._t = setTimeout(() => { d.classList.remove('ver'); e.classList.remove('ver'); s.classList.remove('habla'); }, ms * fac());
}
function golpe(p) { const s = $(`#seat-${p.i}`); if (!s) return; s.classList.remove('golpe'); void s.offsetWidth; s.classList.add('golpe'); }
function particulas(el, n = 16, color = '#fff') {
  if (!el) return; const c = centro(el);
  for (let j = 0; j < n; j++) {
    const d = document.createElement('div'); d.className = 'particula'; d.style.background = color; $('#capaAnim').appendChild(d);
    const ang = Math.random() * Math.PI * 2, r = 20 + Math.random() * 40;
    d.animate([{ transform: `translate(${c.x}px,${c.y - 30}px)`, opacity: 1 }, { transform: `translate(${c.x + Math.cos(ang) * r}px,${c.y + Math.abs(Math.sin(ang)) * r}px)`, opacity: 0 }],
      { duration: 700 + Math.random() * 300, easing: 'ease-out' }).finished.then(() => d.remove());
  }
}
function textoFlota(el, txt) {
  if (!el) return; const c = centro(el), d = document.createElement('div'); d.className = 'texto-flota'; d.textContent = txt;
  $('#capaAnim').appendChild(d); const w = d.offsetWidth;
  d.animate([{ transform: `translate(${c.x - w / 2}px,${c.y - 20}px) scale(.6)`, opacity: 0 }, { transform: `translate(${c.x - w / 2}px,${c.y - 70}px) scale(1.1)`, opacity: 1, offset: .3 },
    { transform: `translate(${c.x - w / 2}px,${c.y - 110}px) scale(1)`, opacity: 0 }], { duration: 1400 * fac() }).finished.then(() => d.remove());
}
const DORSO = () => dorsoEl('chica').outerHTML;
const FRASE_PODER = { sal: ['¡Toma, exceso de sal!', '😈'], sobras: ['¡Me llevo las sobras!', '😋'], nueva: ['¡Nueva receta!', '🧐'],
  yapita: ['¡Caserita, mi YAPITA!', '🤩'], coima: ['Una coimita…', '😏'] };

async function animar(t, d) {
  if (!g || !$('#juego').classList.contains('activa')) return;
  const p = d.p, D = $('#descarte'), M = $('#mazo');
  switch (t) {
    case 'alzar': {
      if (d.desde === 'mazo') { M.classList.remove('tirar'); void M.offsetWidth; M.classList.add('tirar'); }
      const ver = d.desde === 'descarte' || p.i === 0; SFX.carta();
      await volar(d.desde === 'descarte' ? D : M, elMano(p), ver ? htmlCarta(d.c) : DORSO(), { mano: false, arco: 40 });
      break;
    }
    case 'roja':
      hablar(p, 'evento', '😱', 'sorpresa'); SFX.evento();
      await volar(M, D, htmlCarta(d.c, 'media'), { mano: false, escala: 1.7, arco: 130, giro: 360, dur: 850 });
      break;
    case 'bajar': {
      const fr = d.slot === 'util' ? [`¡Saco mi ${CARTAS[d.c.k].nombre.toLowerCase()}!`, '👩‍🍳'] : d.slot === 'cuchillo' ? ['¡Listo, terminé! 🔪', '😎']
        : [`¡Le pongo ${CARTAS[d.c.k].nombre.toLowerCase()}!`, '😋'];
      hablar(p, d.slot === 'util' ? 'utensilio' : d.slot === 'cuchillo' ? 'cuchillo' : 'ingrediente', fr[1], d.slot === 'cuchillo' ? 'risa' : 'feliz');
      if (d.slot === 'cuchillo') SFX.cuchillo();
      const el = elMano(p, d.c); if (p.i === 0 && el.classList.contains('carta')) el.classList.add('saliendo');
      await volar(el, elSlot(p, d.slot), htmlCarta(d.c), { arco: 60, giro: d.slot === 'cuchillo' ? 360 : 0, escala: d.slot === 'cuchillo' ? 1.4 : 1 });
      particulas(elSlot(p, d.slot), 10, '#f6c343'); SFX.poner();
      break;
    }
    case 'descartar':
      if (d.cartas.length > 1) { decir(p, '¡Mis cartas!', '😩'); expresar(p, 'triste'); } SFX.descartar();
      await Promise.all(d.cartas.map((c, j) => esperar(j * 110).then(() => {
        const el = elMano(p, c); if (p.i === 0 && el.classList.contains('carta')) el.classList.add('saliendo');
        return volar(el, D, htmlCarta(c), { arco: 50, giro: 25 });
      })));
      break;
    case 'cambiar':
      decir(p, 'Cambio esta…', '🔁'); SFX.carta();
      await Promise.all([volar(elMano(p, d.c), D, htmlCarta(d.c), { arco: 50 }), volar(D, elMano(p), htmlCarta(d.top), { mano: false, arco: 90 })]);
      break;
    case 'poder': {
      const f = FRASE_PODER[d.c.k], ev = { sal: 'sal', yapita: 'yapita', coima: 'coima' }[d.c.k];
      if (ev) hablar(p, ev, f[1], 'risa'); else decir(p, f[0], f[1], 2200);
      ({ sal: () => SFX.sal(), sobras: () => SFX.bolsa(), nueva: () => SFX.papel(), yapita: () => SFX.yapita(), coima: () => SFX.moneda() })[d.c.k]();
      await volar(elMano(p, d.c), D, htmlCarta(d.c, 'media'), { escala: 1.5, arco: 100, dur: 750 });
      textoFlota(D, `${CARTAS[d.c.k].icono} ${CARTAS[d.c.k].nombre}!`);
      break;
    }
    case 'sal': {
      const dest = elSlot(d.obj, d.slot);
      await volar(ava(p), dest, '🧂', { mano: false, clase: 'emoji', arco: 90, giro: -150, dur: 700 });
      const s = document.createElement('div'); s.className = 'volador emoji'; s.textContent = '🧂'; $('#capaAnim').appendChild(s);
      const c = centro(dest), w = s.offsetWidth;
      particulas(dest, 22); SFX.sal();
      await s.animate([0, 1, 2, 3, 4].map(j => ({ transform: `translate(${c.x - w / 2 + (j % 2 ? 8 : -8)}px,${c.y - 50}px) rotate(${j % 2 ? -170 : -130}deg)` })), { duration: 600 * fac() }).finished;
      s.remove();
      hablar(d.obj, 'victima_sal', '😱', 'enojado', p.nombre); golpe(d.obj);
      if (d.obj.bot && Math.random() < .45) setTimeout(() => lanzarReaccion(d.obj.i, p.i, 'golpe'), 900 * fac());
      await esperar(350 * fac());
      break;
    }
    case 'quitarPlato':
      await volar(elSlot(p, d.slot), D, htmlCarta(d.c), { arco: 60, giro: -30 });
      break;
    case 'dar':
      decir(d.de, d.cartas.length > 1 ? 'Ya, toma todas…' : 'Toma pues…', '😒');
      await Promise.all(d.cartas.map((c, j) => esperar(j * 130).then(() => volar(elMano(d.de, c), elMano(d.a), d.visible ? htmlCarta(c) : DORSO(), { arco: 80 }))));
      decir(d.a, '¡Gracias!', '😄');
      break;
    case 'coima':
      await volar(ava(p), ava(d.obj), '💸', { mano: false, clase: 'emoji', arco: 70, dur: 650 });
      SFX.moneda(); hablar(d.obj, 'victima_coima', '🤑', 'sorpresa', p.nombre);
      break;
    case 'moscas': {
      const dest = elSlot(p, d.slot), c = centro(dest); SFX.moscas();
      await volar(D, { x: c.x + 60, y: c.y - 60 }, '🪰', { mano: false, clase: 'emoji', arco: 40, dur: 450 });
      await volar({ x: c.x + 60, y: c.y - 60 }, { x: c.x - 40, y: c.y - 20 }, '🪰', { mano: false, clase: 'emoji', arco: 30, dur: 300 });
      await volar({ x: c.x - 40, y: c.y - 20 }, dest, '🪰', { mano: false, clase: 'emoji', arco: 20, dur: 300 });
      decir(p, '¡Fuera moscas!', '🤢'); expresar(p, 'enojado');
      break;
    }
    case 'rata':
      SFX.rata();
      await volar({ x: -40, y: centro(ava(p)).y }, ava(p), '🐀', { mano: false, clase: 'emoji', arco: 20, dur: 800 });
      decir(p, '¡Una rata! ¡Todo a la basura!', '😱'); golpe(p); expresar(p, 'sorpresa');
      break;
    case 'repartir':
      await Promise.all(Array.from({ length: d.n }, (_, j) => esperar(j * 100).then(() => volar(M, elMano(p), DORSO(), { mano: false, arco: 40 }))));
      break;
    case 'mezclar':
      M.classList.add('mezcla'); SFX.barajar();
      await Promise.all(Array.from({ length: 6 }, (_, j) => esperar(j * 90).then(() => volar(D, M, DORSO(), { mano: false, arco: 50, giro: 180 }))));
      M.classList.remove('mezcla');
      break;
    case 'pasar':
      g.jug.forEach(x => decir(x, '¡Ahí va!', '🔄', 1200)); SFX.hielo();
      await Promise.all(g.jug.filter(x => x.mano.length).map(x => volar(elMano(x), elMano(g.jug[(x.i + 1) % g.jug.length]), DORSO(), { arco: 60, dur: 800 })));
      break;
  }
}

function trasAccion(err, ok) {
  if (err) { ayudar(`<span class="t">⚠️ No se puede</span>${err}`); return; }
  sel = null; render();
  if (ok) ayudar(ok);
  if (g.ganador && finTurno) finTurno();
}

function opcionReceta(r) {
  const R = RECETAS[r], mano = g.jug[0].mano.map(c => c.k);
  return `<div class="receta-opc"><div style="font-size:40px">${R.icono}</div><h4>${R.nombre}</h4>
    <div class="ings">${R.ings.map(k => `<span class="ing ${mano.includes(k) ? 'tengo' : ''}" title="${CARTAS[k].nombre}">${CARTAS[k].icono}</span>`).join('')}</div>
    <small>${R.desc}</small><br><small>✓ = ya lo tienes en la mano</small></div>`;
}

async function accUtil() {
  const c = sel, rs = Object.keys(RECETAS).filter(r => RECETAS[r].util === c.k);
  ayudar(`<span class="t">¿Qué quieres preparar?</span>Con ${CARTAS[c.k].icono} ${CARTAS[c.k].nombre} puedes hacer <b>${rs.map(r => RECETAS[r].nombre).join('</b> o <b>')}</b>. Elige la que mejor encaje con tus cartas.`);
  const r = await elegirModal(`${CARTAS[c.k].icono} ¿Qué receta vas a preparar?`, 'Los ingredientes marcados con ✓ ya los tienes en tu mano.', rs.map(r => ({ html: opcionReceta(r), valor: r })));
  if (!r) return;
  const R = RECETAS[r];
  trasAccion(await g.bajarUtil(g.jug[0], c, r), `<span class="t">${R.icono} ¡A preparar ${R.nombre}!</span>Ahora baja sus ingredientes (hasta 2 por turno): ${R.ings.map(k => CARTAS[k].icono + ' ' + CARTAS[k].nombre).join(', ')}.`);
}

async function cambiarReceta() {
  const p = g.jug[0], rs = Object.keys(RECETAS).filter(r => RECETAS[r].util === p.util.k);
  const r = await elegirModal('Cambiar receta', 'Como aún no bajaste ingredientes, puedes cambiar de receta (el utensilio se queda).', rs.map(r => ({ html: opcionReceta(r), valor: r })));
  if (r) trasAccion(g.cambiarReceta(p, r), `Ahora preparas <b>${RECETAS[r].nombre}</b>.`);
}

async function accIng() {
  const p = g.jug[0], c = sel; let slot = null;
  if (c.k === 'llajua' && g.faltan(p).length > 1) {
    slot = await elegirModal('🌶️ ¿Qué ingrediente reemplaza la llajua?', 'La llajua es comodín: elige qué ingrediente de tu receta va a contar.',
      g.faltan(p).map(k => ({ html: htmlCarta(k, ''), valor: k })));
    if (!slot) return;
  }
  const err = await g.bajarIng(p, c, slot);
  trasAccion(err, g.completa(p) ? `<span class="t">🎉 ¡Receta completa!</span>En tu <b>próximo turno</b> baja el 🔪 cuchillo para ganar. ¡Cuidado con el Exceso de sal de los rivales!`
    : `<span class="t">✅ Bajaste ${CARTAS[c.k].nombre}</span>Te faltan: ${g.faltan(p).map(k => CARTAS[k].nombre).join(', ')}. ${g.f.ings >= 2 ? 'Ya bajaste tus 2 ingredientes de este turno.' : 'Puedes bajar 1 más este turno.'}`);
}

async function accCuchillo() { trasAccion(await g.bajarCuchillo(g.jug[0], sel)); }

async function accCambiar() {
  const top = g.descarte[g.descarte.length - 1], c = sel;
  trasAccion(await g.cambiar(g.jug[0], c), `<span class="t">🔁 Intercambio</span>Dejaste ${CARTAS[c.k].nombre} y tomaste ${CARTAS[top.k].icono} <b>${CARTAS[top.k].nombre}</b>.`);
}
async function accDescartar() { const c = sel; trasAccion(await g.descartar(g.jug[0], c), `Descartaste ${CARTAS[c.k].nombre}.`); }

async function accPoder() {
  const p = g.jug[0], c = sel, k = c.k; let d = null;
  const otros = g.jug.filter(x => x !== p);
  if (k === 'sal') {
    ayudar(`<span class="t">🧂 Exceso de sal</span>Toca en la mesa el <b>ingrediente puesto</b> que quieres arruinar (brillan en azul). Puedes elegir el plato de cualquier jugador.`);
    d = await elegirEnMesa('sal', '🧂 Toca el ingrediente que quieres arruinar');
  } else if (k === 'sobras') {
    d = await elegirModal('🥡 Sobras', 'Elige la carta del descarte que quieres llevarte a la mano.', g.opcionesSobras().slice().reverse().map(x => ({ html: htmlCarta(x, ''), valor: x })));
    if (d) d = { carta: d };
  } else if (k === 'nueva') {
    const ops = g.opcionesNueva(), dd = g.descarte;
    const info = {
      descarteArriba: ['⬆️🗑️', 'Arriba del descarte', dd[dd.length - 1] && CARTAS[dd[dd.length - 1].k].nombre],
      descarteAbajo: ['⬇️🗑️', 'Abajo del descarte', dd[0] && CARTAS[dd[0].k].nombre],
      mazoArriba: ['⬆️🂠', 'Arriba del mazo', 'carta oculta'], mazoAbajo: ['⬇️🂠', 'Abajo del mazo', 'carta oculta'] };
    d = await elegirModal('📜 Nueva receta', '¿De dónde quieres alzar? (Si sale una carta roja del mazo, se activa).',
      Object.keys(info).map(o => ({ html: `<div class="opc"><span class="big">${info[o][0]}</span>${info[o][1]}<small>${info[o][2] || '—'}</small></div>`, valor: o, no: !ops.includes(o) })));
    if (d) d = { origen: d };
  } else if (k === 'yapita') {
    const falta = p.util ? g.faltan(p) : [];
    const ks = Object.keys(CARTAS).filter(x => CARTAS[x].tipo !== 'evento').sort((a, b) => falta.includes(b) - falta.includes(a));
    d = await elegirModal('🎁 ¡Exige tu Yapita!', `Nombra una carta: todos los que la tengan te la dan. ${falta.length ? 'Primero aparecen las que te faltan.' : ''}`,
      ks.map(x => ({ html: htmlCarta(x), valor: x })));
    if (d) d = { k: d };
  } else if (k === 'coima') {
    ayudar(`<span class="t">💸 Coima</span>Toca en la mesa al <b>jugador</b> al que le quieres robar una carta al azar.`);
    d = await elegirEnMesa('coima', '💸 Toca al jugador al que le robas una carta');
  }
  if (!d) return;
  const err = await g.jugarPoder(p, c, d);
  const msg = { sal: `🧂 Le quitaste un ingrediente a <b>${d.obj && d.obj.nombre}</b>.`, sobras: '🥡 Tomaste la carta del descarte. Puedes usarla este mismo turno.',
    nueva: '📜 Alzaste una carta nueva.', yapita: '🎁 ¡Yapita cobrada! Revisa tu mano.', coima: '💸 Robaste una carta. Revisa tu mano.' }[k];
  trasAccion(err, `<span class="t">✨ ${CARTAS[k].nombre}</span>${msg}`);
}
function anotarResultado() {
  g.jug.forEach(p => {
    const c = p.bot ? p.cerebro : 'humano';
    marcador[c] = marcador[c] || { partidas: 0, victorias: 0 };
    marcador[c].partidas++; if (p === g.ganador) marcador[c].victorias++;
  });
}
function tablaMarcador() {
  const filas = Object.keys(marcador).map(c => {
    const m = marcador[c], n = c === 'humano' ? '🙋 Tú' : `${CEREBROS[c].icono} ${CEREBROS[c].nombre}`;
    return `<tr><td>${n}</td><td>${m.partidas}</td><td>${m.victorias}</td><td><b>${(100 * m.victorias / m.partidas).toFixed(0)}%</b></td></tr>`;
  }).join('');
  return filas ? `<table class="tabla-ia"><tr><th>Jugador</th><th>Partidas</th><th>Ganadas</th><th>% victorias</th></tr>${filas}</table>` : '<p>Aún no se jugaron partidas en esta sesión.</p>';
}

function victoria() {
  const id0 = partida;
  const w = g.ganador, yo = w === g.jug[0] && !w.bot, R = RECETAS[w.receta];
  RL.finPartida(g);
  anotarResultado();
  hablar(w, 'ganar', '🏆', 'risa');
  g.jug.filter(p => p !== w).forEach((p, j) => setTimeout(() => {
    expresar(p, 'triste', 2500);
    if (p.bot && Math.random() < .6) lanzarReaccion(p.i, w.i, Math.random() < .6 ? 'aplauso' : 'risa');
  }, 400 + j * 350));
  (yo || g.jug[0].bot ? SFX.ganar() : SFX.perder());
  render(); confeti();
  const quien = w.bot ? `${caraMini(w)} ${w.nombre} ganó <small>(${CEREBROS[w.cerebro].icono} ${CEREBROS[w.cerebro].nombre})</small>` : '🏆 ¡GANASTE!';
  setTimeout(() => { if (id0 === partida && cfgActual.telemetria && cfgActual.autoSeguir) { cerrarModal(); iniciarPartida(); } }, 3500);
  abrirModal(`<div class="evento-show"><h2>${quien}</h2>
    <p>${yo ? 'Eres el mejor cocinero de la mesa.' : (g.jug[0].bot ? 'Así termina esta partida de bots.' : 'Esta vez te ganaron la receta…')}</p>
    <div class="elecciones">${htmlCarta(w.util)}${R.ings.map(k => htmlCarta(w.slots[k])).join('')}${htmlCarta('cuchillo')}</div>
    <h3>${R.icono} ${R.nombre}</h3>
    <h3>📊 Marcador de esta sesión</h3>${tablaMarcador()}
    <div class="pie" style="justify-content:center"><button class="btn verde" id="mOtra">🔁 Otra partida</button><button class="btn sec" id="mMenu">${cfgActual.origen === 'jugar' ? '🏠 Salir' : '📊 Ver el dashboard'}</button></div></div>`);
  $('#mOtra').onclick = () => { cerrarModal(); iniciarPartida(); };
  $('#mMenu').onclick = volverMenu;
}

function confeti() {
  const cv = $('#confeti'), x = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#e63946', '#f6c343', '#2a9d8f', '#8338ec', '#fb8500', '#06d6a0'];
  const ps = Array.from({ length: 180 }, () => ({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height, v: 2 + Math.random() * 4, r: Math.random() * 6, s: 6 + Math.random() * 8, c: cols[Math.floor(Math.random() * 6)] }));
  const t0 = performance.now();
  (function paso(t) {
    x.clearRect(0, 0, cv.width, cv.height);
    ps.forEach(p => { p.y += p.v; p.r += .1; x.save(); x.translate(p.x + Math.sin(p.r) * 20, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (t - t0 < 4500) requestAnimationFrame(paso); else x.clearRect(0, 0, cv.width, cv.height);
  })(t0);
}

function textoCaracteristica(i, v) {
  if (i === 0) return v === 5 ? 'sin utensilio' : v === 6 ? 'sin utensilio (tiene uno)' : `${v} ingrediente(s)`;
  if (i === 9) return v === 4 ? '¡receta lista!' : `${v} ingrediente(s)`;
  if (i === 1 || i === 8) return `${v}`;
  return v ? 'sí' : 'no';
}

function mostrarPensamiento(p, d) {
  if (!p.bot) return;
  const C = CEREBROS[p.cerebro];
  const chips = d.est.map((v, i) => `<span class="chip-rl ${v ? 'on' : ''}">${CARACT_TEXTO[i]}: <b>${textoCaracteristica(i, v)}</b></span>`).join('');
  let opciones;
  if (d.q) {
    const orden = d.leg.slice().sort((a, b) => d.q[b] - d.q[a]).slice(0, 5);
    const max = Math.max(...orden.map(a => Math.abs(d.q[a])), 1);
    opciones = orden.map(a => `<div class="fila-q ${a === d.a ? 'elegida' : ''}"><span>${a === d.a ? '👉 ' : ''}${ACCION_TEXTO[a]}</span>
      <i style="width:${Math.max(4, 70 * Math.abs(d.q[a]) / max)}px" class="${d.q[a] < 0 ? 'neg' : ''}"></i><b>${d.q[a].toFixed(1)}</b></div>`).join('');
  } else {
    opciones = `<div class="fila-q elegida"><span>👉 ${ACCION_TEXTO[d.a]}</span><b>${d.fuente}</b></div>`;
  }
  ayudar(`<span class="t">${caraMini(p)} ${p.nombre} piensa…</span><small>${C.icono} ${C.nombre} · decide por: <b>${d.fuente}</b></small>
    <div class="estado-rl">${chips}</div><div class="lista-q">${opciones}</div>`);
}

function mostrarIA() {
  const M = MODELOS.q || MODELOS.sarsa, h = M ? M.hiperparametros : null;
  const comp = M && M.comparacion ? `<table class="tabla-ia"><tr>${Object.keys(M.comparacion[0]).map(k => `<th>${k}</th>`).join('')}</tr>
      ${M.comparacion.map(f => `<tr>${Object.values(f).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>
      <p><small>% de partidas ganadas contra bots de reglas fijas, 2000 partidas por celda, sin explorar (ε = 0). Reparto justo: 50% / 25% / 16,7%.</small></p>`
    : '<p>⚠️ Todavía no hay modelos entrenados. Ejecuta el notebook <code>ia/entrenamiento_yapita.ipynb</code>.</p>';
  const descEstado = [
    ['faltan', '0–4 ingredientes; 5 = sin utensilio; 6 = sin utensilio pero tiene uno en mano'],
    ['utiles_en_mano', 'Ingredientes distintos que le sirven (0, 1, 2 o más)'],
    ['tiene_llajua / tiene_cuchillo', 'Sí o no'], ['tiene_sal / tiene_yapita / otro poder', 'Sí o no (otro = sobras, coima o nueva receta)'],
    ['poder_usado', 'Si ya jugó su poder este turno'], ['ings_bajados_turno', '0, 1 o 2 (máximo por turno)'],
    ['rival_max', 'Avance del rival más peligroso: 0–3 ingredientes, 4 = receta lista'],
    ['mano_llena', 'Si llegó al límite de cartas'], ['descarte_util', 'Si la carta de arriba del descarte le sirve'],
  ];
  const sec = {
    '🎯 La idea': `<p>Los bots aprenden con <b>aprendizaje por refuerzo</b>: nadie les dice cómo jugar. Juegan miles de partidas, reciben <b>recompensas</b> (+) y <b>castigos</b> (−) y guardan en una <b>tabla Q</b> cuánto conviene cada acción en cada situación.</p>
      <p>Al principio eligen casi al azar (exploración, ε = 1). Con el tiempo ε baja y usan lo aprendido (explotación). Esto es la estrategia <b>épsilon-greedy</b>.</p>
      <p>El entrenamiento se hace en Python (<code>ia/entrenamiento_yapita.ipynb</code>) y el juego carga la tabla aprendida.</p>`,
    '🗺️ Yapita como MDP': `<p>El juego se modela como un <b>Proceso de Decisión de Markov</b> (S, A, R, γ):</p>
      <h3>S · Estado: 12 datos que ve el bot</h3><table class="tabla-ia">${descEstado.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</table>
      <h3>A · 12 acciones</h3><p>${ACCION_TEXTO.join(' · ')}</p><p><small>Solo se eligen entre las acciones permitidas en ese momento.</small></p>
      <h3>R · Recompensas</h3><table class="tabla-ia"><tr><td>Ganar la partida</td><td>+100</td></tr><tr><td>Otro jugador gana</td><td>−50</td></tr>
      <tr><td>Bajar el utensilio</td><td>+3</td></tr><tr><td>Bajar un ingrediente</td><td>+5</td></tr><tr><td>Completar la receta</td><td>+10</td></tr>
      <tr><td>Le quitan un ingrediente (sal, moscas)</td><td>−5</td></tr><tr><td>Cada turno que pasa</td><td>−0,5</td></tr></table>
      <h3>γ · Factor de descuento</h3><p>γ = ${h ? h.gamma : 0.95}: una recompensa futura vale un poco menos que una inmediata.</p>`,
    '🧠 Q-Learning': `<p>Aprende el valor de la <b>mejor</b> acción siguiente, aunque esté explorando (<b>off-policy</b>):</p>
      <p class="formula">Q(s,a) ← Q(s,a) + α · [ r + γ · max<sub>a'</sub> Q(s',a') − Q(s,a) ]</p>
      <p>Es la ecuación de Bellman aplicada paso a paso con diferencias temporales: compara lo que esperaba (Q) con lo que obtuvo (r + valor del siguiente estado) y corrige.</p>
      ${h ? `<table class="tabla-ia"><tr><th>Episodios</th><th>α</th><th>γ</th><th>ε inicial → mínimo</th><th>decaimiento</th></tr>
        <tr><td>${h.episodios.toLocaleString('es')}</td><td>${h.alpha}</td><td>${h.gamma}</td><td>${h.epsilon_max ?? 1} → ${h.epsilon_min}</td><td>${h.decay_rate}</td></tr></table>` : ''}`,
    '🧬 SARSA': `<p>Igual que Q-Learning, pero aprende de la acción que <b>de verdad</b> va a tomar (<b>on-policy</b>): Estado, Acción, Recompensa, Estado', Acción'.</p>
      <p class="formula">Q(s,a) ← Q(s,a) + α · [ r + γ · Q(s',a') − Q(s,a) ]</p>
      <p>Por eso es más <b>prudente</b>: tiene en cuenta que a veces explorará y cometerá errores. Q-Learning es más <b>agresivo</b> y apunta a la jugada óptima.</p>`,
    '📊 Resultados': `<h3>Entrenamiento (notebook)</h3>${comp}<h3>Esta sesión en el juego</h3>${tablaMarcador()}
      <p><small>Tip: en la pestaña 🧠 Q-Learning o 🧬 SARSA pulsa <b>▶ Ver partida en vivo</b> y mira cómo se mueven las gráficas.</small></p>`,
    '🔧 Entrenar': `<ol><li>Abre <code>ia/entrenamiento_yapita.ipynb</code> en VS Code.</li><li>Ejecuta los bloques 1 al 10 en orden.</li>
      <li>El bloque 10 crea <code>ia/modelos/qlearning.js</code> y <code>sarsa.js</code>.</li><li>Recarga esta página: los bots ya usan lo nuevo.</li></ol>
      <p>Para experimentar, cambia en el bloque 5 los hiperparámetros (episodios, α, γ, ε) y vuelve a entrenar.</p>`,
  };
  const claves = Object.keys(sec);
  const pintar = i => {
    abrirModal(`<h2>🧠 ¿Cómo aprenden los bots?</h2><div class="tabs">${claves.map((c, j) => `<button data-i="${j}" class="${i === j ? 'sel' : ''}">${c}</button>`).join('')}</div>
      <div>${sec[claves[i]]}</div><div class="pie"><button class="btn" id="mOk">Cerrar</button></div>`, cerrarModal);
    $('#modalCaja .tabs').onclick = e => { const b = e.target.closest('button'); if (b) pintar(+b.dataset.i); };
    $('#mOk').onclick = cerrarModal;
  };
  pintar(0);
}

const REACCIONES = {
  golpe: { emo: '👊', nombre: 'Puñete', expr: 'enojado', ev: 'golpe', estela: '#e63946', son: 'golpe', resp: '😵' },
  beso: { emo: '💋', nombre: 'Beso', expr: 'sorpresa', ev: 'beso', estela: '#ff6fa3', son: 'beso', resp: '😳' },
  palmadita: { emo: '🤚', nombre: 'Palmadita', expr: 'feliz', ev: 'palmadita', estela: '#f6c343', son: 'palmadita', resp: '🥹' },
  risa: { emo: '😂', nombre: 'Risa', expr: 'risa', ev: 'risa', estela: '#f6a609', son: 'risa', resp: '🙄' },
  aplauso: { emo: '👏', nombre: 'Aplauso', expr: 'feliz', ev: 'aplauso', estela: '#2a9d8f', son: 'aplauso', resp: '😎' },
};
let objReaccion = null, enfriar = 0;
function abrirReacciones(i) {
  if (!g || (!g.jug[0].bot && i === 0)) return;
  objReaccion = i; const bar = $('#reacciones'), a = ava(g.jug[i]), c = centro(a);
  bar.style.left = Math.min(innerWidth - 230, Math.max(10, c.x - 110)) + 'px'; bar.style.top = Math.max(60, c.y - 80) + 'px';
  bar.classList.add('ver'); SFX.click();
  clearTimeout(bar._t); bar._t = setTimeout(() => bar.classList.remove('ver'), 3500);
}
function elegirReaccion(tipo) {
  $('#reacciones').classList.remove('ver');
  if (objReaccion == null || performance.now() < enfriar) return;
  enfriar = performance.now() + 1200;
  lanzarReaccion(g.jug[0].bot ? null : 0, objReaccion, tipo);
}

async function lanzarReaccion(deI, aI, tipo) {
  if (!g || !$('#juego').classList.contains('activa')) return;
  const R = REACCIONES[tipo], dest = ava(g.jug[aI]); if (!dest) return;
  const a = deI == null ? { x: innerWidth / 2, y: innerHeight - 40 } : centro(ava(g.jug[deI])), b = centro(dest);
  if (deI != null) expresar(g.jug[deI], tipo === 'golpe' ? 'enojado' : 'risa', 1200);
  const dur = 620, mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 90;
  const capa = $('#capaAnim'), piezas = [];
  for (let k = 4; k >= 0; k--) {
    const el = document.createElement('div'); el.className = 'volador emoji reac' + (k ? ' estela' : '');
    el.textContent = k ? '' : R.emo; if (k) { el.style.background = R.estela; el.style.opacity = .5 - k * .08; el.style.setProperty('--s', 1 - k * .15); }
    capa.appendChild(el); piezas.push([el, k]);
  }
  await Promise.all(piezas.map(([el, k]) => {
    const w = el.offsetWidth, h = el.offsetHeight, T = (x, y, s, r) => `translate(${x - w / 2}px,${y - h / 2}px) scale(${s}) rotate(${r}deg)`;
    return el.animate([{ transform: T(a.x, a.y, .5, -20) }, { transform: T(mx, my, 1.3, 10), offset: .5 }, { transform: T(b.x, b.y, 1, tipo === 'golpe' ? 30 : 0) }],
      { duration: dur, delay: k * 35, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished.then(() => el.remove());
  }));
  SFX[R.son]();
  const p = g.jug[aI];
  if (tipo === 'golpe') golpe(p);
  particulas(dest, tipo === 'aplauso' ? 18 : 12, R.estela);
  textoFlota(dest, R.emo);
  expresar(p, R.expr, 1800);
  if (p.bot) setTimeout(() => hablar(p, R.ev, R.resp, R.expr, deI == null ? 'público' : g.jug[deI].nombre), 250);
}

initJuego();
initApp();
