
const ACCIONES_RL = ['bajar_utensilio', 'bajar_ingrediente', 'bajar_llajua', 'bajar_cuchillo',
  'usar_sal', 'usar_yapita', 'usar_sobras', 'usar_coima', 'usar_nueva_receta',
  'cambiar_descarte', 'descartar', 'terminar_turno'];
const ACCION_TEXTO = ['Bajar utensilio', 'Bajar ingrediente', 'Bajar llajua', 'Bajar cuchillo',
  'Exceso de sal', 'Yapita', 'Sobras', 'Coima', 'Nueva receta', 'Cambiar con descarte', 'Descartar', 'Terminar turno'];
const CARACT_TEXTO = ['Le faltan', 'Útiles en mano', 'Llajua', 'Cuchillo', 'Sal', 'Yapita', 'Otro poder',
  'Poder usado', 'Ingred. este turno', 'Rival más avanzado', 'Mano llena', 'Descarte útil'];
const TERMINAR_RL = 11;

const CEREBROS = {
  q:          { nombre: 'Q-Learning', corto: 'Q-Learning', icono: '🧠', clase: 'c-q' },
  sarsa:      { nombre: 'SARSA', corto: 'SARSA', icono: '🧬', clase: 'c-sarsa' },
  heuristico: { nombre: 'Heurístico (reglas fijas)', corto: 'Reglas', icono: '⚙️', clase: 'c-heur' },
  aleatorio:  { nombre: 'Aleatorio', corto: 'Azar', icono: '🎲', clase: 'c-azar' },
};
const MODELOS = { q: window.MODELO_QLEARNING || null, sarsa: window.MODELO_SARSA || null };
const nuevaTele = () => ({ decisiones: 0, acciones: Array(12).fill(0), qElegida: [], td: [], partidas: 0, victorias: 0,
  recompensas: [], winrate: [], estados: [], nuevos: 0, actualizaciones: 0, ultimo: null });

const RL = {

  aprender: { q: true, sarsa: true },     
  alpha: 0.1, gamma: 0.95, epsilon: 0.05,
  registrar: false,                       
  tele: { q: nuevaTele(), sarsa: nuevaTele() },
  alCambiar: null,                         
  progreso(g, p) { return (p.util ? 3 : 0) + 5 * Object.keys(p.slots).length + (g.completa(p) ? 10 : 0); },
  reiniciarTele(c) { this.tele[c] = nuevaTele(); this.guardarTele(); },
  guardarTele() { try { localStorage.setItem('yapita_tele', JSON.stringify(this.tele)); } catch (e) {} },
  cargarTele() { try { const t = JSON.parse(localStorage.getItem('yapita_tele')); if (t && t.q && t.sarsa) this.tele = t; } catch (e) {} },
  _empujar(arr, v, max = 300) { arr.push(v); if (arr.length > max) arr.shift(); },

  aprenderPaso(g, p, d) {
    const c = p.cerebro; if (c !== 'q' && c !== 'sarsa') return;
    const prog = this.progreso(g, p), T = this.tele[c];
    if (p._rl) {
      const pr = p._rl, r = prog - pr.prog + (pr.a === TERMINAR_RL ? -0.5 : 0);
      p._ret = (p._ret || 0) + r;
      if ((this.aprender[c] && this.registrar) && MODELOS[c]) {
        const Q = MODELOS[c].q, qs = Q[pr.clave], qn = Q[d.clave];
        if (qs) {
          const sig = !qn ? 0 : (c === 'q' ? Math.max(...d.leg.map(a => qn[a])) : qn[d.a]);
          const delta = r + this.gamma * sig - qs[pr.a];
          qs[pr.a] += this.alpha * delta;
          if (this.registrar) { this._empujar(T.td, Math.abs(delta)); T.actualizaciones++; }
        }
      }
    }
    p._rl = { clave: d.clave, a: d.a, prog };
    if (this.registrar) {
      T.decisiones++; T.acciones[d.a]++;
      if (d.q) this._empujar(T.qElegida, d.q[d.a]);
      T.ultimo = { nombre: p.nombre, pj: p.pj, d: { a: d.a, leg: d.leg, est: d.est, q: d.q ? d.q.slice() : null, fuente: d.fuente } };
      if (this.alCambiar) this.alCambiar(c);
    }
  },
  finPartida(g) {
    const usados = new Set();
    g.jug.forEach(p => {
      const c = p.cerebro; if (!p.bot || (c !== 'q' && c !== 'sarsa')) return;
      usados.add(c);
      if (p._rl) {
        const pr = p._rl, r = this.progreso(g, p) - pr.prog + (pr.a === TERMINAR_RL ? -0.5 : 0) + (g.ganador === p ? 100 : -50);
        p._ret = (p._ret || 0) + r;
        if ((this.aprender[c] && this.registrar) && MODELOS[c]) {
          const qs = MODELOS[c].q[pr.clave];
          if (qs) { const delta = r - qs[pr.a]; qs[pr.a] += this.alpha * delta; if (this.registrar) this._empujar(this.tele[c].td, Math.abs(delta)); }
        }
      }
    });
    if (this.registrar) usados.forEach(c => {
      const T = this.tele[c], mios = g.jug.filter(p => p.bot && p.cerebro === c);
      T.partidas += mios.length; T.victorias += mios.filter(p => p === g.ganador).length;
      this._empujar(T.recompensas, mios.reduce((a, p) => a + (p._ret || 0), 0) / mios.length, 200);
      this._empujar(T.winrate, 100 * T.victorias / T.partidas, 200);
      this._empujar(T.estados, MODELOS[c] ? Object.keys(MODELOS[c].q).length : 0, 200);
      if (this.alCambiar) this.alCambiar(c);
    });
    g.jug.forEach(p => { delete p._rl; delete p._ret; });
    this.guardarTele();
  },

  objetivo(g, p) {
    if (p.receta) return p.receta;
    const mano = p.mano.map(c => c.k);
    let mejor = null, pts = -1;
    for (const r in RECETAS) {
      const R = RECETAS[r];
      const s = new Set(mano.filter(x => R.ings.includes(x))).size + 0.6 * mano.filter(x => x === 'llajua').length + (mano.includes(R.util) ? 1.5 : 0);
      if (s > pts) { pts = s; mejor = r; }
    }
    return mejor;
  },
  valor(g, p, c) {
    const k = c.k, R = RECETAS[this.objetivo(g, p)], t = CARTAS[k].tipo;
    const enMano = p.mano.filter(x => x.k === k).length;
    if (k === 'llajua') return g.completa(p) ? 1 : 8;
    if (t === 'ing') { if (R.ings.includes(k) && !p.slots[k]) return enMano > 1 ? 4 : 10; return p.receta ? 0 : 2; }
    if (t === 'util') return (!p.util && k === R.util) ? (enMano > 1 ? 3 : 9) : 0.5;
    if (t === 'cuchillo') return enMano > 1 ? 2 : 7;
    return { sal: 6, yapita: 6, coima: 5, sobras: 5, nueva: 4 }[k] || 3;
  },
  peor(g, p, cartas) { return cartas.reduce((a, b) => (this.valor(g, p, b) < this.valor(g, p, a) ? b : a)); },
  rivales(g, p) { return barajar(g.jug.filter(x => x !== p)); },
  bloqueada(g, ctx, c) { return g.f.usados.has(c.id) || ctx.usados.has(c.id); },
  tiene(p, k) { return p.mano.find(c => c.k === k); },
  opcionesSobras(g, ctx) { return g.descarte.filter(c => !g.esRoja(c) && !this.bloqueada(g, ctx, c)); },


  estado(g, p, ctx) {
    const mano = p.mano.map(c => c.k);
    const faltan = p.util ? g.faltan(p).length : (mano.some(m => m === 'olla' || m === 'sarten') ? 6 : 5);
    const necesito = p.util ? g.faltan(p) : RECETAS[this.objetivo(g, p)].ings;
    const utiles = Math.min(2, new Set(mano.filter(m => necesito.includes(m))).size);
    const rivalMax = Math.max(...g.jug.filter(x => x !== p).map(x => g.completa(x) ? 4 : Math.min(3, Object.keys(x.slots).length)));
    const top = g.descarte[g.descarte.length - 1];
    const topUtil = top && !g.esRoja(top) && !this.bloqueada(g, ctx, top) && this.valor(g, p, top) >= 7 ? 1 : 0;
    return [faltan, utiles, +mano.includes('llajua'), +mano.includes('cuchillo'), +mano.includes('sal'), +mano.includes('yapita'),
      +mano.some(m => ['sobras', 'coima', 'nueva'].includes(m)), +g.f.poder, g.f.ings, rivalMax, +(p.mano.length >= g.limite), topUtil];
  },


  legales(g, p, ctx) {
    const L = [], mano = p.mano.map(c => c.k), f = g.f, faltan = g.faltan(p);
    const top = g.descarte[g.descarte.length - 1];
    const rivales = g.jug.filter(x => x !== p);
    if (!p.util && !f.util && mano.some(m => m === 'olla' || m === 'sarten')) L.push(0);
    if (p.util && f.ings < 2 && mano.some(m => faltan.includes(m))) L.push(1);
    if (p.util && f.ings < 2 && faltan.length && mano.includes('llajua')) L.push(2);
    if (mano.includes('cuchillo') && !g.errCuchillo(p, { k: 'cuchillo' })) L.push(3);
    if (!f.poder) {
      if (mano.includes('sal') && rivales.some(x => Object.keys(x.slots).length)) L.push(4);
      if (mano.includes('yapita')) L.push(5);
      if (mano.includes('sobras') && this.opcionesSobras(g, ctx).length) L.push(6);
      if (mano.includes('coima') && rivales.some(x => x.mano.length)) L.push(7);
      if (mano.includes('nueva') && (g.mazo.length || g.descarte.length > 1)) L.push(8);
    }
    if (p.mano.length && top && !g.esRoja(top) && !this.bloqueada(g, ctx, top) && ctx.cambios < 2) L.push(9);
    if (p.mano.length && ctx.descartes < 3) L.push(10);
    L.push(TERMINAR_RL);
    return L;
  },
  heuristica(g, p, leg, ctx) {
    const rivales = this.rivales(g, p);
    const lider = rivales.reduce((a, b) => ((+g.completa(b)) * 10 + Object.keys(b.slots).length > (+g.completa(a)) * 10 + Object.keys(a.slots).length ? b : a));
    const top = g.descarte[g.descarte.length - 1];
    for (const a of [3, 0, 1, 2]) if (leg.includes(a)) return a;
    if (leg.includes(4) && (Object.keys(lider.slots).length >= 3 || g.completa(lider))) return 4;
    if (leg.includes(6) && Math.max(...this.opcionesSobras(g, ctx).map(c => this.valor(g, p, c))) >= 8) return 6;
    if (leg.includes(5) && (!p.util || g.faltan(p).length <= 3)) return 5;
    if (leg.includes(7) && Math.max(...rivales.map(x => x.mano.length)) >= 3) return 7;
    if (leg.includes(9) && this.valor(g, p, top) >= 7 && this.valor(g, p, this.peor(g, p, p.mano)) < this.valor(g, p, top) - 2) return 9;
    if (leg.includes(10) && p.mano.length >= g.limite - 1 && this.valor(g, p, this.peor(g, p, p.mano)) <= 0.5) return 10;
    return TERMINAR_RL;
  },

  decidir(g, p, ctx) {
    const leg = this.legales(g, p, ctx), est = this.estado(g, p, ctx), clave = est.join(',');
    const cerebro = p.cerebro || 'heuristico';
    let a, q = null, fuente;
    if (cerebro === 'aleatorio') { a = leg[Math.floor(Math.random() * leg.length)]; fuente = 'azar'; }
    else if (cerebro === 'heuristico') { a = this.heuristica(g, p, leg, ctx); fuente = 'reglas'; }
    else {
      const modelo = MODELOS[cerebro], aprende = (this.aprender[cerebro] && this.registrar) && modelo;
      q = modelo && modelo.q[clave];
      if (!q && aprende) { q = modelo.q[clave] = Array(12).fill(0); if (this.registrar) this.tele[cerebro].nuevos++; }
      if (aprende && Math.random() < this.epsilon) { a = leg[Math.floor(Math.random() * leg.length)]; fuente = 'exploración (ε)'; }
      else if (q && q.some(v => v !== 0)) { a = leg.reduce((m, x) => (q[x] > q[m] ? x : m), leg[0]); fuente = 'tabla Q'; }
      else { a = this.heuristica(g, p, leg, ctx); fuente = modelo ? 'estado nuevo → reglas' : 'sin modelo → reglas'; }
    }
    return { a, leg, est, q, fuente, clave };
  },

  async aplicar(g, p, a, ctx) {
    const faltan = g.faltan(p);
    switch (a) {
      case 0: {
        const utils = p.mano.filter(c => c.k === 'olla' || c.k === 'sarten'), mano = p.mano.map(c => c.k);
        const puntaje = r => new Set(mano.filter(x => RECETAS[r].ings.includes(x))).size + 0.6 * mano.filter(x => x === 'llajua').length;
        const rs = Object.keys(RECETAS).filter(r => utils.some(u => u.k === RECETAS[r].util));
        const r = rs.reduce((m, x) => (puntaje(x) > puntaje(m) ? x : m), rs[0]);
        return g.bajarUtil(p, utils.find(u => u.k === RECETAS[r].util), r);
      }
      case 1: return g.bajarIng(p, p.mano.find(c => faltan.includes(c.k)));
      case 2: return g.bajarIng(p, this.tiene(p, 'llajua'), faltan[0]);
      case 3: return g.bajarCuchillo(p, this.tiene(p, 'cuchillo'));
      case 4: {
        const cand = this.rivales(g, p).filter(x => Object.keys(x.slots).length);
        const obj = cand.reduce((a, b) => ((+g.completa(b)) * 10 + Object.keys(b.slots).length > (+g.completa(a)) * 10 + Object.keys(a.slots).length ? b : a));
        const ks = Object.keys(obj.slots), slot = ks.find(k => obj.slots[k].k !== 'llajua') || ks[0];
        return g.jugarPoder(p, this.tiene(p, 'sal'), { obj, slot });
      }
      case 5: {
        const k = !p.util ? RECETAS[this.objetivo(g, p)].util : (faltan.length ? faltan[0] : 'cuchillo');
        return g.jugarPoder(p, this.tiene(p, 'yapita'), { k });
      }
      case 6: {
        const carta = this.opcionesSobras(g, ctx).reduce((m, c) => (this.valor(g, p, c) > this.valor(g, p, m) ? c : m));
        return g.jugarPoder(p, this.tiene(p, 'sobras'), { carta });
      }
      case 7: {
        const obj = this.rivales(g, p).filter(x => x.mano.length).reduce((m, x) => (x.mano.length > m.mano.length ? x : m));
        return g.jugarPoder(p, this.tiene(p, 'coima'), { obj });
      }
      case 8: return g.jugarPoder(p, this.tiene(p, 'nueva'), { origen: 'mazoArriba' });
      case 9: { const c = this.peor(g, p, p.mano); ctx.usados.add(c.id); ctx.cambios++; return g.cambiar(p, c); }
      case 10: { const c = this.peor(g, p, p.mano); ctx.usados.add(c.id); ctx.descartes++; return g.descartar(p, c); }
    }
    return null;
  },

  async turno(g, p, pausa) {
    const ctx = { usados: new Set(), cambios: 0, descartes: 0 };
    for (let n = 0; n < 15; n++) {
      const d = this.decidir(g, p, ctx);
      this.aprenderPaso(g, p, d);
      if (g.io.pensar) g.io.pensar(p, d);
      if (d.a === TERMINAR_RL) return;
      const err = await this.aplicar(g, p, d.a, ctx);
      g.io.update();
      await pausa();
      if (err || g.ganador) return;
    }
  },
};

if (typeof module !== 'undefined') module.exports = { RL, ACCIONES_RL, CEREBROS };
