let _uid = 0;
function barajar(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function nomCarta(c) { return CARTAS[c.k].nombre; }

class Juego {
  constructor(nombres, io) {
    this.io = io;                       // conexión con la pantalla (o la simulación)
    this.jug = nombres.map((n, i) => ({ i, nombre: n, bot: i !== 0, mano: [], util: null, receta: null, slots: {}, listaEn: null, turnos: 0 }));
    this.mazo = []; this.descarte = [];
    this.actual = 0; this.ganador = null;
    this.f = {};                        // banderas del turno
  }
  get limite() { return this.jug.length > 4 ? 6 : 5; }
  get yo() { return this.jug[this.actual]; }
  esRoja(c) { return CARTAS[c.k].tipo === 'evento'; }
  log(t, tipo) { this.io.log(t, tipo); }
  anim(tipo, d) { return this.io.anim ? this.io.anim(tipo, d) : null; }

  preparar() {
    for (const k in CARTAS) for (let n = 0; n < CARTAS[k].cant; n++) this.mazo.push({ id: ++_uid, k });
    barajar(this.mazo);
    for (const p of this.jug) {
      while (p.mano.length < 3) {
        const c = this.mazo.pop();
        if (this.esRoja(c)) { this.mazo.unshift(c); barajar(this.mazo); } else p.mano.push(c);
      }
    }
    this.descarte.push(this.mazo.pop());   // si es roja, no se activa
    this.actual = Math.floor(Math.random() * this.jug.length);
    this.log(`Se repartieron 3 cartas a cada jugador. Empieza ${this.yo.nombre}.`, 'info');
  }

  sacarDelMazo() {
    if (!this.mazo.length) {
      if (this.descarte.length <= 1) return null;
      const top = this.descarte.pop();
      this.mazo = barajar(this.descarte); this.descarte = [top];
      this.log('Se acabó el mazo: se mezcló el descarte para formar uno nuevo.', 'info');
    }
    return this.mazo.pop();
  }
  sacarSinRoja() {
    for (let n = 0; n < 200; n++) {
      const c = this.sacarDelMazo(); if (!c) return null;
      if (!this.esRoja(c)) return c;
      this.descarte.splice(Math.max(0, this.descarte.length - 1), 0, c);
    }
    return null;
  }

  async iniciarTurno() {
    const p = this.yo;
    p.turnos++;
    this.f = { ings: 0, util: false, poder: false, usados: new Set() };
    this.log(`Turno de ${p.nombre}.`, 'turno');
    // si no hay espacio para alzar, descartar primero
    while (p.mano.length >= this.limite) {
      const c = await this.elegir(p, 'descartarLimite', p.mano, `Tienes ${p.mano.length} cartas (límite ${this.limite}). Descarta una para poder alzar.`);
      await this.anim('descartar', { p, cartas: [c] });
      this.quitarDeMano(p, c); this.descarte.push(c);
      this.log(`${p.nombre} descartó ${nomCarta(c)} para tener espacio.`);
    }
    await this.alzar(p, this.sacarDelMazo(), 'del mazo', 'mazo');
    this.io.update();
  }

  async alzar(p, c, origen, desde = 'mazo') {
    if (!c) { this.log('No quedan cartas para alzar.', 'info'); return; }
    if (this.esRoja(c)) {
      await this.anim('roja', { p, c });
      this.descarte.push(c);
      this.log(`${p.nombre} alzó un EVENTO: ${nomCarta(c)}!`, 'evento');
      await this.io.evento(c, p);
      await this.resolverEvento(c, p);
    } else {
      await this.anim('alzar', { p, c, desde });
      p.mano.push(c);
      this.log(p.bot ? `${p.nombre} alzó una carta ${origen}.` : `Alzaste ${nomCarta(c)} ${origen}.`);
    }
  }

  terminarTurno() {
    this.actual = (this.actual + 1) % this.jug.length;
  }

  quitarDeMano(p, c) { const i = p.mano.indexOf(c); if (i >= 0) p.mano.splice(i, 1); }
  async elegir(p, tipo, opciones, texto) {
    if (p.bot) return BOT.elegir(this, p, tipo, opciones);
    return this.io.elegir(p, tipo, opciones, texto);
  }

  faltan(p) { return p.receta ? RECETAS[p.receta].ings.filter(k => !p.slots[k]) : []; }
  completa(p) { return !!p.receta && this.faltan(p).length === 0; }
  quitarSlot(p, k) {
    const c = p.slots[k]; delete p.slots[k]; p.listaEn = null; return c;
  }

  errUtil(p, c) {
    if (CARTAS[c.k].tipo !== 'util') return 'Eso no es olla ni sartén.';
    if (p.util) return 'Ya tienes un utensilio puesto y no se puede cambiar.';
    if (this.f.util) return 'Solo puedes bajar 1 utensilio por turno.';
    return null;
  }
  errIng(p, c) {
    if (CARTAS[c.k].tipo !== 'ing') return 'Eso no es un ingrediente.';
    if (!p.util) return 'Primero baja un utensilio (olla o sartén) y elige tu receta.';
    if (this.f.ings >= 2) return 'Ya bajaste 2 ingredientes este turno.';
    if (c.k === 'llajua') return this.faltan(p).length ? null : 'Tu receta ya está completa.';
    const r = RECETAS[p.receta];
    if (!r.ings.includes(c.k)) return `${nomCarta(c)} no va en ${r.nombre}.`;
    if (p.slots[c.k]) return `Ya pusiste ${nomCarta(c)} en tu receta.`;
    return null;
  }
  errCuchillo(p, c) {
    if (c.k !== 'cuchillo') return 'Eso no es un cuchillo.';
    if (!this.completa(p)) return 'Tu receta todavía no está completa.';
    if (p.listaEn === null || p.listaEn >= p.turnos) return 'El cuchillo se baja en tu turno SIGUIENTE a completar la receta.';
    return null;
  }
  errCambio(p, c) {
    const top = this.descarte[this.descarte.length - 1];
    if (!top) return 'El descarte está vacío.';
    if (this.esRoja(top)) return 'No puedes tomar una carta roja del descarte.';
    if (this.f.usados.has(top.id)) return 'No puedes recuperar el poder que usaste este turno.';
    return null;
  }

  async bajarUtil(p, c, receta) {
    const e = this.errUtil(p, c); if (e) return e;
    if (RECETAS[receta].util !== c.k) return 'Esa receta no usa ese utensilio.';
    await this.anim('bajar', { p, c, slot: 'util' });
    this.quitarDeMano(p, c); p.util = c; p.receta = receta; this.f.util = true;
    this.log(`${p.nombre} bajó ${nomCarta(c)} y va a preparar ${RECETAS[receta].nombre}.`, 'accion');
    return null;
  }
  cambiarReceta(p, receta) {
    if (!p.util || Object.keys(p.slots).length) return 'Solo puedes cambiar de receta si aún no bajaste ingredientes.';
    if (RECETAS[receta].util !== p.util.k) return 'Esa receta no usa tu utensilio.';
    p.receta = receta; this.log(`${p.nombre} cambió su receta a ${RECETAS[receta].nombre}.`, 'accion'); return null;
  }
  async bajarIng(p, c, slot) {
    const e = this.errIng(p, c); if (e) return e;
    const k = c.k === 'llajua' ? (slot && !p.slots[slot] && RECETAS[p.receta].ings.includes(slot) ? slot : this.faltan(p)[0]) : c.k;
    await this.anim('bajar', { p, c, slot: k });
    this.quitarDeMano(p, c); p.slots[k] = c; this.f.ings++;
    this.log(`${p.nombre} bajó ${nomCarta(c)}${c.k === 'llajua' ? ` (como ${CARTAS[k].nombre})` : ''}.`, 'accion');
    if (this.completa(p)) { p.listaEn = p.turnos; this.log(`¡${p.nombre} completó ${RECETAS[p.receta].nombre}! En su próximo turno puede bajar el cuchillo.`, 'alerta'); }
    return null;
  }
  async bajarCuchillo(p, c) {
    const e = this.errCuchillo(p, c); if (e) return e;
    await this.anim('bajar', { p, c, slot: 'cuchillo' });
    this.quitarDeMano(p, c); p.cuchillo = c; this.ganador = p;
    this.log(`🔪 ${p.nombre} bajó el cuchillo y terminó ${RECETAS[p.receta].nombre}. ¡GANÓ!`, 'gana');
    return null;
  }
  async cambiar(p, c) {
    const e = this.errCambio(p, c); if (e) return e;
    await this.anim('cambiar', { p, c, top: this.descarte[this.descarte.length - 1] });
    const top = this.descarte.pop(); this.quitarDeMano(p, c); this.descarte.push(c); p.mano.push(top);
    this.log(`${p.nombre} cambió ${nomCarta(c)} por ${nomCarta(top)} del descarte.`, 'accion');
    return null;
  }
  async descartar(p, c) {
    await this.anim('descartar', { p, cartas: [c] });
    this.quitarDeMano(p, c); this.descarte.push(c);
    this.log(`${p.nombre} descartó ${nomCarta(c)}.`);
    return null;
  }

  opcionesSobras() { return this.descarte.filter(c => !this.esRoja(c) && !this.f.usados.has(c.id)); }
  opcionesNueva() {
    const o = [], d = this.descarte, ok = c => c && !this.esRoja(c) && !this.f.usados.has(c.id);
    if (ok(d[d.length - 1])) o.push('descarteArriba');
    if (d.length > 1 && ok(d[0])) o.push('descarteAbajo');
    if (this.mazo.length || this.descarte.length > 1) o.push('mazoArriba', 'mazoAbajo');
    return o;
  }
  errPoder(p, c, d) {
    if (CARTAS[c.k].tipo !== 'poder') return 'Eso no es una carta de poder.';
    if (this.f.poder) return 'Solo puedes jugar 1 poder por turno.';
    if (!d) return null;
    const otros = this.jug.filter(x => x !== p);
    switch (c.k) {
      case 'sal': if (!d.obj || !d.obj.slots[d.slot]) return 'Elige un ingrediente puesto.'; break;
      case 'sobras': if (!this.opcionesSobras().includes(d.carta)) return 'Esa carta no se puede tomar.'; break;
      case 'nueva': if (!this.opcionesNueva().includes(d.origen)) return 'Esa opción no está disponible.'; break;
      case 'yapita': if (!CARTAS[d.k]) return 'Nombra una carta.'; break;
      case 'coima': if (!d.obj || d.obj === p || !d.obj.mano.length) return 'Elige un jugador con cartas.'; break;
    }
    return null;
  }
  puedeUsarPoder(p, c) {   
    switch (c.k) {
      case 'sal': return this.jug.some(x => Object.keys(x.slots).length);
      case 'sobras': return this.opcionesSobras().length > 0;
      case 'nueva': return this.opcionesNueva().length > 0;
      case 'coima': return this.jug.some(x => x !== p && x.mano.length);
      default: return true;
    }
  }
  async jugarPoder(p, c, d) {
    const e = this.errPoder(p, c, d); if (e) return e;
    await this.anim('poder', { p, c, d });
    this.quitarDeMano(p, c); this.f.poder = true; this.f.usados.add(c.id);
    switch (c.k) {
      case 'sal': {
        await this.anim('sal', { p, obj: d.obj, slot: d.slot });
        await this.anim('quitarPlato', { p: d.obj, slot: d.slot, c: d.obj.slots[d.slot] });
        const ing = this.quitarSlot(d.obj, d.slot);
        this.descarte.push(ing);
        this.log(`🧂 ${p.nombre} usó Exceso de sal y le quitó ${nomCarta(ing)} a ${d.obj.nombre}.`, 'poder');
        break;
      }
      case 'sobras': {
        await this.anim('alzar', { p, c: d.carta, desde: 'descarte' });
        this.descarte.splice(this.descarte.indexOf(d.carta), 1); p.mano.push(d.carta);
        this.log(`🥡 ${p.nombre} usó Sobras y tomó ${nomCarta(d.carta)} del descarte.`, 'poder');
        break;
      }
      case 'nueva': {
        const txt = { descarteArriba: 'arriba del descarte', descarteAbajo: 'abajo del descarte', mazoArriba: 'arriba del mazo', mazoAbajo: 'abajo del mazo' }[d.origen];
        this.log(`📜 ${p.nombre} usó Nueva receta: alza la carta de ${txt}.`, 'poder');
        let x;
        if (d.origen === 'descarteArriba') x = this.descarte.pop();
        else if (d.origen === 'descarteAbajo') x = this.descarte.shift();
        else if (d.origen === 'mazoArriba') x = this.sacarDelMazo();
        else { if (!this.mazo.length) { const y = this.sacarDelMazo(); if (y) this.mazo.push(y); } x = this.mazo.shift(); }
        this.descarte.push(c);
        await this.alzar(p, x, `con Nueva receta`, d.origen.startsWith('descarte') ? 'descarte' : 'mazo');
        this.io.update();
        return null;
      }
      case 'yapita': {
        let total = 0;
        for (const o of this.jug) if (o !== p) {
          const dar = o.mano.filter(x => x.k === d.k);
          if (dar.length) await this.anim('dar', { de: o, a: p, cartas: dar, visible: true });
          dar.forEach(x => { this.quitarDeMano(o, x); p.mano.push(x); });
          if (dar.length) this.log(`${o.nombre} le dio ${dar.length} × ${CARTAS[d.k].nombre} a ${p.nombre}.`);
          total += dar.length;
        }
        this.log(`🎁 ${p.nombre} pidió su YAPITA: "${CARTAS[d.k].nombre}". Recibió ${total} carta(s).`, 'poder');
        break;
      }
      case 'coima': {
        const x = d.obj.mano[Math.floor(Math.random() * d.obj.mano.length)];
        await this.anim('coima', { p, obj: d.obj });
        await this.anim('dar', { de: d.obj, a: p, cartas: [x], visible: !p.bot || !d.obj.bot });
        this.quitarDeMano(d.obj, x); p.mano.push(x);
        this.log(`💸 ${p.nombre} usó Coima y le robó una carta a ${d.obj.nombre}${p.bot ? '' : `: ${nomCarta(x)}`}.`, 'poder');
        break;
      }
    }
    this.descarte.push(c);
    this.io.update();
    return null;
  }

  async resolverEvento(c, quien) {
    switch (c.k) {
      case 'moscas':
        for (let n = 0; n < this.jug.length; n++) {
          const p = this.jug[(quien.i + n) % this.jug.length];
          const puestos = Object.keys(p.slots);
          if (puestos.length) {
            const k = await this.elegir(p, 'moscasSlot', puestos, '🪰 ¡Moscas! Elige qué ingrediente puesto descartas.');
            await this.anim('moscas', { p, slot: k });
            await this.anim('quitarPlato', { p, slot: k, c: p.slots[k] });
            const ing = this.quitarSlot(p, k); this.descarte.push(ing);
            this.log(`🪰 ${p.nombre} descartó ${nomCarta(ing)} de su receta.`, 'evento');
          } else if (p.mano.length) {
            const x = await this.elegir(p, 'moscasMano', p.mano, '🪰 ¡Moscas! No tienes ingredientes puestos: descarta una carta de tu mano.');
            await this.anim('descartar', { p, cartas: [x] });
            this.quitarDeMano(p, x); this.descarte.push(x);
            this.log(`🪰 ${p.nombre} descartó ${p.bot ? 'una carta' : nomCarta(x)} de su mano.`, 'evento');
          }
          this.io.update();
        }
        break;
      case 'infestacion': {
        const n = quien.mano.length;
        await this.anim('rata', { p: quien });
        await this.anim('descartar', { p: quien, cartas: quien.mano.slice() });
        this.descarte.push(...quien.mano); quien.mano = [];
        await this.anim('repartir', { p: quien, n });
        for (let k = 0; k < n; k++) { const x = this.sacarSinRoja(); if (x) quien.mano.push(x); }
        this.log(`🐀 ${quien.nombre} descartó toda su mano y alzó ${n} cartas nuevas.`, 'evento');
        break;
      }
      case 'fuga': {
        const orden = await this.io.reaccion(this);
        const ultimo = this.jug[orden[orden.length - 1]];
        const n = ultimo.mano.length;
        await this.anim('descartar', { p: ultimo, cartas: ultimo.mano.slice() });
        this.descarte.push(...ultimo.mano); ultimo.mano = [];
        this.log(`🔥 ${ultimo.nombre} fue el último en poner la mano y perdió ${n} carta(s).`, 'evento');
        break;
      }
      case 'nevera': {
        await this.anim('mezclar', {});
        const todo = barajar([...this.mazo, ...this.descarte]);
        this.mazo = todo; this.descarte = [];
        let x; do { x = this.mazo.pop(); this.descarte.push(x); } while (x && this.esRoja(x) && this.mazo.length);
        this.log('🧊 Nevera vacía: se mezcló todo y se formó un nuevo descarte.', 'evento');
        break;
      }
      case 'reemplazo': {
        await this.anim('pasar', {});
        const manos = this.jug.map(p => p.mano);
        this.jug.forEach((p, i) => { p.mano = manos[(i - 1 + this.jug.length) % this.jug.length]; });
        this.log('🔄 Reemplazo: todos pasaron su mano al jugador de la izquierda.', 'evento');
        break;
      }
    }
    this.io.update();
  }
}

if (typeof module !== 'undefined') module.exports = { Juego, barajar, nomCarta };
