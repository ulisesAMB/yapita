const BOT = {

  objetivo(g, p) {
    if (p.receta) return p.receta;
    let mejor = null, pts = -1;
    for (const r in RECETAS) {
      const R = RECETAS[r];
      let s = new Set(p.mano.filter(c => R.ings.includes(c.k)).map(c => c.k)).size;
      s += p.mano.filter(c => c.k === 'llajua').length * 0.6;
      if (p.mano.some(c => c.k === R.util)) s += 1.5;
      s += Math.random() * 0.5;
      if (s > pts) { pts = s; mejor = r; }
    }
    return mejor;
  },
  valor(g, p, c) {
    const r = this.objetivo(g, p), R = RECETAS[r], t = CARTAS[c.k].tipo;
    const enMano = p.mano.filter(x => x.k === c.k).length;
    if (t === 'ing') {
      if (c.k === 'llajua') return g.completa(p) ? 1 : 8;
      if (R.ings.includes(c.k) && !p.slots[c.k]) return enMano > 1 ? 4 : 10;
      return p.receta ? 0 : 2;
    }
    if (t === 'util') return !p.util && c.k === R.util ? (enMano > 1 ? 3 : 9) : 0.5;
    if (t === 'cuchillo') return enMano > 1 ? 2 : 7;
    return { sal: 6, yapita: 6, coima: 5, sobras: 5, nueva: 4 }[c.k] || 3;
  },
  peor(g, p, cartas) {
    return cartas.slice().sort((a, b) => this.valor(g, p, a) - this.valor(g, p, b))[0];
  },

  elegir(g, p, tipo, ops) {
    if (tipo === 'moscasSlot') {
      const nollajua = ops.filter(k => p.slots[k].k !== 'llajua');
      return (nollajua.length ? nollajua : ops)[0];
    }
    return this.peor(g, p, ops);
  },

  async turno(g, p, pausa) {
    const paso = async () => { g.io.update(); await pausa(); return !!g.ganador; };

    const cu = p.mano.find(c => c.k === 'cuchillo');
    if (cu && !g.errCuchillo(p, cu)) { await g.bajarCuchillo(p, cu); return paso(); }

    if (!p.util) {
      const r = this.objetivo(g, p);
      const u = p.mano.find(c => c.k === RECETAS[r].util);
      if (u) { await g.bajarUtil(p, u, r); if (await paso()) return; }
    }
    await this.bajarIngs(g, p, paso);

    await this.usarPoder(g, p, paso);
    if (g.ganador) return;
    await this.bajarIngs(g, p, paso);

    const top = g.descarte[g.descarte.length - 1];
    if (top && p.mano.length && !g.errCambio(p, p.mano[0])) {
      const peor = this.peor(g, p, p.mano);
      if (this.valor(g, p, top) >= 7 && this.valor(g, p, peor) < this.valor(g, p, top) - 2) {
        await g.cambiar(p, peor); await paso();
        await this.bajarIngs(g, p, paso);
      }
    }

    while (p.mano.length >= g.limite) { await g.descartar(p, this.peor(g, p, p.mano)); await paso(); }
    const inutil = p.mano.find(c => this.valor(g, p, c) === 0);
    if (inutil && p.mano.length >= g.limite - 1) { await g.descartar(p, inutil); await paso(); }
  },

  async bajarIngs(g, p, paso) {
    if (!p.util) return;
    for (let n = 0; n < 2; n++) {
      const reales = p.mano.filter(c => c.k !== 'llajua' && !g.errIng(p, c));
      const c = reales[0] || p.mano.find(c => c.k === 'llajua' && !g.errIng(p, c));
      if (!c) return;
      await g.bajarIng(p, c); await paso();
    }
  },

  async usarPoder(g, p, paso) {
    if (g.f.poder) return;
    const poderes = p.mano.filter(c => CARTAS[c.k].tipo === 'poder' && g.puedeUsarPoder(p, c));
    if (!poderes.length) return;
    const otros = g.jug.filter(x => x !== p);
    const tiene = k => poderes.find(c => c.k === k);
    const r = this.objetivo(g, p);
    const falta = p.util ? g.faltan(p) : [RECETAS[r].util];
    const usar = async (c, d) => { const e = await g.jugarPoder(p, c, d); if (!e) await paso(); return !e; };


    const lider = otros.filter(x => Object.keys(x.slots).length).sort((a, b) => Object.keys(b.slots).length - Object.keys(a.slots).length)[0];
    if (tiene('sal') && lider && (Object.keys(lider.slots).length >= 3 || g.completa(lider))) {
      const k = Object.keys(lider.slots).find(k => lider.slots[k].k !== 'llajua') || Object.keys(lider.slots)[0];
      if (await usar(tiene('sal'), { obj: lider, slot: k })) return;
    }

    if (tiene('sobras')) {
      const util = g.opcionesSobras().sort((a, b) => this.valor(g, p, b) - this.valor(g, p, a))[0];
      if (util && this.valor(g, p, util) >= 8) if (await usar(tiene('sobras'), { carta: util })) return;
    }

    if (tiene('yapita') && falta.length && falta.length <= 3) {
      const k = falta[Math.floor(Math.random() * falta.length)];
      if (await usar(tiene('yapita'), { k })) return;
    }
    if (tiene('yapita') && g.completa(p) && !p.mano.some(c => c.k === 'cuchillo')) {
      if (await usar(tiene('yapita'), { k: 'cuchillo' })) return;
    }

    if (tiene('coima')) {
      const rico = otros.filter(x => x.mano.length).sort((a, b) => b.mano.length - a.mano.length)[0];
      if (rico && rico.mano.length >= 3) if (await usar(tiene('coima'), { obj: rico })) return;
    }
    if (tiene('sal') && lider && Object.keys(lider.slots).length >= 2 && Math.random() < 0.5) {
      if (await usar(tiene('sal'), { obj: lider, slot: Object.keys(lider.slots)[0] })) return;
    }
    if (tiene('nueva') && Math.random() < 0.4) {
      const ops = g.opcionesNueva();
      const top = g.descarte[g.descarte.length - 1];
      const o = ops.includes('descarteArriba') && top && this.valor(g, p, top) >= 7 ? 'descarteArriba' : (ops.includes('mazoArriba') ? 'mazoArriba' : ops[0]);
      await usar(tiene('nueva'), { origen: o });
    }
  },

};

if (typeof module !== 'undefined') module.exports = { BOT };
